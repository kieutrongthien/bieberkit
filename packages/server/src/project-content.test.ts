/**
 * BieberKit
 *
 * @file        packages/server/src/project-content.test.ts
 * @description Tests the project resolver for portable plugin content blocks (CNT-01).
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

import { expect, it } from 'vitest';
import { loadProject } from './project.ts';
import { makeProject } from './testing/project.ts';

const definitions = (names: readonly string[]) =>
  `${JSON.stringify(names)}.map((type) => ({ type, schema: z.string(), render: (data) => ({tag: 'p', children: [data]}) }))`;

function fixture(declared: readonly string[], portable: readonly string[] | undefined) {
  const base = 'node_modules/@example/plugin-review/';
  return makeProject({
    'bieberkit.config.ts': `export default {
      name: 'demo', author: 'Test <test@example.com>', license: 'UNLICENSED',
      database: { dialect: 'sqlite' }, tenancy: { mode: 'single' },
      locales: { default: 'en', supported: ['en'] }, plugins: ['@example/plugin-review'],
    };`,
    [base + 'package.json']: JSON.stringify({
      name: '@example/plugin-review',
      type: 'module',
      exports: { '.': './index.js', ...(portable === undefined ? {} : { './content': './content.js' }) },
    }),
    [base + 'index.js']: `import * as z from 'zod/mini';
      import { definePlugin } from '@bieberkit/core';
      export default definePlugin({
        name: '@example/plugin-review', version: '0.1.0', core: '*', dialects: ['sqlite'],
        blocks: ${definitions(declared)},
      });`,
    [base + 'content.js']: `import * as z from 'zod/mini'; export const blocks = ${definitions(portable ?? [])};`,
  });
}

it('CNT-01 loads declared blocks for runtime HTML and exposes the portable entry for the bundles', async () => {
  const project = fixture(['review.note'], ['review.note']);
  try {
    const loaded = await loadProject(project.root);
    const document = { version: 1, blocks: [{ type: 'review.note', data: '<note>' }] };
    expect(loaded.content.parse(document)).toEqual(document);
    expect(loaded.content.html(document)).toBe('<p>&lt;note&gt;</p>');
    expect(loaded.contentEntries).toEqual([expect.stringMatching(/plugin-review[/\\]content\.js$/)]);
  } finally {
    project.cleanup();
  }
});

it.each([
  [['elsewhere.note'], ['elsewhere.note'], 'CONTENT_BLOCK_INVALID'],
  [['review.note', 'review.note'], ['review.note', 'review.note'], 'CONTENT_BLOCK_INVALID'],
  [['review.note'], ['review.quote'], 'CONTENT_BLOCK_INVALID'],
  [['review.note'], undefined, 'BK_PLUGIN_CONTENT_EXPORT'],
] as const)('CNT-01 rejects mismatched or invalid plugin declarations %j / %j', async (declared, portable, code) => {
  const project = fixture(declared, portable);
  try {
    await expect(loadProject(project.root)).rejects.toMatchObject({ code });
  } finally {
    project.cleanup();
  }
});
