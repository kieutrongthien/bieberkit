/**
 * BieberKit
 *
 * @file        packages/cli/src/registry.ts
 * @description The registry of copy-in blocks: where it is, how a descriptor is read and checked, and the order in which a block and the blocks it needs are installed (REG-01, REG-07, ADR 0067).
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

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CliError } from './errors.ts';

/** The apps that a block installs into: `apps/<app>/` of a project, and `registry/<app>/` of the registry. */
export const BLOCK_APPS = ['admin', 'site', 'server'] as const;
export type BlockApp = (typeof BLOCK_APPS)[number];

export interface Block {
  /** `<app>/<name>`. */
  readonly id: string;
  readonly app: BlockApp;
  readonly name: string;
  readonly title: string;
  readonly description: string;
  /** Paths in the app, which are also the paths in `registry/<app>/`. */
  readonly files: readonly string[];
  /** Packages that the app needs besides what a project has, by name, each at an exact version. */
  readonly dependencies: Readonly<Record<string, string>>;
  /** Blocks that are installed first. */
  readonly registryDependencies: readonly string[];
  /** Plugins that the config must list. */
  readonly plugins: readonly string[];
  /** What the person does by hand after the install. */
  readonly wiring: readonly string[];
}

const isApp = (value: string): value is BlockApp => BLOCK_APPS.some((app) => app === value);

const NAME = /^[a-z][a-z0-9-]*$/;
const EXACT = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const KEYS = ['title', 'description', 'files', 'dependencies', 'registryDependencies', 'plugins', 'wiring'];

/**
 * A name is a block when it has a slash and is not scoped. A plugin is `name` or `@scope/name` (PLG-05), so one verb installs both
 * and no name is ambiguous (REG-03).
 */
export function isBlockName(name: string): boolean {
  return !name.startsWith('@') && name.includes('/');
}

/**
 * The folder of the registry. In the package `bieberkit` it is `dist/registry`, where the build copies it (REG-02). Run from the
 * sources of the repository it is the `registry/` at the root.
 */
export function registryRoot(): string {
  const here = fileURLToPath(import.meta.url);
  const candidates = [
    fileURLToPath(new URL('./registry', import.meta.url)),
    fileURLToPath(new URL('../../../registry', import.meta.url)),
  ];
  const found = candidates.find((path) => existsSync(join(path, 'blocks')));
  if (found === undefined) {
    throw new CliError('The registry of blocks is not in this installation of bieberkit.', {
      code: 'BK_REGISTRY_MISSING',
      fix: `Install bieberkit again. Looked for it from ${here}.`,
    });
  }
  return found;
}

const invalid = (id: string, problem: string): CliError =>
  new CliError(`The block ${id} is not valid: ${problem}`, {
    code: 'BK_REGISTRY_INVALID',
    fix: 'This is a defect of the registry. Report it, and install another version of bieberkit.',
  });

function stringsOf(id: string, key: string, value: unknown): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw invalid(id, `"${key}" is a list of texts.`);
  }
  return value.map(String);
}

function safePath(id: string, file: string): void {
  const parts = file.split('/');
  if (
    !file.startsWith('src/') ||
    file.includes('\\') ||
    parts.some((part) => part === '' || part === '.' || part === '..')
  ) {
    throw invalid(id, `the file "${file}" is not a path under src/ of its app.`);
  }
}

function parse(id: string, text: string, root: string): Block {
  const [app = '', name = ''] = id.split('/');
  if (!isApp(app) || !NAME.test(name)) {
    throw invalid(id, `the app is one of ${BLOCK_APPS.join(', ')} and the name is lowercase words with hyphens.`);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw invalid(id, 'its descriptor is not JSON.');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    throw invalid(id, 'its descriptor is not an object.');
  const record = Object.fromEntries(Object.entries(raw));
  for (const key of Object.keys(record)) if (!KEYS.includes(key)) throw invalid(id, `the key "${key}" is not known.`);
  const title = record['title'];
  const description = record['description'];
  if (typeof title !== 'string' || typeof description !== 'string')
    throw invalid(id, '"title" and "description" are texts.');
  const files = stringsOf(id, 'files', record['files']);
  if (new Set(files).size !== files.length) throw invalid(id, 'a file is listed twice.');
  for (const file of files) {
    safePath(id, file);
    if (!existsSync(join(root, app, file))) throw invalid(id, `the file "${file}" is not in the registry.`);
  }
  const dependencies = record['dependencies'];
  if (typeof dependencies !== 'object' || dependencies === null || Array.isArray(dependencies)) {
    throw invalid(id, '"dependencies" is an object of names and versions.');
  }
  const pins: Record<string, string> = {};
  for (const [dependency, version] of Object.entries(dependencies)) {
    if (typeof version !== 'string' || !EXACT.test(version)) {
      throw invalid(id, `"${dependency}" must be at an exact version, and ${String(version)} is not (SEC-11).`);
    }
    pins[dependency] = version;
  }
  return {
    id,
    app,
    name,
    title,
    description,
    files,
    dependencies: pins,
    registryDependencies: stringsOf(id, 'registryDependencies', record['registryDependencies']),
    plugins: stringsOf(id, 'plugins', record['plugins']),
    wiring: stringsOf(id, 'wiring', record['wiring']),
  };
}

/** The ids of the blocks that the registry describes, sorted. */
function idsOf(root: string): string[] {
  const ids: string[] = [];
  const blocks = join(root, 'blocks');
  for (const app of readdirSync(blocks, { withFileTypes: true })) {
    if (!app.isDirectory()) continue;
    for (const file of readdirSync(join(blocks, app.name))) {
      if (file.endsWith('.json')) ids.push(`${app.name}/${file.slice(0, -'.json'.length)}`);
    }
  }
  return ids.toSorted();
}

export function listBlocks(root: string = registryRoot()): Block[] {
  return idsOf(root).map((id) => readBlock(id, root));
}

export function readBlock(id: string, root: string = registryRoot()): Block {
  const [app = '', name = ''] = id.split('/');
  const path = join(root, 'blocks', app, `${name}.json`);
  if (!NAME.test(name) || !NAME.test(app) || !existsSync(path)) {
    throw new CliError(`There is no block ${id} in the registry.`, {
      code: 'BK_ADD_UNKNOWN_BLOCK',
      fix: `The blocks are: ${idsOf(root).join(', ')}. bieberkit add --list describes them.`,
    });
  }
  return parse(id, readFileSync(path, 'utf8'), root);
}

/** The block and the blocks that it needs, each once, the ones that are needed first (REG-07). */
export function resolveBlocks(id: string, root: string = registryRoot()): Block[] {
  const done: Block[] = [];
  const walking: string[] = [];
  const visit = (current: string): void => {
    if (done.some((block) => block.id === current)) return;
    if (walking.includes(current)) throw invalid(current, `it needs itself (${[...walking, current].join(' -> ')}).`);
    walking.push(current);
    const block = readBlock(current, root);
    for (const needed of block.registryDependencies) visit(needed);
    walking.pop();
    done.push(block);
  };
  visit(id);
  return done;
}
