/**
 * BieberKit
 *
 * @file        plugins/categories/src/index.test.ts
 * @description Verifies category management, publication links and site-wide scope.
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
import { expect, it } from 'vitest';
import categories from './index.ts';

const base = '/api/v1/categories/categories';

it('stores editorial categories and attaches them to the shared publication identity', async () => {
  const app = await createTestApp({
    modules: [redirects.module, pages.module, categories.module],
    tenant: DEFAULT_TENANT,
    roles: {
      editor: ['pages.read', 'pages.manage', 'categories.read', 'categories.manage'],
      viewer: ['categories.read'],
      curator: ['categories.read', 'categories.manage'],
    },
  });
  try {
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const created = await editor.post('/api/v1/pages/publications', { kind: 'article' });
    expect(created.status).toBe(201);
    const publication = created.body['data'];
    if (typeof publication !== 'object' || publication === null || !('id' in publication))
      throw new Error('The publication must have an identifier.');
    const publicationId = publication.id;
    const draft = { title: 'A site story', document: { version: 1, blocks: [] } };
    expect((await editor.put('/api/v1/pages/publications/' + String(publicationId) + '/drafts/en', draft)).status).toBe(
      200,
    );

    const viewer = await app.actingAs(app.newUser(), ['viewer']);
    const input = { name: 'News', slug: 'news', publications: [{ publicationId }] };
    expect((await viewer.post(base, input)).status).toBe(403);
    const curator = await app.actingAs(app.newUser(), ['curator']);
    expect((await curator.post(base, input)).body).toMatchObject({ code: 'TAXONOMY_PUBLICATIONS_DENIED' });
    expect((await editor.post(base, { ...input, publications: [{ publicationId: uuid7() }] })).status).toBe(422);
    expect((await editor.get(base)).body).toMatchObject({ data: [] });

    const made = await editor.post(base, input);
    expect(made.status).toBe(201);
    expect(made.body).toMatchObject({
      data: { name: 'News', publications: [{ publicationId, kind: 'article', title: 'A site story' }] },
    });
    expect((await editor.post(base, { name: 'Another', slug: 'news' })).status).toBe(409);
    const row = made.body['data'];
    if (typeof row !== 'object' || row === null || !('id' in row))
      throw new Error('The category must have an identifier.');
    const record = base + '/' + String(row.id);
    expect((await viewer.get(record)).body).toMatchObject({ data: { name: 'News' } });
    expect((await viewer.get(record)).body['data']).not.toHaveProperty('publications');

    const other = app.withTenant(uuid7());
    const tenantEditor = await other.actingAs(other.newUser(), ['editor']);
    expect((await tenantEditor.get(base)).status).toBe(403);
    expect((await tenantEditor.get(record)).status).toBe(403);
    expect((await tenantEditor.post(base, input)).status).toBe(403);
    expect((await tenantEditor.patch(record, { name: 'Cross-tenant edit' }, 1)).status).toBe(403);
    expect((await tenantEditor.delete(record, 1)).status).toBe(403);
    expect((await editor.patch(record, { name: 'World news' }, 1)).status).toBe(200);
    expect((await editor.get(record)).body).toMatchObject({
      data: { name: 'World news', publications: [{ publicationId }] },
    });
    expect((await editor.patch(record, { name: 'Stale name' }, 1)).status).toBe(412);
    expect((await editor.delete(record, 1)).status).toBe(412);
    expect((await editor.delete(record, 2)).status).toBe(204);
    expect((await editor.get(record)).status).toBe(404);
    expect((await editor.post('/api/v1/pages/site-publications', { kind: 'article' })).status).toBe(404);
  } finally {
    await app.close();
  }
});
