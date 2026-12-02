/**
 * BieberKit
 *
 * @file        tools/publish-placeholders.test.ts
 * @description Tests the npm placeholder command without publishing to a registry.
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
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { publishPlaceholders } from './publish-placeholders.ts';

vi.mock('node:child_process', () => ({ execFileSync: vi.fn<typeof execFileSync>() }));
vi.mock('node:timers/promises', () => ({ setTimeout: vi.fn<() => Promise<void>>().mockResolvedValue(undefined) }));

let root: string;
const registry = 'https://registry.npmjs.org/';
const fresh = '@bieberkit/plugin-fresh';
const existing = '@bieberkit/core';
const privateName = '@bieberkit/internal';
const fetchRegistry = vi.fn<(url: string) => Promise<Response>>();
const publish = vi.mocked(execFileSync);

function addPackage(path: string, name: string, isPrivate = false) {
  const directory = join(root, path);
  mkdirSync(directory, { recursive: true });
  writeFileSync(
    join(directory, 'package.json'),
    JSON.stringify({
      name,
      version: '0.6.0',
      private: isPrivate,
      license: 'Apache-2.0',
      scripts: { prepublishOnly: 'exit 1' },
      dependencies: { react: '*' },
    }),
  );
  writeFileSync(join(directory, 'NOTICE'), 'Fixture notice');
  writeFileSync(join(directory, 'index.js'), 'throw Error("Fixture real code");');
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'bk-placeholders-test-'));
  writeFileSync(join(root, 'LICENSE'), 'Fixture license');
  addPackage('packages/core', existing);
  addPackage('packages/internal', privateName, true);
  addPackage('plugins/fresh', fresh);
  fetchRegistry.mockImplementation(
    async (input) => new Response(null, { status: input === registry + encodeURIComponent(existing) ? 200 : 404 }),
  );
  vi.stubGlobal('fetch', fetchRegistry);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchRegistry.mockReset();
  publish.mockReset();
  rmSync(root, { recursive: true, force: true });
});

it('previews public workspace names and skips the publish command by default', async () => {
  await publishPlaceholders([], root);
  expect(fetchRegistry.mock.calls.map(([url]) => url)).toEqual([
    registry + encodeURIComponent(existing),
    registry + encodeURIComponent(fresh),
  ]);
  expect(publish).not.toHaveBeenCalled();
});

it('publishes only a missing name and packs the isolated placeholder files under the placeholder tag', async () => {
  let temporary = '';
  publish.mockImplementation((_file, _args, options) => {
    temporary = String(options?.cwd);
    expect(readdirSync(temporary).toSorted()).toEqual(['LICENSE', 'NOTICE', 'README.md', 'package.json']);
    expect(JSON.parse(readFileSync(join(temporary, 'package.json'), 'utf8'))).toMatchObject({
      name: fresh,
      version: '0.0.1',
      license: 'Apache-2.0',
      publishConfig: { registry },
    });
    const manifest = readFileSync(join(temporary, 'package.json'), 'utf8');
    expect(manifest).not.toMatch(/prepublishOnly|dependencies|0\.6\.0/);
    return Buffer.alloc(0);
  });
  await publishPlaceholders(['--publish'], root);
  expect(publish).toHaveBeenCalledExactlyOnceWith(
    'pnpm',
    [
      'publish',
      '--registry',
      registry,
      '--access',
      'public',
      '--tag',
      'placeholder',
      '--ignore-scripts',
      '--no-git-checks',
    ],
    { cwd: temporary, stdio: 'inherit' },
  );
  expect(existsSync(temporary)).toBe(false);

  fetchRegistry.mockResolvedValue(new Response(null, { status: 200 }));
  await publishPlaceholders(['--publish', fresh], root);
  expect(publish).toHaveBeenCalledTimes(1);
});

it('fails on an unknown or private name before contacting the registry', async () => {
  await expect(publishPlaceholders([fresh, privateName], root)).rejects.toThrow(privateName);
  await expect(publishPlaceholders(['@bieberkit/no-package'], root)).rejects.toThrow('@bieberkit/no-package');
  expect(fetchRegistry).not.toHaveBeenCalled();
});

it.each([401, 403, 429, 503])('fails closed on registry HTTP %i', async (status) => {
  fetchRegistry.mockResolvedValue(new Response(null, { status }));
  await expect(publishPlaceholders(['--publish', fresh], root)).rejects.toThrow(
    `${fresh}: npm registry returned ${status}`,
  );
  expect(fetchRegistry).toHaveBeenCalledTimes(status === 429 || status === 503 ? 3 : 1);
  expect(publish).not.toHaveBeenCalled();
});

it('retries a timeout and skips the package when the registry confirms it exists', async () => {
  fetchRegistry.mockRejectedValueOnce(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));
  await publishPlaceholders(['--publish', existing], root);
  expect(fetchRegistry).toHaveBeenCalledTimes(2);
  expect(publish).not.toHaveBeenCalled();
});

it('retries HTTP 503 and publishes only after receiving a 404', async () => {
  fetchRegistry.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await publishPlaceholders(['--publish', fresh], root);
  expect(fetchRegistry).toHaveBeenCalledTimes(2);
  expect(publish).toHaveBeenCalledOnce();
});

it('reports the exhausted connection error and still checks later names', async () => {
  const connection = Object.assign(new Error('socket reset'), { code: 'ECONNRESET' });
  const error = new TypeError('fetch failed', { cause: connection });
  fetchRegistry.mockRejectedValueOnce(error).mockRejectedValueOnce(error).mockRejectedValueOnce(error);

  await expect(publishPlaceholders(['--publish', existing, fresh], root)).rejects.toThrow(
    `${existing}: could not reach the npm registry (ECONNRESET: socket reset)`,
  );
  expect(fetchRegistry.mock.calls.map(([url]) => url)).toEqual([
    registry + encodeURIComponent(existing),
    registry + encodeURIComponent(existing),
    registry + encodeURIComponent(existing),
    registry + encodeURIComponent(fresh),
  ]);
  expect(publish).toHaveBeenCalledOnce();
});
