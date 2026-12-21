/**
 * BieberKit
 *
 * @file        packages/cli/src/commands/add-block.ts
 * @description bieberkit add for a registry block: its files copied into the app as they are, its dependencies added at their exact versions, and the undo when pnpm fails (REG-03 to REG-07, section 23.7).
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @copyright   Copyright (c) 2026 Bieber Kieu
 * @license     Apache-2.0
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { existsSync, mkdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Outcome } from '../command.ts';
import { CliError } from '../errors.ts';
import { pluginNames } from '../plugin-config.ts';
import { supervise } from '../processes.ts';
import type { Spawn } from '../processes.ts';
import { loadConfig } from '../project.ts';
import { listBlocks, registryRoot, resolveBlocks } from '../registry.ts';
import type { Block } from '../registry.ts';

export interface BlockOptions {
  readonly spawn: Spawn;
  /** The folder of the registry. Defaults to the one of this installation. */
  readonly registry?: string | undefined;
  readonly overwrite: boolean;
  readonly dryRun: boolean;
  readonly cwd: string;
}

interface Planned {
  readonly path: string;
  readonly absolute: string;
  readonly content: Buffer;
  /** What the file held before, when `--overwrite` replaces it. */
  readonly before: Buffer | undefined;
}

/** `bieberkit add --list`: the blocks of the registry with what each is for. */
export function listRegistry(registry: string | undefined): Outcome {
  const blocks = listBlocks(registry ?? registryRoot());
  const width = Math.max(...blocks.map((block) => block.id.length));
  return {
    data: {
      blocks: blocks.map(({ id, title, description, dependencies, registryDependencies, plugins }) => ({
        id,
        title,
        description,
        dependencies,
        registryDependencies,
        plugins,
      })),
    },
    text: blocks.map((block) => `${block.id.padEnd(width)}  ${block.description}`).join('\n'),
  };
}

function declared(path: string): Set<string> {
  if (!existsSync(path)) return new Set();
  const manifest: unknown = JSON.parse(readFileSync(path, 'utf8'));
  const names = new Set<string>();
  for (const list of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    const value: unknown = Reflect.get(Object(manifest), list);
    if (typeof value === 'object' && value !== null) for (const name of Object.keys(value)) names.add(name);
  }
  return names;
}

async function pnpmAdd(spawn: Spawn, cwd: string, app: string, packages: readonly string[]): Promise<void> {
  const args = ['add', '--save-exact', ...packages];
  const code = await supervise(spawn('pnpm', args, { cwd }));
  if (code !== 0) {
    throw new CliError(`pnpm ${args.join(' ')} failed (${code}).`, {
      code: 'BK_PNPM_FAILED',
      fix: `Run it by hand in apps/${app}, and read its message. The supply chain settings (minimumReleaseAge, strictDepBuilds) are never relaxed to make an install pass.`,
    });
  }
}

/** The files and folders that this run made are taken out, and a file that `--overwrite` replaced is as it was. */
function undo(done: readonly Planned[], madeFolders: readonly string[]): void {
  for (const file of done) {
    if (file.before === undefined) rmSync(file.absolute, { force: true });
    else writeFileSync(file.absolute, file.before);
  }
  for (const folder of madeFolders.toReversed()) {
    try {
      rmdirSync(folder);
    } catch {
      // A folder that holds something else stays.
    }
  }
}

/** The blocks, their apps and their plugins are checked first, so that a refusal leaves the project as it was (REG-06). */
function checkProject(root: string, configText: string, blocks: readonly Block[]): void {
  const listed = pluginNames(configText);
  for (const block of blocks) {
    if (!existsSync(join(root, 'apps', block.app, 'package.json'))) {
      throw new CliError(`The project has no apps/${block.app}, which ${block.id} installs into.`, {
        code: 'BK_ADD_APP_MISSING',
        fix:
          block.app === 'server'
            ? 'Run this command in a project made by create-bieberkit.'
            : `Make the project with --${block.app}, or add the app by hand, then run this again.`,
      });
    }
    const missing = block.plugins.filter((name) => !listed.includes(name));
    if (missing.length > 0) {
      throw new CliError(`${block.id} needs ${missing.join(', ')} in bieberkit.config.ts.`, {
        code: 'BK_ADD_REQUIRES_PLUGIN',
        fix: missing
          .map((name) => `bieberkit add ${name}`)
          .join(' and ')
          .concat(', then run this again.'),
      });
    }
  }
}

