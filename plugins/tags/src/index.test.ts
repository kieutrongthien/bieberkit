/**
 * BieberKit
 *
 * @file        plugins/tags/src/index.test.ts
 * @description Verifies reusable publication tags and uniqueness of their assignments.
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

import { uuid7 } from '@bieberkit/data';
import { DEFAULT_TENANT } from '@bieberkit/data/orm';
import pages from '@bieberkit/plugin-pages';
import redirects from '@bieberkit/plugin-redirects';
import { createTestApp } from '@bieberkit/testing';
import type { Reply } from '@bieberkit/testing';
import { expect, it } from 'vitest';
import tags from './index.ts';

const base = '/api/v1/tags/tags';

function idOf(reply: Reply): string {
  const data = reply.body['data'];
  if (typeof data !== 'object' || data === null || !('id' in data) || typeof data.id !== 'string')
    throw new Error('The new record must have an identifier.');
  return data.id;
}

it('persists a tag for several publications and removes assignments with the tag', async () => {
  const app = await createTestApp({
    modules: [redirects.module, pages.module, tags.module],
    tenant: DEFAULT_TENANT,
    roles: { editor: ['pages.read', 'pages.manage', 'tags.read', 'tags.manage'] },
  });
  try {
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const first = idOf(await editor.post('/api/v1/pages/publications', { kind: 'article' }));
    const second = idOf(await editor.post('/api/v1/pages/publications', { kind: 'page' }));
    const input = { name: 'Guides', slug: 'guides' };
    expect(
      (await editor.post(base, { ...input, publications: [{ publicationId: first }, { publicationId: first }] }))
        .status,
    ).toBe(409);
    const made = await editor.post(base, {
      ...input,
      publications: [{ publicationId: first }, { publicationId: second }],
    });
    expect(made.status).toBe(201);
    const record = base + '/' + idOf(made);
    const tenant = app.withTenant(uuid7());
    const tenantEditor = await tenant.actingAs(tenant.newUser(), ['editor']);
    expect((await tenantEditor.get(base)).status).toBe(403);
    expect((await tenantEditor.get(record)).status).toBe(403);
    expect((await tenantEditor.post(base, input)).status).toBe(403);
    expect((await tenantEditor.patch(record, { publications: [] }, 1)).status).toBe(403);
    expect((await tenantEditor.delete(record, 1)).status).toBe(403);
    expect((await editor.get(record)).body).toMatchObject({
      data: {
        publications: expect.arrayContaining([
          expect.objectContaining({ publicationId: first }),
          expect.objectContaining({ publicationId: second }),
        ]),
      },
    });
    expect((await editor.patch(record, { publications: [] }, 1)).status).toBe(200);
    expect((await editor.get(record)).body).toMatchObject({ data: { publications: [] } });
    expect((await editor.delete(record, 2)).status).toBe(204);
  } finally {
    await app.close();
  }
});
