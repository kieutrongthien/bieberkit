/**
 * BieberKit
 *
 * @file        packages/cli/src/upgrade.test.ts
 * @description Tests of bieberkit upgrade: one version for every @bieberkit package of a project, codemods in order, nothing written on a refusal.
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

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { upgradeCommand } from './commands/upgrade.ts';
import { createRunner } from 'create-bieberkit/kit';
import type { Spawn } from './processes.ts';
import type { Codemod } from './upgrade.ts';

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

function project(files: Readonly<Record<string, object | string>>): string {
  const root = mkdtempSync(join(tmpdir(), 'bk-upgrade-'));
  cleanups.push(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, 'bieberkit.config.ts'), 'export default {};\n');
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}\n`);
  }
  return root;
}

const json = (root: string, path: string): Record<string, Record<string, string>> =>
  JSON.parse(readFileSync(join(root, path), 'utf8'));

const OLD = {
  'package.json': {
    name: 'demo',
    devDependencies: { bieberkit: '0.5.0', '@bieberkit/core': '0.5.0', typescript: '7.0.2' },
  },
  'apps/server/package.json': {
    name: '@demo/server',
    dependencies: { '@bieberkit/server': '0.5.0', '@bieberkit/plugin-roles': '0.5.0', zod: '4.0.0' },
  },
  'apps/admin/package.json': { name: '@demo/admin', dependencies: { '@bieberkit/admin-core': '0.5.0' } },
};

interface Call {
  readonly args: readonly string[];
  readonly cwd: string;
}

async function upgrade(
  root: string,
  argv: string[],
  options: { codemods?: readonly Codemod[]; fail?: boolean; current?: string } = {},
) {
  const calls: Call[] = [];
  const spawn: Spawn = (_file, args, where) => {
    calls.push({ args, cwd: where.cwd });
    return { exit: Promise.resolve(options.fail === true ? 1 : 0), kill: () => undefined };
  };
  const out: string[] = [];
  const run = createRunner({
    name: 'bieberkit',
    version: '0.0.0',
    commands: [upgradeCommand({ spawn, codemods: options.codemods ?? [], current: options.current ?? '0.6.1' })],
  });
  const code = await run(['upgrade', ...argv, '--json'], {
    stdout: (text) => out.push(text),
    stderr: () => undefined,
    cwd: root,
  });
  const parsed: unknown = JSON.parse(out.join(''));
  const document = typeof parsed === 'object' && parsed !== null ? Object.fromEntries(Object.entries(parsed)) : {};
  return { code, calls, data: Object(document['data']), error: Object(document['error']) };
}

describe('P11 bieberkit upgrade moves every @bieberkit package of the project to one version', () => {
  it('P11 pins the root and every app at the version of the installed framework, and leaves other packages alone', async () => {
    const root = project(OLD);
    const { code, data, calls } = await upgrade(root, []);
    expect(code).toBe(0);
    expect(data.from).toBe('0.5.0');
    expect(data.to).toBe('0.6.1');
    expect(data.next).toBe('bieberkit migrate --status');
    expect(json(root, 'package.json')['devDependencies']).toEqual({
      bieberkit: '0.6.1',
      '@bieberkit/core': '0.6.1',
      typescript: '7.0.2',
    });
    expect(json(root, 'apps/server/package.json')['dependencies']).toEqual({
      '@bieberkit/server': '0.6.1',
      '@bieberkit/plugin-roles': '0.6.1',
      zod: '4.0.0',
    });
    expect(json(root, 'apps/admin/package.json')['dependencies']).toEqual({ '@bieberkit/admin-core': '0.6.1' });
    expect(calls).toEqual([{ args: ['install'], cwd: root }]);
  });

  it('P11 --to picks the version, and --no-install leaves the installation to the person', async () => {
    const root = project(OLD);
    const { data, calls } = await upgrade(root, ['--to', '0.7.0-beta.1', '--no-install']);
    expect(data.to).toBe('0.7.0-beta.1');
    expect(json(root, 'package.json')['devDependencies']?.['bieberkit']).toBe('0.7.0-beta.1');
    expect(calls).toEqual([]);
  });

  it('P11 --dry-run says what would change and writes nothing', async () => {
    const root = project(OLD);
    const before = readFileSync(join(root, 'package.json'), 'utf8');
    const { code, data, calls } = await upgrade(root, ['--dry-run']);
    expect(code).toBe(0);
    expect(data.files).toEqual(['apps/admin/package.json', 'apps/server/package.json', 'package.json']);
    expect(readFileSync(join(root, 'package.json'), 'utf8')).toBe(before);
    expect(calls).toEqual([]);
  });

  it('P11 keeps the specs that are not versions: workspace, link, file and catalog', async () => {
    const root = project({
      'package.json': {
        name: 'demo',
        devDependencies: { bieberkit: '0.5.0', '@bieberkit/core': 'workspace:*', '@bieberkit/data': 'catalog:' },
      },
    });
    await upgrade(root, ['--no-install']);
    expect(json(root, 'package.json')['devDependencies']).toEqual({
      bieberkit: '0.6.1',
      '@bieberkit/core': 'workspace:*',
      '@bieberkit/data': 'catalog:',
    });
  });

  it('P11 says that nothing is left to do when the project is on the version already', async () => {
    const root = project({ 'package.json': { name: 'demo', devDependencies: { bieberkit: '0.6.1' } } });
    const { code, data, calls } = await upgrade(root, []);
    expect(code).toBe(0);
    expect(data.files).toEqual([]);
    expect(calls).toEqual([]);
  });
});

describe('P11 bieberkit upgrade refuses before it writes', () => {
  it('P11 refuses a downgrade with BK_UPGRADE_DOWNGRADE', async () => {
    const root = project(OLD);
    const before = readFileSync(join(root, 'package.json'), 'utf8');
    const { code, error } = await upgrade(root, ['--to', '0.4.0']);
    expect(code).toBe(1);
    expect(error.code).toBe('BK_UPGRADE_DOWNGRADE');
    expect(readFileSync(join(root, 'package.json'), 'utf8')).toBe(before);
  });

  it('P11 refuses a version that is not one with BK_USAGE_UPGRADE_VERSION', async () => {
    const { code, error } = await upgrade(project(OLD), ['--to', 'latest']);
    expect(code).toBe(2);
    expect(error.code).toBe('BK_USAGE_UPGRADE_VERSION');
  });

  it('P11 refuses a project that has no bieberkit with BK_UPGRADE_NO_FRAMEWORK', async () => {
    const root = project({ 'package.json': { name: 'demo', dependencies: { zod: '4.0.0' } } });
    const { code, error } = await upgrade(root, []);
    expect(code).toBe(1);
    expect(error.code).toBe('BK_UPGRADE_NO_FRAMEWORK');
  });

  it('P11 puts the manifests back when pnpm install fails', async () => {
    const root = project(OLD);
    const before = readFileSync(join(root, 'package.json'), 'utf8');
    const { code, error } = await upgrade(root, [], { fail: true });
    expect(code).toBe(1);
    expect(error.code).toBe('BK_PNPM_FAILED');
    expect(readFileSync(join(root, 'package.json'), 'utf8')).toBe(before);
  });
});

const renamed = (id: string, version: string, log: string[]): Codemod => ({
  id,
  version,
  describe: `Codemod ${id}`,
  run: (root) => {
    log.push(id);
    writeFileSync(join(root, `${id}.txt`), 'done\n');
    return [`${id}.txt`];
  },
});

describe('24.2 every breaking change ships a codemod that upgrade runs', () => {
  it('24.2 runs the codemods of the releases after the one the project is on, up to the target, in order', async () => {
    const root = project(OLD);
    const log: string[] = [];
    const codemods = [
      renamed('later', '0.7.0', log),
      renamed('old', '0.4.0', log),
      renamed('b', '0.6.0', log),
      renamed('a', '0.5.1', log),
    ];
    const { data } = await upgrade(root, ['--to', '0.6.1', '--no-install'], { codemods });
    expect(log).toEqual(['a', 'b']);
    expect(data.codemods).toEqual([
      { id: 'a', version: '0.5.1', describe: 'Codemod a', files: ['a.txt'] },
      { id: 'b', version: '0.6.0', describe: 'Codemod b', files: ['b.txt'] },
    ]);
    expect(existsSync(join(root, 'later.txt'))).toBe(false);
  });

  it('24.2 --dry-run names the codemods and runs none', async () => {
    const root = project(OLD);
    const log: string[] = [];
    const { data } = await upgrade(root, ['--dry-run'], { codemods: [renamed('a', '0.6.0', log)] });
    expect(log).toEqual([]);
    expect(data.codemods).toEqual([{ id: 'a', version: '0.6.0', describe: 'Codemod a', files: [] }]);
  });

  it('24.2 puts the manifests back when a codemod fails, and the error names the codemod', async () => {
    const root = project(OLD);
    const before = readFileSync(join(root, 'package.json'), 'utf8');
    const broken: Codemod = {
      id: 'broken',
      version: '0.6.0',
      describe: 'Breaks',
      run: () => {
        throw new Error('no parser');
      },
    };
    const { code, error } = await upgrade(root, ['--no-install'], { codemods: [broken] });
    expect(code).toBe(1);
    expect(error.code).toBe('BK_UPGRADE_CODEMOD');
    expect(String(error.message)).toContain('broken');
    expect(readFileSync(join(root, 'package.json'), 'utf8')).toBe(before);
  });
});