export async function installBlock(id: string, options: BlockOptions): Promise<Outcome> {
  const registry = options.registry ?? registryRoot();
  const blocks = resolveBlocks(id, registry);
  const { root, configPath } = await loadConfig(options.cwd);
  checkProject(root, readFileSync(configPath, 'utf8'), blocks);

  const planned: Planned[] = [];
  const kept: string[] = [];
  const conflicts: string[] = [];
  const seen = new Set<string>();
  for (const block of blocks) {
    for (const file of block.files) {
      const path = `apps/${block.app}/${file}`;
      if (seen.has(path)) continue;
      seen.add(path);
      const content = readFileSync(join(registry, block.app, file));
      const absolute = join(root, path);
      if (!existsSync(absolute)) {
        planned.push({ path, absolute, content, before: undefined });
        continue;
      }
      const before = readFileSync(absolute);
      if (before.equals(content)) kept.push(path);
      else if (options.overwrite) planned.push({ path, absolute, content, before });
      else conflicts.push(path);
    }
  }
  if (conflicts.length > 0) {
    throw new CliError(
      `${conflicts.join(', ')} ${conflicts.length === 1 ? 'is' : 'are'} in the project already, with other content.`,
      {
        code: 'BK_ADD_FILE_EXISTS',
        fix: 'Nothing was written. Keep your copy, or read the registry file and run this again with --overwrite to replace yours.',
      },
    );
  }

  const wanted = new Map<string, Record<string, string>>();
  for (const block of blocks) {
    const have = declared(join(root, 'apps', block.app, 'package.json'));
    const list = wanted.get(block.app) ?? {};
    for (const [name, version] of Object.entries(block.dependencies)) {
      const earlier = list[name];
      if (earlier !== undefined && earlier !== version) {
        throw new CliError(`${block.id} needs ${name}@${version} and another block needs ${name}@${earlier}.`, {
          code: 'BK_REGISTRY_INVALID',
          fix: 'This is a defect of the registry. Report it, and install another version of bieberkit.',
        });
      }
      if (!have.has(name)) list[name] = version;
    }
    wanted.set(block.app, list);
  }
  const dependencies = Object.fromEntries(
    [...wanted]
      .filter(([, list]) => Object.keys(list).length > 0)
      .map(([app, list]) => [`apps/${app}`, Object.entries(list).map(([name, version]) => `${name}@${version}`)]),
  );
  const wiring = blocks.flatMap((block) => block.wiring);
  const written = planned.map((file) => file.path);
  const data = {
    block: id,
    installed: blocks.map((block) => block.id),
    written,
    kept,
    dependencies,
    wiring,
    dryRun: options.dryRun,
  };

  const lines = (verb: string): string[] => [
    ...written.map((path) => `${verb} ${path}`),
    ...kept.map((path) => `Kept ${path} (it is the same)`),
    ...Object.entries(dependencies).map(
      ([app, list]) => `${options.dryRun ? 'Would add' : 'Added'} ${list.join(', ')} in ${app}.`,
    ),
    ...(wiring.length === 0 ? [] : ['', 'Left for you:', ...wiring.map((line) => `- ${line}`)]),
    ...(options.dryRun ? ['', 'Nothing was written (--dry-run).'] : []),
  ];
  if (options.dryRun) return { data, text: lines('Would write').join('\n') };

  const madeFolders: string[] = [];
  const done: Planned[] = [];
  try {
    for (const file of planned) {
      const missing: string[] = [];
      for (let folder = dirname(file.absolute); !existsSync(folder); folder = dirname(folder)) missing.push(folder);
      mkdirSync(dirname(file.absolute), { recursive: true });
      madeFolders.push(...missing.toReversed());
      writeFileSync(file.absolute, file.content);
      done.push(file);
    }
    for (const [app, list] of wanted) {
      const packages = Object.entries(list).map(([name, version]) => `${name}@${version}`);
      if (packages.length > 0) await pnpmAdd(options.spawn, join(root, 'apps', app), app, packages);
    }
  } catch (error) {
    undo(done, madeFolders);
    throw error;
  }
  return { data, text: lines('Wrote').join('\n') };
}
