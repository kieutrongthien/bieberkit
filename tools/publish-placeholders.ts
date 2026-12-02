/**
 * BieberKit
 *
 * @file        tools/publish-placeholders.ts
 * @description Previews or publishes minimal npm placeholders for new workspace packages.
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

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const ROOT = resolve(import.meta.dirname, '..');
const REGISTRY = 'https://registry.npmjs.org/';
const VERSION = '0.0.1';
const TAG = 'placeholder';

interface WorkspacePackage {
  name: string;
  directory: string;
  author?: unknown;
  homepage?: unknown;
  repository?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function connectionDetail(error: unknown): string {
  const cause = error instanceof Error ? error.cause : undefined;
  const code = isRecord(cause) ? cause['code'] : undefined;
  if (typeof code === 'string') return `${code}: ${errorMessage(cause)}`;
  if (cause instanceof Error && cause.message) return cause.message;
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

function publicPackages(root: string): Map<string, WorkspacePackage> {
  const packages = new Map<string, WorkspacePackage>();
  for (const group of ['packages', 'plugins']) {
    for (const folder of readdirSync(join(root, group)).toSorted()) {
      const directory = join(root, group, folder);
      const path = join(directory, 'package.json');
      if (!existsSync(path)) continue;
      const manifest: unknown = JSON.parse(readFileSync(path, 'utf8'));
      if (!isRecord(manifest)) throw new Error(`${path} must contain a package manifest object.`);
      const { name, author, homepage, repository, publishConfig, private: isPrivate } = manifest;
      const access = isRecord(publishConfig) ? publishConfig['access'] : undefined;
      if (isPrivate === true || access === 'private' || access === 'restricted') continue;
      if (typeof name !== 'string' || !/^(?:@bieberkit\/[a-z0-9][a-z0-9._-]*|bieberkit|create-bieberkit)$/.test(name)) {
        throw new Error(`${group}/${folder}/package.json must have a BieberKit package name.`);
      }
      if (packages.has(name)) throw new Error(`Duplicate workspace package name: ${name}.`);
      packages.set(name, { name, directory, author, homepage, repository });
    }
  }
  return packages;
}

async function existsOnRegistry(name: string): Promise<boolean> {
  const url = REGISTRY + encodeURIComponent(name);
  let problem = '';
  for (const wait of [0, 250, 500]) {
    if (wait > 0) {
      process.stderr.write(`${problem} Retrying the registry check.\n`);
      await delay(wait);
    }
    let status: number;
    try {
      const response = await fetch(url, { method: 'HEAD', redirect: 'error', signal: AbortSignal.timeout(10_000) });
      status = response.status;
    } catch (error) {
      problem = `${name}: could not reach the npm registry (${connectionDetail(error)}).`;
      continue;
    }
    if (status === 200) return true;
    if (status === 404) return false;
    problem = `${name}: npm registry returned ${status}.`;
    if (status !== 429 && (status < 500 || status >= 600)) break;
  }
  throw new Error(problem);
}

function publish(root: string, { name, directory, author, homepage, repository }: WorkspacePackage): void {
  const cwd = mkdtempSync(join(tmpdir(), 'bk-placeholder-'));
  try {
    const description = 'Reserved for the first BieberKit release of this package.';
    const manifest = {
      name,
      version: VERSION,
      description,
      license: 'Apache-2.0',
      author,
      homepage,
      repository,
      files: ['NOTICE'],
      publishConfig: { registry: REGISTRY },
    };
    writeFileSync(join(cwd, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
    writeFileSync(
      join(cwd, 'README.md'),
      `# ${name}\n\n${description} The release will be available under \`beta\`.\n`,
    );
    copyFileSync(join(root, 'LICENSE'), join(cwd, 'LICENSE'));
    copyFileSync(join(directory, 'NOTICE'), join(cwd, 'NOTICE'));
    execFileSync(
      'pnpm',
      ['publish', '--registry', REGISTRY, '--access', 'public', '--tag', TAG, '--ignore-scripts', '--no-git-checks'],
      { cwd, stdio: 'inherit' },
    );
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
}

export async function publishPlaceholders(args: readonly string[], root = ROOT): Promise<void> {
  const { positionals, values } = parseArgs({
    args: [...args],
    allowPositionals: true,
    options: { publish: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
  });
  if (values.help) {
    process.stdout.write(
      'Usage: pnpm publish:placeholders [--publish] [package ...]\nPreview by default. Omit package names to check all public workspace packages.\n',
    );
    return;
  }

  const packages = publicPackages(root);
  const names = positionals.length === 0 ? packages.keys() : new Set(positionals);
  const selected = Array.from(names, (name) => {
    const pkg = packages.get(name);
    if (!pkg) throw new Error(`${name} is not a public BieberKit workspace package.`);
    return pkg;
  });
  const failures: string[] = [];
  for (const pkg of selected) {
    const exists = await existsOnRegistry(pkg.name).catch((error: unknown) => {
      failures.push(errorMessage(error));
      return undefined;
    });
    if (exists === undefined) continue;
    if (exists) {
      process.stdout.write(`Skip ${pkg.name}: already on npm.\n`);
      continue;
    }
    process.stdout.write(`${values.publish ? 'Publish' : 'Would publish'} ${pkg.name}@${VERSION} with tag ${TAG}.\n`);
    if (values.publish) publish(root, pkg);
  }
  if (failures.length > 0)
    throw new Error(`Could not verify ${failures.length} package name(s).\n${failures.join('\n')}`);
}

if (import.meta.main) {
  try {
    await publishPlaceholders(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${errorMessage(error)}\n`);
    process.exitCode = 1;
  }
}
