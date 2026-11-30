/**
 * BieberKit
 *
 * @file        packages/site-kit/src/sitemap.test.ts
 * @description Tests of sitemap.xml, robots.txt and what a cache may keep of a page (SEO-05, SITE-18).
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
import { pageCacheHeaders, robotsTxt, sitemap, sitemapIndex } from './index.ts';

describe('SEO-05 sitemaps', () => {
  it('SEO-05 writes an index of the files and each file with lastmod, escaped', () => {
    expect(sitemapIndex([{ loc: 'https://x.example/sitemap/pages.xml', lastmod: '2026-01-02' }])).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>https://x.example/sitemap/pages.xml</loc><lastmod>2026-01-02</lastmod></sitemap></sitemapindex>',
    );
    expect(sitemap([{ loc: 'https://x.example/a?b=1&c=<2>' }])).toContain(
      '<url><loc>https://x.example/a?b=1&amp;c=&lt;2&gt;</loc></url>',
    );
  });

  it('SEO-05 refuses more addresses in one file than the protocol takes', () => {
    const many = Array.from({ length: 50_001 }, (_, index) => ({ loc: `https://x.example/${String(index)}` }));
    expect(() => sitemap(many)).toThrow(/50000/);
  });

  it('SEO-05 lets production be indexed, and no other environment', () => {
    expect(robotsTxt({ production: true, sitemap: 'https://x.example/sitemap.xml' })).toBe(
      'User-agent: *\nAllow: /\nSitemap: https://x.example/sitemap.xml\n',
    );
    expect(robotsTxt({ production: false, sitemap: 'https://x.example/sitemap.xml' })).toBe(
      'User-agent: *\nDisallow: /\n',
    );
  });

  it('SEO-05 leaves out the sitemap directive until the site publishes a sitemap', () => {
    expect(robotsTxt({ production: true })).toBe('User-agent: *\nAllow: /\n');
    expect(robotsTxt({ production: false })).toBe('User-agent: *\nDisallow: /\n');
  });
});

describe('SITE-18 what a shared cache keeps', () => {
  it('SITE-18 keeps a page that read no session and set no cookie', () => {
    expect(pageCacheHeaders({ sessionRead: false, setsCookie: false })).toEqual({
      'cache-control': 'public, s-maxage=60, stale-while-revalidate=300',
    });
  });

  it('SITE-18 keeps nothing of a page of a visitor, or one that sets a cookie, or a preview', () => {
    for (const page of [
      { sessionRead: true, setsCookie: false },
      { sessionRead: false, setsCookie: true },
      { sessionRead: false, setsCookie: false, preview: true },
    ])
      expect(pageCacheHeaders(page)['cache-control']).toBe('private, no-store');
    expect(pageCacheHeaders({ sessionRead: false, setsCookie: false, preview: true })['x-robots-tag']).toBe(
      'noindex, nofollow',
    );
  });
});
