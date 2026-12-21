/**
 * BieberKit
 *
 * @file        packages/cli/src/add-block.test.ts
 * @description Tests of bieberkit add for a registry block: files copied as they are, conflicts, dependencies, wiring and the undo (REG-03 to REG-07, section 23.7).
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
import { createRunner } from 'create-bieberkit/kit';
import { addCommand } from './commands/plugin.ts';
import { listBlocks, registryRoot } from './registry.ts';
import type { Spawn } from './processes.ts';
import { makeProject } from './testing/project.ts';

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const HEADER = `/**
 * BieberKit
 *
 * @file        src/blocks/hello/Hello.tsx
 * @license     Apache-2.0
 */
`;

interface Call {
  readonly args: readonly string[];
  readonly cwd: string;
}

function pnpm(options: { fail?: boolean } = {}): { spawn: Spawn; calls: Call[] } {
  const calls: Call[] = [];
  const spawn: Spawn = (_file, args, where) => {
    calls.push({ args, cwd: where.cwd });
    return { exit: Promise.resolve(options.fail === true ? 1 : 0), kill: () => undefined };
  };
  return { spawn, calls };
}

interface Setup {
  readonly root: string;
  readonly registry: string;
}

/** A project with the apps that the test names, and a registry with the blocks and files that it gives. */
function setup(
  options: {
    apps?: readonly string[];
    blocks?: Readonly<Record<string, object>>;
    files?: Readonly<Record<string, string>>;
    plugins?: readonly string[];
  } = {},
): Setup {
  const project = makeProject({
    plugins: (options.plugins ?? []).map((name) => ({ name })),
    files: Object.fromEntries((options.apps ?? ['admin']).map((app) => [`apps/${app}/package.json`, '{}'])),
  });
  const registry = mkdtempSync(join(tmpdir(), 'bk-registry-'));
  cleanups.push(
    () => project.cleanup(),
    () => rmSync(registry, { recursive: true, force: true }),
  );
  const blocks = options.blocks ?? {
    'admin/hello': {
      files: ['src/blocks/hello/Hello.tsx'],
      dependencies: { clsx: '2.1.1' },
      wiring: ['Add Hello to the homeBlocks of apps/admin/src/part.ts.'],
    },
  };
  for (const [id, descriptor] of Object.entries(blocks)) {
    const [app = '', name = ''] = id.split('/');
    mkdirSync(join(registry, 'blocks', app), { recursive: true });
    writeFileSync(
      join(registry, 'blocks', app, `${name}.json`),
      JSON.stringify({
        title: id,
        description: `The block ${name} of the app ${app}.`,
        files: [],
        dependencies: {},
        registryDependencies: [],
        plugins: [],
        wiring: [],
        ...descriptor,
      }),
    );
  }
  const files = options.files ?? { 'admin/src/blocks/hello/Hello.tsx': `${HEADER}export const Hello = 1;\n` };
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(registry, path)), { recursive: true });
    writeFileSync(join(registry, path), text);
  }
  return { root: project.root, registry };
}

async function run(where: Setup, spawn: Spawn, argv: string[]) {
  const runner = createRunner({
    name: 'bieberkit',
    version: '0.0.0',
    commands: [addCommand({ spawn, registry: where.registry })],
  });
  const out: string[] = [];
  const err: string[] = [];
  const code = await runner(argv, { stdout: (t) => out.push(t), stderr: (t) => err.push(t), cwd: where.root });
  const parsed: unknown = argv.includes('--json') ? JSON.parse(out[0] ?? '{}') : undefined;
  const json = typeof parsed === 'object' && parsed !== null ? Object.fromEntries(Object.entries(parsed)) : {};
  return { code, out: out.join(''), err: err.join(''), data: Object(json['data']), error: Object(json['error']) };
}

const HELLO = 'apps/admin/src/blocks/hello/Hello.tsx';

describe('REG-03 bieberkit add <app>/<name>', () => {
  it('REG-04 copies the files byte for byte, so that the BieberKit header stays (section 23.7)', async () => {
    const where = setup();
    const { spawn } = pnpm();
    const result = await run(where, spawn, ['add', 'admin/hello', '--json']);
    expect(result.code).toBe(0);
    expect(readFileSync(join(where.root, HELLO), 'utf8')).toBe(`${HEADER}export const Hello = 1;\n`);
    expect(result.data).toMatchObject({ block: 'admin/hello', written: [HELLO], kept: [] });
  });

  it('REG-05 adds the dependencies at the exact version in the app, once, with the supply chain as it is', async () => {
    const where = setup();
    const { spawn, calls } = pnpm();
    await run(where, spawn, ['add', 'admin/hello']);
    expect(calls).toEqual([{ args: ['add', '--save-exact', 'clsx@2.1.1'], cwd: join(where.root, 'apps/admin') }]);
  });

  it('REG-07 says what the person does by hand, and where the files went', async () => {
    const where = setup();
    const { out } = await run(where, pnpm().spawn, ['add', 'admin/hello']);
    expect(out).toContain(`Wrote ${HELLO}`);
    expect(out).toContain('Add Hello to the homeBlocks of apps/admin/src/part.ts.');
  });

  it('REG-04 a file that is there with the same content is kept, and the run is a success', async () => {
    const where = setup();
    await run(where, pnpm().spawn, ['add', 'admin/hello']);
    const again = await run(where, pnpm().spawn, ['add', 'admin/hello', '--json']);
    expect(again.code).toBe(0);
    expect(again.data).toMatchObject({ written: [], kept: [HELLO] });
  });

  it('REG-04 a file that was changed stops the run with BK_ADD_FILE_EXISTS, and nothing is written or installed', async () => {
    const where = setup({
      blocks: {
        'admin/hello': { files: ['src/blocks/hello/A.tsx', 'src/blocks/hello/B.tsx'], dependencies: { clsx: '2.1.1' } },
      },
      files: {
        'admin/src/blocks/hello/A.tsx': `${HEADER}a\n`,
        'admin/src/blocks/hello/B.tsx': `${HEADER}b\n`,
      },
    });
    const own = join(where.root, 'apps/admin/src/blocks/hello/B.tsx');
    mkdirSync(dirname(own), { recursive: true });
    writeFileSync(own, 'mine\n');
    const { spawn, calls } = pnpm();
    const result = await run(where, spawn, ['add', 'admin/hello', '--json']);
    expect([result.code, result.error['code']]).toEqual([1, 'BK_ADD_FILE_EXISTS']);
    expect(String(result.error['fix'])).toContain('--overwrite');
    expect(readFileSync(own, 'utf8')).toBe('mine\n');
    expect(existsSync(join(where.root, 'apps/admin/src/blocks/hello/A.tsx'))).toBe(false);
    expect(calls).toEqual([]);
  });

  it('REG-04 --overwrite replaces the file that was changed', async () => {
    const where = setup();
    const own = join(where.root, HELLO);
    mkdirSync(dirname(own), { recursive: true });
    writeFileSync(own, 'mine\n');
    const result = await run(where, pnpm().spawn, ['add', 'admin/hello', '--overwrite']);
    expect(result.code).toBe(0);
    expect(readFileSync(own, 'utf8')).toBe(`${HEADER}export const Hello = 1;\n`);
  });

  it('REG-05 a pnpm that fails removes the files that this run wrote, and keeps the ones that were there', async () => {
    const where = setup({
      blocks: {
        'admin/hello': { files: ['src/blocks/hello/A.tsx', 'src/blocks/hello/B.tsx'], dependencies: { clsx: '2.1.1' } },
      },
      files: { 'admin/src/blocks/hello/A.tsx': `${HEADER}a\n`, 'admin/src/blocks/hello/B.tsx': `${HEADER}b\n` },
    });
    const kept = join(where.root, 'apps/admin/src/blocks/hello/B.tsx');
    mkdirSync(dirname(kept), { recursive: true });
    writeFileSync(kept, `${HEADER}b\n`);
    const result = await run(where, pnpm({ fail: true }).spawn, ['add', 'admin/hello', '--json']);
    expect([result.code, result.error['code']]).toEqual([1, 'BK_PNPM_FAILED']);
    expect(existsSync(join(where.root, 'apps/admin/src/blocks/hello/A.tsx'))).toBe(false);
    expect(existsSync(join(where.root, 'apps/admin/src/blocks'))).toBe(true);
    expect(readFileSync(kept, 'utf8')).toBe(`${HEADER}b\n`);
  });

  it('REG-05 a block without dependencies runs no pnpm', async () => {
    const where = setup({ blocks: { 'admin/hello': { files: ['src/blocks/hello/Hello.tsx'] } } });
    const { spawn, calls } = pnpm();
    expect((await run(where, spawn, ['add', 'admin/hello'])).code).toBe(0);
    expect(calls).toEqual([]);
  });

  it('REG-06 an app that the project does not have is BK_ADD_APP_MISSING, and nothing is written', async () => {
    const where = setup({ apps: ['server'] });
    const result = await run(where, pnpm().spawn, ['add', 'admin/hello', '--json']);
    expect([result.code, result.error['code']]).toEqual([1, 'BK_ADD_APP_MISSING']);
    expect(existsSync(join(where.root, HELLO))).toBe(false);
  });

  it('REG-06 a plugin that the config does not list is BK_ADD_REQUIRES_PLUGIN, and nothing is written', async () => {
    const where = setup({
      blocks: { 'admin/hello': { files: ['src/blocks/hello/Hello.tsx'], plugins: ['@bieberkit/plugin-pages'] } },
    });
    const result = await run(where, pnpm().spawn, ['add', 'admin/hello', '--json']);
    expect([result.code, result.error['code']]).toEqual([1, 'BK_ADD_REQUIRES_PLUGIN']);
    expect(String(result.error['fix'])).toContain('bieberkit add @bieberkit/plugin-pages');
    expect(existsSync(join(where.root, HELLO))).toBe(false);
  });

  it('REG-06 a plugin that the config lists lets the block in', async () => {
    const where = setup({
      plugins: ['@bieberkit/plugin-pages'],
      blocks: { 'admin/hello': { files: ['src/blocks/hello/Hello.tsx'], plugins: ['@bieberkit/plugin-pages'] } },
    });
    expect((await run(where, pnpm().spawn, ['add', 'admin/hello'])).code).toBe(0);
  });

  it('REG-07 installs the blocks that a block needs first, once, and adds the dependencies of each app together', async () => {
    const where = setup({
      apps: ['site'],
      blocks: {
        'site/utils': { files: ['src/lib/utils.ts'], dependencies: { clsx: '2.1.1' } },
        'site/button': {
          files: ['src/components/ui/button.tsx'],
          dependencies: { 'tailwind-merge': '3.7.3' },
          registryDependencies: ['site/utils'],
        },
        'site/card': {
          files: ['src/components/ui/card.tsx'],
          registryDependencies: ['site/utils'],
        },
      },
      files: {
        'site/src/lib/utils.ts': `${HEADER}u\n`,
        'site/src/components/ui/button.tsx': `${HEADER}b\n`,
        'site/src/components/ui/card.tsx': `${HEADER}c\n`,
      },
    });
    const { spawn, calls } = pnpm();
    await run(where, spawn, ['add', 'site/button']);
    const second = await run(where, spawn, ['add', 'site/card', '--json']);
    expect(calls[0]).toEqual({
      args: ['add', '--save-exact', 'clsx@2.1.1', 'tailwind-merge@3.7.3'],
      cwd: join(where.root, 'apps/site'),
    });
    // The second run finds utils there and the same, and has no dependency of its own to add besides the one of utils.
    expect(second.data).toMatchObject({ written: ['apps/site/src/components/ui/card.tsx'] });
    expect(readFileSync(join(where.root, 'apps/site/src/lib/utils.ts'), 'utf8')).toBe(`${HEADER}u\n`);
  });

  it('REG-03 --dry-run writes nothing, runs no pnpm, and says what it would do', async () => {
    const where = setup();
    const { spawn, calls } = pnpm();
    const result = await run(where, spawn, ['add', 'admin/hello', '--dry-run', '--json']);
    expect(result.code).toBe(0);
    expect(result.data).toMatchObject({
      dryRun: true,
      written: [HELLO],
      dependencies: { 'apps/admin': ['clsx@2.1.1'] },
    });
    expect(existsSync(join(where.root, HELLO))).toBe(false);
    expect(calls).toEqual([]);
  });

  it('REG-03 --list prints the blocks with their descriptions, and needs no project', async () => {
    const where = setup({
      blocks: { 'admin/hello': { files: ['src/blocks/hello/Hello.tsx'] }, 'site/card': {} },
    });
    const result = await run(where, pnpm().spawn, ['add', '--list']);
    expect(result.code).toBe(0);
    expect(result.out).toContain('admin/hello');
    expect(result.out).toContain('The block card of the app site.');
  });

  it('REG-03 a block that does not exist is BK_ADD_UNKNOWN_BLOCK', async () => {
    const where = setup();
    const result = await run(where, pnpm().spawn, ['add', 'admin/nothing', '--json']);
    expect([result.code, result.error['code']]).toEqual([1, 'BK_ADD_UNKNOWN_BLOCK']);
  });

  it('REG-03 add without a name and without --list is a usage error', async () => {
    const where = setup();
    const result = await run(where, pnpm().spawn, ['add', '--json']);
    expect(result.code).toBe(2);
  });

  it('REG-03 a name with a slash that is scoped is still a plugin, so it never reaches the registry', async () => {
    const where = setup();
    const { spawn, calls } = pnpm();
    const result = await run(where, spawn, ['add', '@bieberkit/plugin-pages', '--json']);
    // The plugin path runs pnpm, and then cannot load a plugin that the test did not install: it is not a block error.
    expect(result.error['code']).not.toBe('BK_ADD_UNKNOWN_BLOCK');
    expect(calls[0]?.args).toEqual(['add', '@bieberkit/plugin-pages']);
  });
});

describe('REG-04 the registry of the repository', () => {
  const real = registryRoot();
  const blocks = listBlocks(real);

  it.each(blocks.map((block) => [block.id] as const))(
    'REG-04 %s installs into a project that has the app, with the bytes of the registry and its header',
    async (id) => {
      const project = makeProject({
        plugins: [],
        files: Object.fromEntries(['admin', 'site', 'server'].map((app) => [`apps/${app}/package.json`, '{}'])),
      });
      cleanups.push(() => project.cleanup());
      const where: Setup = { root: project.root, registry: real };
      const { spawn, calls } = pnpm();
      const result = await run(where, spawn, ['add', id, '--json']);
      expect([result.code, result.error]).toEqual([0, {}]);
      const names: unknown = result.data['installed'];
      const installed = (Array.isArray(names) ? names : []).map((name) => blocks.find((block) => block.id === name));
      for (const block of installed) {
        for (const file of block?.files ?? []) {
          const copy = readFileSync(join(project.root, 'apps', block?.app ?? '', file), 'utf8');
          expect(copy).toBe(readFileSync(join(real, block?.app ?? '', file), 'utf8'));
          expect(copy).toContain('@license     Apache-2.0');
        }
      }
      // The exact versions of the blocks, once for each app, and never with a range.
      for (const call of calls) {
        expect(call.args.slice(0, 2)).toEqual(['add', '--save-exact']);
        for (const spec of call.args.slice(2)) expect(spec).toMatch(/^(?:@[^@]+\/)?[^@]+@\d+\.\d+\.\d+$/);
      }
    },
  );
});
