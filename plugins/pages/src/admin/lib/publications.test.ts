/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/lib/publications.test.ts
 * @description Tests parsing and query encoding for localized publication summaries.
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

import { createAdminClient } from '@bieberkit/admin-core';
import { expect, it } from 'vitest';
import { listPublications } from './publications.ts';

it('CMS-UX-02 requests the chosen locale and parses localized summary fields', async () => {
  const urls: URL[] = [];
  const client = createAdminClient({
    baseUrl: 'https://admin.example.test',
    fetch: async (input) => {
      urls.push(new URL(input instanceof Request ? input.url : input));
      return Response.json({
        data: [
          {
            id: 'one',
            kind: 'article',
            title: 'Cẩm nang',
            locale: 'vi',
            slug: 'cam-nang-moi',
            publishedSlug: 'cam-nang',
            updatedAt: '2026-12-04T10:15:00.000Z',
            status: 'changed',
          },
          { id: 'two', kind: 'page', locale: 'vi', status: 'missing', updatedAt: 42 },
          { id: 'broken', kind: 'invalid' },
        ],
        total: 102,
      });
    },
  });
  const result = await listPublications(client, 2, {
    locale: 'vi',
    q: 'Cẩm & nang',
    kind: 'article',
    published: false,
  });
  expect(result).toEqual({
    data: [
      {
        id: 'one',
        kind: 'article',
        title: 'Cẩm nang',
        locale: 'vi',
        slug: 'cam-nang-moi',
        publishedSlug: 'cam-nang',
        updatedAt: '2026-12-04T10:15:00.000Z',
        status: 'changed',
      },
      { id: 'two', kind: 'page', locale: 'vi', status: 'missing' },
    ],
    total: 102,
  });
  expect(urls.map(({ searchParams }) => Object.fromEntries(searchParams))).toEqual([
    { page: '2', locale: 'vi', q: 'Cẩm & nang', kind: 'article', published: 'false' },
  ]);
});

it('CMS-UX-02 keeps older summary responses usable and ignores an unknown status', async () => {
  const client = createAdminClient({
    fetch: async () => Response.json({ data: [{ id: 'one', kind: 'page', title: 'Old title', status: 'future' }] }),
  });
  await expect(listPublications(client, 1)).resolves.toEqual({
    data: [{ id: 'one', kind: 'page', title: 'Old title' }],
    total: 1,
  });
});
