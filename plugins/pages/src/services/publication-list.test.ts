/**
 * BieberKit
 *
 * @file        plugins/pages/src/services/publication-list.test.ts
 * @description Tests the editorial listing API for localized publication data.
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

import { DEFAULT_TENANT } from '@bieberkit/data/orm';
import redirects from '@bieberkit/plugin-redirects';
import { createTestApp } from '@bieberkit/testing';
import type { Client } from '@bieberkit/testing';
import { afterEach, beforeEach, expect, it } from 'vitest';
import pages from '../index.ts';

const root = '/api/v1/pages/publications';
const document = { version: 1, blocks: [{ type: 'paragraph', content: [{ text: 'Original content' }] }] };

let app: Awaited<ReturnType<typeof createTestApp>>;
let editor: Client;

const find = (locale: string) => editor.get(root + '?locale=' + locale);

beforeEach(async () => {
  app = await createTestApp({
    modules: [redirects.module, pages.module],
    tenant: DEFAULT_TENANT,
    roles: { editor: ['pages.read', 'pages.manage', 'pages.publish'], manager: ['pages.manage'] },
  });
  editor = await app.actingAs(app.newUser(), ['editor']);
});

afterEach(async () => {
  await app?.close();
});

async function create(kind: 'page' | 'article'): Promise<string> {
  const response = await editor.post(root, { kind });
  expect(response.status).toBe(201);
  const data = response.body['data'];
  if (typeof data === 'object' && data !== null && 'id' in data && typeof data.id === 'string') return data.id;
  throw new Error('Expected publication ID.');
}

async function save(id: string, locale: string, title: string, slug?: string): Promise<void> {
  const response = await editor.put(root + '/' + id + '/drafts/' + locale, { title, document, slug });
  expect(response.status).toBe(200);
}

async function publish(id: string, locale: string): Promise<void> {
  expect((await editor.post(root + '/' + id + '/publish/' + locale)).status).toBe(200);
}

it('CMS-UX-02 summarizes only the requested translation and compares draft with published values', async () => {
  const id = await create('page');
  await save(id, 'vi', 'Cẩm nang', 'cam-nang');
  await save(id, 'en', 'Handbook');
  expect((await find('zh')).body).toMatchObject({
    data: [{ id, locale: 'zh', status: 'missing' }],
  });
  expect((await find('vi')).body).toMatchObject({
    data: [{ id, locale: 'vi', title: 'Cẩm nang', slug: 'cam-nang', status: 'draft', updatedAt: expect.any(String) }],
  });
  await publish(id, 'vi');
  await save(id, 'vi', 'Cẩm nang', 'cam-nang');
  expect((await find('vi')).body).toMatchObject({
    data: [{ id, status: 'published', publishedSlug: 'cam-nang' }],
  });
  await save(id, 'vi', 'Bản mới', 'ban-moi');
  expect((await find('vi')).body).toMatchObject({
    data: [{ id, title: 'Bản mới', slug: 'ban-moi', status: 'changed', publishedSlug: 'cam-nang' }],
  });
  expect((await find('en')).body).toMatchObject({
    data: [{ id, title: 'Handbook', status: 'draft' }],
  });
});

it('CMS-UX-02 searches the full localized set and counts before pagination', async () => {
  const oldest = await create('article');
  await save(oldest, 'vi', 'Library Oldest');
  await save(oldest, 'en', 'Oldest in English');
  for (let index = 0; index < 51; index += 1) {
    const id = await create('article');
    await save(id, 'vi', 'Library Volume ' + String(index));
  }
  const filler = await create('article');
  await save(filler, 'vi', 'Unrelated volume');
  const query = root + '?locale=vi&q=LIBRARY&kind=article';
  const first = await editor.get(query);
  expect(first.status).toBe(200);
  expect(first.body).toMatchObject({ total: 52 });
  expect(first.body['data']).toHaveLength(50);
  const second = await editor.get(query + '&page=2');
  expect(second.body).toMatchObject({
    total: 52,
    data: expect.arrayContaining([expect.objectContaining({ id: oldest, title: 'Library Oldest' })]),
  });
  expect(second.body['data']).toHaveLength(2);
  expect((await editor.get(root + '?locale=vi&q=Oldest+in+English')).body).toEqual({ data: [], total: 0 });
});

it('CMS-UX-02 selects only translations with a published snapshot when requested', async () => {
  const published = await create('article');
  await save(published, 'vi', 'Garden Journal');
  await publish(published, 'vi');
  await save(published, 'vi', 'Garden Journal Revised');
  const elsewhere = await create('article');
  await save(elsewhere, 'en', 'Garden Calendar');
  await publish(elsewhere, 'en');
  await save(elsewhere, 'vi', 'Garden Calendar');
  const page = await create('page');
  await save(page, 'vi', 'Garden Page');
  await publish(page, 'vi');
  const query = root + '?locale=vi&q=garden&kind=article';
  const result = await editor.get(query + '&published=true');
  expect(result.body['total']).toBe(1);
  expect(result.body).toMatchObject({
    data: [{ id: published, publishedSlug: 'garden-journal', status: 'changed' }],
  });
  expect((await editor.get(query + '&published=false')).body).toMatchObject({
    total: 1,
    data: [{ id: elsewhere, status: 'draft' }],
  });
  const allLocales = root + '?kind=article&q=Garden';
  expect((await editor.get(allLocales)).body).toMatchObject({
    total: 2,
    data: [{ id: elsewhere }, { id: published }],
  });
  expect((await editor.get(allLocales + '&published=false')).body).toEqual({ data: [], total: 0 });
});

it('CMS-UX-02 folds Unicode titles and slugs canonically and treats punctuation as literal text', async () => {
  const id = await create('page');
  await save(id, 'vi', 'Điều khoản 100%_', 'блог');
  for (const q of ['Điều khoản', 'ĐIỀU KHOẢN'.normalize('NFD'), 'БЛОГ', '100%_']) {
    expect((await editor.get(root + '?' + new URLSearchParams({ locale: 'vi', q }))).body).toMatchObject({
      total: 1,
      data: [{ id }],
    });
  }
  for (const q of ['dieu khoan', '100__']) {
    expect((await editor.get(root + '?' + new URLSearchParams({ locale: 'vi', q }))).body).toEqual({
      total: 0,
      data: [],
    });
  }
});

it.each(['locale=not_a_tag', 'kind=video', 'published=perhaps', 'page=0'])(
  'CMS-UX-02 rejects malformed publication queries (%s)',
  async (query) => {
    expect((await editor.get(root + '?' + query)).status).toBe(400);
  },
);

it('CMS-UX-02 keeps filtered publication lists behind the read permission', async () => {
  const manager = await app.actingAs(app.newUser(), ['manager']);
  expect((await manager.get(root + '?locale=vi&published=true')).status).toBe(403);
});

it('CMS-UX-02 reports published after allocating a unique address for a maximum-length draft slug', async () => {
  const requested = 'a'.repeat(80);
  const first = await create('page');
  await save(first, 'vi', 'First full address', requested);
  await publish(first, 'vi');
  const second = await create('page');
  await save(second, 'vi', 'Second full address', requested);
  await publish(second, 'vi');

  const response = await editor.get(root + '/' + second + '?locale=vi');
  expect(response.status).toBe(200);
  const summary = response.body['data'];
  if (typeof summary !== 'object' || summary === null || !('slug' in summary) || typeof summary.slug !== 'string') {
    throw new Error('Expected the draft address in the publication summary.');
  }
  expect(summary.slug).not.toBe(requested);
  expect(summary.slug.length).toBeLessThanOrEqual(80);
  expect(summary).toMatchObject({ publishedSlug: summary.slug, status: 'published' });
});
