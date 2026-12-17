/**
 * BieberKit
 *
 * @file        tools/acceptance/lib.mjs
 * @description What the acceptance scripts share: packing every package, making a project outside the repository from the packed scaffolder, and running a program to its end.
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

// The tarballs stand for the registry. Only in the temporary projects made here, `blockExoticSubdeps` is false, so that a dependency
// may name a file; the release delay stays as `create` writes it, and no build script is allowed that it does not allow.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const REPOSITORY = resolve(import.meta.dirname, '..', '..');

export const step = (text) => process.stdout.write(`\n== ${text}\n`);
export const check = (condition, text) => {
  if (!condition) throw new Error(`Failed: ${text}`);
  process.stdout.write(`ok  ${text}\n`);
};

/** Runs a program to its end. A failure shows what it printed. */
export function run(file, args, cwd, env = {}) {
  try {
    return execFileSync(file, args, {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (error) {
    throw new Error(`${file} ${args.join(' ')} failed in ${cwd}:\n${error.stdout}\n${error.stderr}`, { cause: error });
  }
}

/** Every package that the repository publishes, packed into `work/packs`, by name. The value is the name of the file. */
export function packAll(work) {
  const found = new Map();
  for (const top of ['packages', 'plugins']) {
    for (const entry of readdirSync(join(REPOSITORY, top), { withFileTypes: true })) {
      const folder = join(REPOSITORY, top, entry.name);
      if (!entry.isDirectory() || !existsSync(join(folder, 'package.json'))) continue;
      const manifest = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
      if (manifest.private === true) continue;
      const destination = join(work, 'packs', entry.name);
      mkdirSync(destination, { recursive: true });
      run('pnpm', ['pack', '--pack-destination', destination], folder);
      found.set(manifest.name, join(destination, readdirSync(destination)[0]));
    }
  }
  return found;
}

/** The `overrides` of a workspace file, which send each package to its tarball. `locate` says how a file is named there. */
export const overridesOf = (packs, locate = (file) => `file:${file}`) =>
  `overrides:\n${[...packs].map(([name, file]) => `  '${name}': '${locate(file)}'\n`).join('')}`;

/**
 * The project that `create` makes from the packed scaffolder, in `work/demo`, with the tarballs in the place of the registry.
 * `args` are the flags after the name of the project. Its workspace file is returned unchanged, for the caller to finish.
 */
export function scaffold(work, packs, args) {
  const creator = join(work, 'creator');
  mkdirSync(creator);
  writeFileSync(
    join(creator, 'package.json'),
    JSON.stringify({
      name: 'creator',
      private: true,
      dependencies: { 'create-bieberkit': `file:${packs.get('create-bieberkit')}` },
    }),
  );
  writeFileSync(
    join(creator, 'pnpm-workspace.yaml'),
    `packages: []\nminimumReleaseAge: 10080\nblockExoticSubdeps: false\n${overridesOf(packs)}`,
  );
  run('pnpm', ['install', '--reporter=silent'], creator);
  run(join(creator, 'node_modules', '.bin', 'create-bieberkit'), ['demo', ...args], work);
  return join(work, 'demo');
}
