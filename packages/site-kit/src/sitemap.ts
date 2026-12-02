/**
 * BieberKit
 *
 * @file        packages/site-kit/src/sitemap.ts
 * @description sitemap.xml, its index and robots.txt (SEO-05).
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

export interface SitemapEntry {
  readonly loc: string;
  /** `YYYY-MM-DD`, or a time of ISO 8601. */
  readonly lastmod?: string;
}

/** What the sitemap protocol takes in one file. */
const MOST = 50_000;

const ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};
const escape = (text: string): string => text.replaceAll(/[&<>"']/g, (found) => ENTITIES[found] ?? found);

function file(root: 'urlset' | 'sitemapindex', item: 'url' | 'sitemap', entries: readonly SitemapEntry[]): string {
  if (entries.length > MOST) throw new RangeError(`A sitemap file holds ${String(MOST)} addresses at most.`);
  const items = entries
    .map((entry) => {
      const lastmod = entry.lastmod === undefined ? '' : `<lastmod>${escape(entry.lastmod)}</lastmod>`;
      return `<${item}><loc>${escape(entry.loc)}</loc>${lastmod}</${item}>`;
    })
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items}</${root}>`;
}

export const sitemap = (entries: readonly SitemapEntry[]): string => file('urlset', 'url', entries);

/** The index of one file for each entity type. */
export const sitemapIndex = (files: readonly SitemapEntry[]): string => file('sitemapindex', 'sitemap', files);

/** Only production is indexed. */
export function robotsTxt(input: { readonly production: boolean; readonly sitemap?: string }): string {
  if (!input.production) return 'User-agent: *\nDisallow: /\n';
  const sitemapDirective = input.sitemap === undefined ? '' : `Sitemap: ${input.sitemap}\n`;
  return 'User-agent: *\nAllow: /\n' + sitemapDirective;
}
