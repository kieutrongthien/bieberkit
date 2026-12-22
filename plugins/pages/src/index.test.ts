/**
 * BieberKit
 *
 * @file        plugins/pages/src/index.test.ts
 * @description Tests localized publishing, permalink generation and former paths.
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

import { contentFieldOptions } from '@bieberkit/content';
import { defineBlock } from '@bieberkit/content/plugin';
import { definePlugin } from '@bieberkit/core';
import { DEFAULT_TENANT, OutboxEntry, runInUnitOfWork } from '@bieberkit/data/orm';
import { createTestApp } from '@bieberkit/testing';
import type { Client } from '@bieberkit/testing';
import { expect, it } from 'vitest';
import redirects from '@bieberkit/plugin-redirects';
import { previewToken } from '@bieberkit/site-kit';
import pages, { seedPublication } from './index.ts';
import { issuePreview, readPreview } from './services/preview.ts';

const publications = '/api/v1/pages/publications';
const page = (slug: string, locale: string) => '/api/v1/site/pages/' + encodeURIComponent(slug) + '?locale=' + locale;
const sections = (kind: string, locale = 'vi') =>
  '/api/v1/pages/sections/duong-pho?' + new URLSearchParams({ locale, kind });
const body = (text: string) => ({ version: 1, blocks: [{ type: 'paragraph', content: [{ text }] }] });
const customDocument = (data: unknown) => ({ version: 1, blocks: [{ type: 'review.note', data }] });

async function create(editor: Client, kind = 'page'): Promise<string> {
  const response = await editor.post(publications, { kind });
  expect(response.status).toBe(201);
  const data = response.body['data'];
  if (typeof data !== 'object' || data === null || !('id' in data) || typeof data.id !== 'string') {
    throw new Error('The publications endpoint must return a page ID.');
  }
  return publications + '/' + data.id;
}

it('CNT-01 validates and preserves a plugin block through draft, publish and composition', async () => {
  const review = definePlugin({
    name: '@example/plugin-review',
    version: '0.1.0',
    core: '*',
    dialects: ['sqlite'],
    blocks: [defineBlock({ type: 'review.note', schema: contentFieldOptions().zod, render: () => 'Plugin note' })],
  });
  const app = await createTestApp({
    modules: [review.module, redirects.module, pages.module],
    tenant: DEFAULT_TENANT,
    roles: { editor: ['pages.read', 'pages.manage', 'pages.publish'] },
  });
  try {
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const id = await create(editor);
    const draft = id + '/drafts/en';
    const title = 'Review page';
    expect((await editor.put(draft, { title, document: customDocument('invalid') })).status).toBe(400);
    const document = customDocument(body('Portable definition'));
    expect((await editor.put(draft, { title, document })).status).toBe(200);
    expect((await editor.get(draft)).body).toMatchObject({ data: { document } });
    expect((await editor.post(id + '/publish/en')).status).toBe(200);
    expect((await app.anonymous().get(page('review-page', 'en'))).body).toMatchObject({
      data: { 'pages.content': { document } },
    });
  } finally {
    await app.close();
  }
});

it('§12 reseeding a starter page retains the editor’s draft and published snapshot', async () => {
  const app = await createTestApp({
    modules: [redirects.module, pages.module],
    tenant: DEFAULT_TENANT,
    roles: { editor: ['pages.read', 'pages.manage', 'pages.publish'] },
  });
  try {
    const seed = {
      kind: 'page',
      locale: 'en',
      slug: 'home',
      title: 'Starter title',
      document: app.services.content.parse(body('Starter content')),
    } as const;
    await seedPublication(app.services, seed);
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const listed = (await editor.get(publications)).body;
    const data = listed['data'];
    const receipt: unknown = Array.isArray(data) ? data[0] : undefined;
    if (typeof receipt !== 'object' || receipt === null || !('id' in receipt) || typeof receipt.id !== 'string') {
      throw new Error('Expected the seeded publication to have an ID.');
    }
    const draft = publications + '/' + receipt.id + '/drafts/en';
    expect(
      (await editor.put(draft, { title: 'Edited title', slug: 'home', document: body('Edited content') })).status,
    ).toBe(200);
    await seedPublication(app.services, seed);
    expect((await editor.get(publications)).body).toMatchObject({ total: 1 });
    expect((await editor.get(draft)).body).toMatchObject({ data: { title: 'Edited title' } });
    expect((await app.anonymous().get(page('home', 'en'))).body).toMatchObject({
      data: { 'pages.content': { title: 'Starter title' } },
    });
  } finally {
    await app.close();
  }
});

it('SEO-03 publishes localized slugs and snapshots and creates a 301 for a moved publication', async () => {
  const app = await createTestApp({
    modules: [redirects.module, pages.module],
    tenant: DEFAULT_TENANT,
    roles: { editor: ['pages.read', 'pages.manage', 'pages.publish'] },
  });
  try {
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const publicSite = app.anonymous();
    const id = await create(editor, 'article');
    const save = (locale: string, title: string, text: string) =>
      editor.put(id + '/drafts/' + locale, { title, document: body(text) });
    const publish = (locale: string) => editor.post(id + '/publish/' + locale);
    const refresh = () => app.services.cache.tags(['pages:content']).flush();
    expect((await save('vi', 'Đường phố', 'Nội dung công khai')).status).toBe(200);
    expect((await save('en', 'City streets', 'City streets in English')).status).toBe(200);
    expect((await editor.get(publications)).body).toMatchObject({
      data: [{ kind: 'article', title: 'City streets' }],
      total: 1,
    });
    expect((await publicSite.get(page('duong-pho', 'vi'))).status).toBe(404);
    expect((await publish('vi')).status).toBe(200);
    await refresh();
    expect((await publicSite.get(page('duong-pho', 'vi'))).body).toMatchObject({
      data: {
        'pages.content': {
          title: 'Đường phố',
          document: body('Nội dung công khai'),
          paths: { vi: 'duong-pho' },
          seo: { type: 'article' },
        },
      },
    });
    expect((await publicSite.get(page('city-streets', 'en'))).status).toBe(404);

    expect((await publish('en')).status).toBe(200);
    await refresh();
    const translated = await publicSite.get(page('duong-pho', 'vi'));
    expect(translated.body).toMatchObject({
      data: { 'pages.content': { paths: { vi: 'duong-pho', en: 'city-streets' } } },
    });

    const other = await create(editor);
    expect(
      (await editor.put(other + '/drafts/vi', { title: 'Đường phố', document: body('Second publication') })).status,
    ).toBe(200);
    expect((await editor.post(other + '/publish/vi')).body).toMatchObject({ data: { slug: 'duong-pho-2' } });
    expect((await save('vi', 'Đường phố mới', 'Bản nháp sửa lại')).status).toBe(200);
    await refresh();
    expect((await publicSite.get(page('duong-pho', 'vi'))).body).toMatchObject({
      data: { 'pages.content': { title: 'Đường phố', document: body('Nội dung công khai') } },
    });
    expect((await publish('vi')).body).toMatchObject({ data: { slug: 'duong-pho-moi' } });
    await refresh();
    expect((await publicSite.get(page('duong-pho', 'vi'))).status).toBe(404);
    expect((await publicSite.get(page('duong-pho-moi', 'vi'))).status).toBe(200);

    const alias = await publicSite.get('/api/v1/redirects/lookup?path=%2Fvi%2Fduong-pho');
    expect(alias.body).toEqual({ data: { status: 301, target: '/vi/duong-pho-moi' } });
    const xmlListing = await publicSite.get('/api/v1/site/sitemap/articles');
    expect(xmlListing.body).toEqual({
      data: [
        { path: '/en/city-streets', lastmod: expect.any(String) },
        { path: '/vi/duong-pho-moi', lastmod: expect.any(String) },
      ],
    });
    const events = await runInUnitOfWork(app.db, (em) => em.find(OutboxEntry, { event: 'site.purge' }));
    expect(events.map(({ payload }) => JSON.parse(payload))).toEqual(
      expect.arrayContaining([{ tags: ['pages:content', 'site:sitemap'] }, { tags: ['site:policy'] }]),
    );
  } finally {
    await app.close();
  }
});

it('SITE-05 only a signed, unexpired publication token opens the requested draft', async () => {
  const app = await createTestApp({
    modules: [redirects.module, pages.module],
    tenant: DEFAULT_TENANT,
    roles: { editor: ['pages.read', 'pages.manage', 'pages.publish'] },
  });
  try {
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const publication = await create(editor);
    const id = publication.split('/').at(-1) ?? '';
    expect(
      (await editor.put(publication + '/drafts/vi', { title: 'Chưa xuất bản', document: body('Bản nháp') })).status,
    ).toBe(200);
    const secret = 'a-local-preview-secret-used-only-by-tests';
    const url = new URL(
      await issuePreview(
        app.db,
        { SITE_URL: 'https://site.example', SITE_REVALIDATE_SECRET: secret },
        app.services.locales,
        id,
        'vi',
        app.services.content,
      ),
    );
    expect(url.pathname).toBe('/preview');
    const token = url.searchParams.get('token') ?? '';
    expect(await readPreview(app.db, secret, token, app.services.content)).toMatchObject({
      title: 'Chưa xuất bản',
      locale: 'vi',
      document: body('Bản nháp'),
    });
    await expect(readPreview(app.db, secret, token + 'x', app.services.content)).rejects.toMatchObject({ status: 404 });
    const expired = await previewToken({
      secret,
      subject: { entity: 'pages.Publication', id, locale: 'vi' },
      now: () => Date.now() - 901_000,
    });
    await expect(readPreview(app.db, secret, expired, app.services.content)).rejects.toMatchObject({ status: 404 });
    const visitor = await app.anonymous().post(publication + '/preview/vi');
    expect(visitor.status).toBe(401);
  } finally {
    await app.close();
  }
});

it('SITE-11 reads related publications and public comments for a published article locale', async () => {
  const app = await createTestApp({
    modules: [redirects.module, pages.module],
    tenant: DEFAULT_TENANT,
    roles: { editor: ['pages.read', 'pages.manage', 'pages.publish'] },
  });
  try {
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const guest = app.anonymous();
    const article = await create(editor, 'article');
    const related = await create(editor, 'article');
    const save = (id: string, locale: string, title: string) =>
      editor.put(id + '/drafts/' + locale, { title, document: body(title) });

    expect((await save(article, 'vi', 'Đường phố')).status).toBe(200);
    expect((await save(related, 'vi', 'Bài liên quan')).status).toBe(200);
    expect((await save(related, 'en', 'An English translation')).status).toBe(200);
    expect((await guest.get(sections('related'))).status).toBe(404);
    expect((await editor.post(article + '/publish/vi')).status).toBe(200);
    expect((await guest.get(sections('related'))).body).toEqual({ data: [] });
    expect((await editor.post(related + '/publish/vi')).status).toBe(200);
    expect((await guest.get(sections('related'))).body).toEqual({
      data: [{ title: 'Bài liên quan', path: '/vi/bai-lien-quan' }],
    });
    expect((await guest.get(sections('related', 'en'))).status).toBe(404);

    const uri = article + '/comments/vi';
    const comment = { body: '<script>Public text</script>', name: 'Nguyễn' };
    expect((await guest.post(uri, comment)).status).toBe(401);
    const added = await editor.post(uri, comment);
    expect(added.status).toBe(201);
    const data = added.body['data'];
    if (typeof data !== 'object' || data === null || !('id' in data) || typeof data.id !== 'string') {
      throw new Error('Expected the public comment identifier.');
    }
    expect((await guest.get(sections('comments'))).body).toEqual({
      data: [{ ...comment, createdAt: expect.any(String) }],
    });
    expect((await guest.get(sections('comments', 'en'))).status).toBe(404);
    expect((await editor.delete(uri + '/' + data.id, 1)).status).toBe(204);
    expect((await guest.get(sections('comments'))).body).toEqual({ data: [] });
  } finally {
    await app.close();
  }
});

it('CMS-UX-03 refuses a language that the site does not serve, and tells the admin which ones it serves', async () => {
  const app = await createTestApp({
    modules: [redirects.module, pages.module],
    tenant: DEFAULT_TENANT,
    locales: { default: 'en', supported: ['en'] },
    roles: { editor: ['pages.read', 'pages.manage', 'pages.publish'] },
  });
  try {
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const publication = await create(editor);
    const id = publication.split('/').at(-1) ?? '';
    expect((await editor.get('/api/v1/pages/locales')).body).toEqual({
      data: { default: 'en', supported: ['en'] },
    });
    expect((await app.anonymous().get('/api/v1/pages/locales')).status).toBe(401);
    expect((await editor.put(publication + '/drafts/en', { title: 'Home', document: body('Hello') })).status).toBe(200);
    const refused = await editor.put(publication + '/drafts/vi', { title: 'Trang chủ', document: body('Xin chào') });
    expect(refused.status).toBe(400);
    expect(refused.body).toMatchObject({ code: 'PUBLICATION_LOCALE_UNSUPPORTED' });
    expect((await editor.get(publication + '/drafts/vi')).status).toBe(404);
    const config = {
      SITE_URL: 'https://site.example',
      SITE_REVALIDATE_SECRET: 'a-local-preview-secret-used-only-by-tests',
    };
    await expect(
      issuePreview(app.db, config, app.services.locales, id, 'vi', app.services.content),
    ).rejects.toMatchObject({ code: 'PUBLICATION_LOCALE_UNSUPPORTED' });
    expect((await editor.post(publication + '/publish/vi')).status).toBe(400);
    expect((await editor.post(publication + '/publish/en')).status).toBe(200);
    await expect(issuePreview(app.db, config, app.services.locales, id, 'en', app.services.content)).resolves.toContain(
      'https://site.example/preview?token=',
    );
  } finally {
    await app.close();
  }
});

it('CMS-UX-03 compares a language with the supported ones as language tags, not as text', async () => {
  const app = await createTestApp({
    modules: [redirects.module, pages.module],
    tenant: DEFAULT_TENANT,
    locales: { default: 'en', supported: ['en', 'pt-BR'] },
    roles: { editor: ['pages.read', 'pages.manage'] },
  });
  try {
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const publication = await create(editor);
    expect((await editor.put(publication + '/drafts/pt-br', { title: 'Início', document: body('Olá') })).status).toBe(
      200,
    );
    expect((await editor.get(publication + '/drafts/pt-BR')).body).toMatchObject({ data: { title: 'Início' } });
  } finally {
    await app.close();
  }
});
