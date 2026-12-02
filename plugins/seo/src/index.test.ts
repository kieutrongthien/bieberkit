/**
 * BieberKit
 *
 * @file        plugins/seo/src/index.test.ts
 * @description Proves localized site composition and editorial permissions.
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

import { DEFAULT_TENANT, OutboxEntry, runInUnitOfWork } from '@bieberkit/data/orm';
import pages, { seedPublication } from '@bieberkit/plugin-pages';
import redirects from '@bieberkit/plugin-redirects';
import { createTestApp, describeDialects } from '@bieberkit/testing';
import { expect, it } from 'vitest';
import seo from './index.ts';

const META = '/api/v1/seo/meta/';
const PUBLICATIONS = '/api/v1/pages/publications';
const page = (slug: string, locale: string) => '/api/v1/site/pages/' + slug + '?locale=' + locale;
const document = { version: 1, blocks: [{ type: 'paragraph', content: [{ text: 'Published text' }] }] } as const;

describeDialects('Published search metadata composition', ({ open }) => {
  it('SEO-01 composes validated SEO overrides only for the published translation', async () => {
    const app = await createTestApp({
      modules: [redirects.module, pages.module, seo.module],
      open,
      tenant: DEFAULT_TENANT,
      roles: {
        editor: ['pages.manage', 'pages.publish', 'seo.read', 'seo.manage'],
        viewer: ['seo.read'],
      },
    });
    try {
      const visitor = app.anonymous();
      const editor = await app.actingAs(app.newUser(), ['editor']);
      const viewer = await app.actingAs(app.newUser(), ['viewer']);
      const metadata = {
        title: 'Search title',
        description: 'Search description',
        canonical: '/en/about',
        image: 'https://example.com/card.png',
        robots: 'noindex',
      };
      const subject = META + 'en/about';
      await seedPublication(app.services, {
        kind: 'article',
        locale: 'vi',
        title: 'Giới thiệu',
        slug: 'about',
        document,
      });

      const created = await editor.post(PUBLICATIONS, { kind: 'article' });
      const data = created.body['data'];
      if (typeof data !== 'object' || data === null || !('id' in data) || typeof data.id !== 'string') {
        throw new Error('The publications endpoint must return a publication ID.');
      }
      const translation = PUBLICATIONS + '/' + data.id;
      expect((await editor.put(translation + '/drafts/en', { title: 'About', document })).status).toBe(200);
      expect((await visitor.get(subject)).status).toBe(401);
      expect((await editor.post('/api/v1/seo/site-seo-metadata', metadata)).status).toBe(404);
      expect((await editor.put(subject, metadata)).status).toBe(404);
      expect((await visitor.get(page('about', 'en'))).status).toBe(404);
      expect((await editor.post(translation + '/publish/en')).status).toBe(200);
      expect((await viewer.put(subject, metadata)).status).toBe(403);
      for (const invalid of [
        { ...metadata, canonical: '//example.com/about' },
        { ...metadata, image: 'javascript:alert(1)' },
        { ...metadata, image: 'https://user:pass@example.com/cover' },
        { ...metadata, robots: 'none' },
      ]) {
        expect((await editor.put(subject, invalid)).status).toBe(400);
      }
      expect((await editor.put(subject, metadata)).status).toBe(200);
      expect((await viewer.get(subject)).body).toEqual({ data: metadata });
      await app.services.cache.tags(['pages:content', 'seo:meta']).flush();
      const published = await visitor.get(page('about', 'en'));
      expect(published.headers['cache-tag']).toContain('seo:meta');
      expect(published.body).toMatchObject({
        data: { 'pages.content': { seo: { type: 'article' } }, 'seo.meta': metadata },
      });
      expect((await visitor.get(page('about', 'vi'))).body['data']).not.toHaveProperty(['seo.meta']);

      expect((await editor.put(translation + '/drafts/en', { title: 'New about', document })).status).toBe(200);
      expect((await editor.post(translation + '/publish/en')).status).toBe(200);
      await app.services.cache.tags(['pages:content']).flush();
      expect((await viewer.get(subject)).status).toBe(404);
      expect((await visitor.get(page('about', 'en'))).status).toBe(404);
      expect((await visitor.get(page('new-about', 'en'))).body).toMatchObject({ data: { 'seo.meta': metadata } });

      const moved = META + 'en/new-about';
      expect((await editor.put(moved, {})).body).toEqual({ data: {} });
      await app.services.cache.tags(['seo:meta']).flush();
      expect((await visitor.get(page('new-about', 'en'))).body['data']).not.toHaveProperty(['seo.meta']);
      const purges = await runInUnitOfWork(app.db, (em) => em.find(OutboxEntry, { event: 'site.purge' }));
      expect(purges.filter(({ payload }) => payload === JSON.stringify({ tags: ['seo:meta'] }))).toHaveLength(2);
    } finally {
      await app.close();
    }
  });
});
