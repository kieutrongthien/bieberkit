/**
 * BieberKit
 *
 * @file        packages/cli/src/registry.test.ts
 * @description Tests of the registry reader: the descriptors of blocks, their order of install, and the real registry of the repository (REG-01, REG-07, UI-09, SITE-08).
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

import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { CliError } from './errors.ts';
import { isBlockName, listBlocks, readBlock, registryRoot, resolveBlocks } from './registry.ts';

const made: string[] = [];
afterEach(() => {
  for (const path of made.splice(0)) rmSync(path, { recursive: true, force: true });
});

interface Descriptor {
  readonly title?: string;
  readonly description?: string;
  readonly files?: readonly string[];
  readonly dependencies?: Readonly<Record<string, string>>;
  readonly registryDependencies?: readonly string[];
  readonly plugins?: readonly string[];
  readonly wiring?: readonly string[];
}

/** A registry on disk: `blocks` by id with their descriptor, and `files` by path from the root of the registry. */
function makeRegistry(
  blocks: Readonly<Record<string, Descriptor>>,
  files: Readonly<Record<string, string>> = {},
): string {
  const root = mkdtempSync(join(tmpdir(), 'bk-registry-'));
  made.push(root);
  for (const [id, descriptor] of Object.entries(blocks)) {
    const path = join(root, 'blocks', `${id}.json`);
    mkdirSync(dirname(path), { recursive: true });
    const [app = '', name = ''] = id.split('/');
    writeFileSync(
      path,
      JSON.stringify({
        title: id,
        description: `The block ${name} of ${app}.`,
        files: [],
        dependencies: {},
        registryDependencies: [],
        plugins: [],
        wiring: [],
        ...descriptor,
      }),
    );
  }
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

function failure(run: () => unknown): CliError {
  try {
    run();
  } catch (error) {
    if (error instanceof CliError) return error;
    throw error;
  }
  throw new Error('It did not fail.');
}

describe('REG-03 the shape of a name', () => {
  it('REG-03 a block is <app>/<name>, and a plugin has no slash unless it is scoped', () => {
    expect(isBlockName('admin/import-page')).toBe(true);
    expect(isBlockName('whatever/else')).toBe(true);
    expect(isBlockName('@bieberkit/plugin-pages')).toBe(false);
    expect(isBlockName('bieberkit-plugin-notes')).toBe(false);
  });
});

describe('REG-01 the descriptors of a registry', () => {
  it('REG-01 reads a block with its files, dependencies, plugins and wiring', () => {
    const root = makeRegistry(
      {
        'admin/hello': {
          files: ['src/blocks/hello/Hello.tsx'],
          dependencies: { clsx: '2.1.1' },
          plugins: ['@bieberkit/plugin-pages'],
          wiring: ['Add it to part.ts.'],
        },
      },
      { 'admin/src/blocks/hello/Hello.tsx': 'export const hello = 1;\n' },
    );
    expect(readBlock('admin/hello', root)).toEqual({
      id: 'admin/hello',
      app: 'admin',
      name: 'hello',
      title: 'admin/hello',
      description: 'The block hello of admin.',
      files: ['src/blocks/hello/Hello.tsx'],
      dependencies: { clsx: '2.1.1' },
      registryDependencies: [],
      plugins: ['@bieberkit/plugin-pages'],
      wiring: ['Add it to part.ts.'],
    });
  });

  it('REG-01 lists the blocks sorted by id', () => {
    const root = makeRegistry({ 'site/b': {}, 'admin/z': {}, 'admin/a': {} });
    expect(listBlocks(root).map((block) => block.id)).toEqual(['admin/a', 'admin/z', 'site/b']);
  });

  it('REG-01 a block that is not there is BK_ADD_UNKNOWN_BLOCK, and the fix names the blocks', () => {
    const root = makeRegistry({ 'admin/hello': {} });
    const error = failure(() => readBlock('admin/helo', root));
    expect(error.code).toBe('BK_ADD_UNKNOWN_BLOCK');
    expect(error.fix).toContain('admin/hello');
  });

  it.each([
    ['a file that the registry does not hold', { files: ['src/missing.ts'] }],
    ['a path that leaves the app', { files: ['../server/src/x.ts'] }],
    ['an absolute path', { files: ['/etc/passwd'] }],
    ['a path outside src', { files: ['package.json'] }],
    ['a dependency that is a range', { dependencies: { clsx: '^2.1.1' } }],
    ['a dependency that is a tag', { dependencies: { clsx: 'latest' } }],
    ['the same file twice', { files: ['src/a.ts', 'src/a.ts'] }],
  ] as const)('REG-01 refuses %s as BK_REGISTRY_INVALID', (_name, descriptor) => {
    const root = makeRegistry({ 'admin/bad': descriptor }, { 'admin/src/a.ts': 'x\n' });
    expect(failure(() => readBlock('admin/bad', root)).code).toBe('BK_REGISTRY_INVALID');
  });

  it('REG-01 an app that does not exist is BK_REGISTRY_INVALID', () => {
    const root = makeRegistry({ 'mobile/app': {} });
    expect(failure(() => readBlock('mobile/app', root)).code).toBe('BK_REGISTRY_INVALID');
  });

  it('REG-01 a descriptor with a key that nobody reads is BK_REGISTRY_INVALID', () => {
    const root = makeRegistry({ 'admin/odd': {} });
    const path = join(root, 'blocks/admin/odd.json');
    writeFileSync(path, JSON.stringify({ ...JSON.parse(readFileSync(path, 'utf8')), surprise: true }));
    expect(failure(() => readBlock('admin/odd', root)).code).toBe('BK_REGISTRY_INVALID');
  });
});

describe('REG-07 the order of install', () => {
  it('REG-07 a block comes after the blocks that it needs, each once', () => {
    const root = makeRegistry({
      'site/card': { registryDependencies: ['site/utils'] },
      'site/button': { registryDependencies: ['site/utils'] },
      'site/utils': {},
      'site/page': { registryDependencies: ['site/card', 'site/button'] },
    });
    expect(resolveBlocks('site/page', root).map((block) => block.id)).toEqual([
      'site/utils',
      'site/card',
      'site/button',
      'site/page',
    ]);
  });

  it('REG-07 a block that needs a block that is not there is BK_ADD_UNKNOWN_BLOCK', () => {
    const root = makeRegistry({ 'site/page': { registryDependencies: ['site/gone'] } });
    expect(failure(() => resolveBlocks('site/page', root)).code).toBe('BK_ADD_UNKNOWN_BLOCK');
  });

  it('REG-07 a cycle is BK_REGISTRY_INVALID', () => {
    const root = makeRegistry({
      'site/a': { registryDependencies: ['site/b'] },
      'site/b': { registryDependencies: ['site/a'] },
    });
    expect(failure(() => resolveBlocks('site/a', root)).code).toBe('BK_REGISTRY_INVALID');
  });
});

/** The names of the packages that a source file imports, without a relative path or a built-in. */
function importedPackages(text: string): string[] {
  const names = new Set<string>();
  for (const match of text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    const specifier = match[1] ?? '';
    if (specifier.startsWith('.') || specifier.startsWith('node:')) continue;
    const parts = specifier.split('/');
    names.add(specifier.startsWith('@') ? parts.slice(0, 2).join('/') : (parts[0] ?? ''));
  }
  return [...names];
}

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    // What a tool leaves in the folder (`.turbo`, `node_modules`) is not the registry.
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

/** What a project made by `create` already has in each app, so that a block need not declare it. */
const PROVIDED: Readonly<Record<string, readonly string[]>> = {
  admin: ['@bieberkit/admin-antd', '@bieberkit/admin-core', '@tanstack/react-query', 'antd', 'react', 'react-dom'],
  site: ['react', 'react-dom', '@bieberkit/site-kit', '@bieberkit/content'],
  server: ['@bieberkit/core', '@bieberkit/data', '@bieberkit/http', '@bieberkit/queue', 'zod'],
};

describe('REG-01 the registry of the repository', () => {
  const root = registryRoot();
  const blocks = listBlocks(root);

  it('UI-09 holds the dashboards, the approval form, the import wizard and the module recipe', () => {
    const ids = blocks.map((block) => block.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'admin/dashboard-counts',
        'admin/approval-panel',
        'admin/import-page',
        'server/approvals',
      ]),
    );
  });

  it('SITE-08 holds the shadcn/ui components of the site, on Base UI and Tailwind CSS 4', () => {
    const ids = blocks.filter((block) => block.app === 'site').map((block) => block.id);
    expect(ids).toEqual(expect.arrayContaining(['site/ui-utils', 'site/ui-button', 'site/ui-card', 'site/ui-input']));
    const dependencies = Object.assign(
      {},
      ...blocks.filter((block) => block.app === 'site').map((b) => b.dependencies),
    );
    expect(Object.keys(dependencies)).toEqual(expect.arrayContaining(['@base-ui/react', 'tailwindcss']));
  });

  it.each(blocks.map((block) => [block.id, block] as const))('REG-01 %s is complete and consistent', (_id, block) => {
    expect(block.title.length).toBeGreaterThan(0);
    expect(block.description.length).toBeGreaterThan(10);
    expect(block.files.length).toBeGreaterThan(0);
    // The wiring is what the person does by hand, so a block that has a page or a part says it.
    expect(block.app === 'admin' && block.wiring.length === 0).toBe(false);
    const provided = PROVIDED[block.app] ?? [];
    const own = resolveBlocks(block.id, root).flatMap((item) => Object.keys(item.dependencies));
    const problems: string[] = [];
    for (const file of block.files) {
      const text = readFileSync(join(root, block.app, file), 'utf8');
      // Section 23.7: what is copied in keeps the BieberKit header.
      if (!text.includes('@license     Apache-2.0') || !text.includes('SPDX-License-Identifier: Apache-2.0')) {
        problems.push(`${file} has no BieberKit header`);
      }
      for (const name of importedPackages(text)) {
        if (![...provided, ...own].includes(name)) {
          problems.push(`${file} imports ${name}, which neither the project has nor the block declares`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('REG-01 every file of the registry belongs to a block, so that nothing is left behind', () => {
    const owned = new Set(blocks.flatMap((block) => block.files.map((file) => join(root, block.app, file))));
    const stray = [...walk(root)].filter(
      (path) =>
        !owned.has(path) &&
        !path.startsWith(join(root, 'blocks')) &&
        !path.startsWith(join(root, 'tests')) &&
        !/(?:^|\/)(?:README\.md|package\.json|tsconfig\.json)$/.test(path),
    );
    expect(stray).toEqual([]);
  });
});
