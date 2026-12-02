/**
 * BieberKit
 *
 * @file        packages/http/src/composition.test.ts
 * @description Tests of the site composition endpoints: fragments, tags, the cache and its tenant, and what is not found (API-10, COMP-01 to COMP-03).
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

import { describe, expect, it } from 'vitest';
import { compositionRoutes, defineFragment } from './composition.ts';
import type { Fragment, FragmentCache, FragmentValue } from './composition.ts';
import { TENANT, testServer } from './testing.ts';

interface Kept {
  readonly key: string;
  readonly tags: readonly string[];
  readonly ttlMs: number;
}

function memory(): FragmentCache & { readonly kept: Kept[] } {
  const values = new Map<string, FragmentValue>();
  const kept: Kept[] = [];
  return {
    kept,
    async remember(key, tags, ttlMs, load) {
      const found = values.get(key);
      if (found !== undefined) return found;
      const made = await load();
      values.set(key, made);
      kept.push({ key, tags, ttlMs });
      return made;
    },
  };
}

let loads: string[] = [];
const content = defineFragment({
  name: 'pages.content',
  on: 'page',
  primary: true,
  tags: ({ slug }) => [`page:${slug ?? ''}`],
  load: async ({ slug, locale }) => {
    loads.push(`content:${slug ?? ''}`);
    return slug === 'missing' ? undefined : { title: slug ?? null, locale: locale ?? null };
  },
});
const seo = defineFragment({
  name: 'seo.fields',
  on: 'page',
  tags: ({ slug }) => [`seo:${slug ?? ''}`],
  ttlSeconds: 60,
  load: async () => ({ robots: 'index' }),
});
const menu = defineFragment({
  name: 'menus.main',
  on: 'layout',
  tags: () => ['menu'],
  load: async () => [{ label: 'Home' }],
});

function site(fragments: readonly Fragment[] = [content, seo, menu], tenant?: string) {
  loads = [];
  const cache = memory();
  const { server } = testServer(tenant === undefined ? {} : { tenantResolver: { resolve: async () => tenant } });
  for (const route of compositionRoutes({ fragments, cache })) server.route(route);
  const get = async (url: string) => {
    const response = await server.inject({ method: 'GET', url });
    return { status: response.statusCode, headers: response.headers, body: JSON.parse(response.body) };
  };
  return { get, cache };
}

describe('API-10 a page and the layout in one call', () => {
  it('API-10 COMP-02 answers the fragments of a page, each under its name, with the union of their tags', async () => {
    const { get } = site();
    const answer = await get('/api/v1/site/pages/about?locale=vi');
    expect(answer.status).toBe(200);
    expect(answer.body).toEqual({
      data: { 'pages.content': { title: 'about', locale: 'vi' }, 'seo.fields': { robots: 'index' } },
    });
    expect(answer.headers['cache-tag']).toBe('page:about,seo:about');
    expect(answer.headers['cache-control']).toBe('public, s-maxage=60, stale-while-revalidate=300');
  });

  it('API-10 answers the layout from the fragments of the layout alone', async () => {
    const { get } = site();
    const answer = await get('/api/v1/site/layout');
    expect(answer.body).toEqual({ data: { 'menus.main': [{ label: 'Home' }] } });
    expect(answer.headers['cache-tag']).toBe('menu');
  });

  it('SEO-05 lists sitemap types and serves only the listing requested', async () => {
    const pages = defineFragment({
      name: 'pages.sitemap',
      on: 'sitemap',
      tags: () => [],
      load: async () => [{ path: '/vi/gioi-thieu', lastmod: '2026-11-30' }, { path: '/en/about' }],
    });
    const posts = defineFragment({
      name: 'posts.sitemap',
      on: 'sitemap',
      tags: () => [],
      load: async () => {
        loads.push('posts');
        return [{ path: '/en/news' }];
      },
    });
    const { get } = site([menu, posts, pages]);
    expect((await get('/api/v1/site/sitemap')).body).toEqual({ data: { types: ['pages', 'posts'] } });
    const listing = await get('/api/v1/site/sitemap/pages');
    expect(listing.status).toBe(200);
    expect(listing.body).toEqual({ data: [{ path: '/vi/gioi-thieu', lastmod: '2026-11-30' }, { path: '/en/about' }] });
    expect(listing.headers['cache-tag']).toBe('site:sitemap');
    expect(loads).toEqual([]);
    expect((await get('/api/v1/site/sitemap/unknown')).status).toBe(404);
    expect((await get('/api/v1/site/layout')).body).toEqual({ data: { 'menus.main': [{ label: 'Home' }] } });
  });

  it.each([
    { path: '//other.example/about' },
    { path: '/en/about', lastmod: 'yesterday' },
    { path: '/en/about?preview=draft' },
  ])('SEO-05 rejects a malformed sitemap entry %j', async (entry) => {
    const { get } = site([
      defineFragment({
        name: 'pages.sitemap',
        on: 'sitemap',
        tags: () => [],
        load: async () => [
          {
            path: entry.path,
            ...(entry.lastmod === undefined ? {} : { lastmod: entry.lastmod }),
          },
        ],
      }),
    ]);
    const answer = await get('/api/v1/site/sitemap/pages');
    expect(answer.status).toBe(500);
    expect(answer.headers['cache-control']).toBeUndefined();
  });

  it('COMP-02 runs only the fragments that are asked for, and refuses an unknown one', async () => {
    const { get } = site();
    const answer = await get('/api/v1/site/pages/about?fragments=seo.fields');
    expect(answer.body).toEqual({ data: { 'seo.fields': { robots: 'index' } } });
    expect(loads).toEqual([]);
    const unknown = await get('/api/v1/site/pages/about?fragments=menus.main');
    expect([unknown.status, unknown.body.code]).toEqual([400, 'SITE_FRAGMENT_UNKNOWN']);
  });

  it('API-10 a page that no primary fragment finds is not found, and nothing says to cache that', async () => {
    const { get } = site();
    const answer = await get('/api/v1/site/pages/missing');
    expect([answer.status, answer.body.code]).toEqual([404, 'SITE_PAGE_NOT_FOUND']);
    expect(String(answer.headers['cache-control'] ?? '')).not.toContain('s-maxage');
  });

  it('API-10 refuses a slug or a locale that could not be one', async () => {
    const { get } = site();
    expect((await get('/api/v1/site/pages/a%20b')).status).toBe(400);
    expect((await get('/api/v1/site/layout?locale=<x>')).status).toBe(400);
  });

  it('SEO-02 accepts configured three-letter and script subtags on page and layout requests', async () => {
    const { get } = site();
    for (const locale of ['fil', 'zh-Hant-TW']) {
      expect((await get('/api/v1/site/pages/about?locale=' + locale)).status).toBe(200);
      expect((await get('/api/v1/site/layout?locale=' + locale)).status).toBe(200);
    }
  });

  it('SEO-03 forwards a percent-encoded Unicode slug to the primary fragment', async () => {
    const { get, cache } = site([{ ...content, tags: () => ['page:example'] }]);
    const slug = '关于我们';
    const answer = await get(`/api/v1/site/pages/${encodeURIComponent(slug)}?locale=zh`);
    expect(answer.status).toBe(200);
    expect(answer.body).toEqual({ data: { 'pages.content': { title: slug, locale: 'zh' } } });
    expect(cache.kept[0]?.key).toMatch(/^site:-:zh:pages\.content:hash:[A-Za-z0-9_-]{43}$/);
  });

  it.each(['%2E', '%2E%2E', 'a%2Fb', 'a%5Cb', '%252F', 'a'.repeat(121)])(
    'SEO-03 keeps invalid path %s out of the fragment loader',
    async (slug) => {
      const { get } = site();
      const answer = await get(`/api/v1/site/pages/${slug}`);
      expect(answer.status).toBeGreaterThanOrEqual(400);
      expect(answer.status).toBeLessThan(500);
      expect(loads).toEqual([]);
    },
  );
});

describe('COMP-03 the cache of the fragments', () => {
  it('COMP-02 keeps each fragment under its own tags and time, and loads it once', async () => {
    const { get, cache } = site();
    await get('/api/v1/site/pages/about');
    await get('/api/v1/site/pages/about');
    expect(loads).toEqual(['content:about']);
    expect(cache.kept).toEqual([
      { key: 'site:-:-:pages.content:about', tags: ['page:about'], ttlMs: 300_000 },
      { key: 'site:-:-:seo.fields:about', tags: ['seo:about'], ttlMs: 60_000 },
    ]);
  });

  it('DATA-19 keeps the values of one tenant and locale apart from those of another', async () => {
    const { get, cache } = site([menu], TENANT);
    await get('/api/v1/site/layout?locale=vi');
    expect(cache.kept.map((entry) => entry.key)).toEqual([`site:${TENANT}:vi:menus.main:-`]);
  });
});

describe('COMP-01 declaring fragments', () => {
  it('COMP-01 refuses a name that is not <module>.<what>, and two of one name', () => {
    expect(() => defineFragment({ ...menu, name: 'Menu' })).toThrow(/menu/i);
    expect(() => compositionRoutes({ fragments: [menu, menu], cache: memory() })).toThrow(/menus\.main/);
  });

  it('API-10 has no route when no module contributes a fragment', () => {
    expect(compositionRoutes({ fragments: [], cache: memory() })).toEqual([]);
  });
});
