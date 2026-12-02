/**
 * BieberKit
 *
 * @file        plugins/pages/src/services/composition.ts
 * @description Reads only published translations for site composition and sitemaps.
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

import { runInUnitOfWork } from '@bieberkit/data/orm';
import { defineFragment, SITE_SITEMAP_TAG } from '@bieberkit/http';
import type { Fragment, FragmentValue } from '@bieberkit/http';
import { localeOf, PAGES_TAG, property, publicationOf, publishedPath, textOf, translationsOf } from './publication.ts';

const tags = () => [PAGES_TAG];

function jsonValue(value: unknown): FragmentValue {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    return value;
  if (Array.isArray(value)) return value.map(jsonValue);
  if (typeof value !== 'object') return null;
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, jsonValue(child)]));
}

const publicationId = (row: unknown): string | undefined => {
  const ref = property(row, 'publication');
  return textOf(ref) ?? textOf(property(ref, 'id'));
};

const isoDate = (value: unknown): string | undefined => (value instanceof Date ? value.toISOString() : undefined);

function sitemapFragment(kind: 'page' | 'article'): Fragment {
  return defineFragment({
    name: kind === 'page' ? 'pages.sitemap' : 'articles.sitemap',
    on: 'sitemap',
    tags: () => [SITE_SITEMAP_TAG, PAGES_TAG],
    load: async (_input, services) =>
      runInUnitOfWork(services.database, async (em) => {
        const rows = await em.find(
          translationsOf(em),
          {
            publication: { kind },
            publishedSlug: { $ne: null },
          },
          { orderBy: { locale: 'asc', publishedSlug: 'asc' }, limit: 50_000 },
        );
        return rows.flatMap((row) => {
          const locale = textOf(property(row, 'locale'));
          const slug = textOf(property(row, 'publishedSlug'));
          const lastmod = isoDate(property(row, 'publishedAt'));
          return locale === undefined || slug === undefined
            ? []
            : [{ path: publishedPath(locale, slug), ...(lastmod === undefined ? {} : { lastmod }) }];
        });
      }),
  });
}

export const fragments: readonly Fragment[] = [
  defineFragment({
    name: 'pages.content',
    on: 'page',
    primary: true,
    tags,
    load: async ({ slug, locale }, services) => {
      const language = locale === undefined ? 'en' : localeOf(locale);
      if (slug === undefined || language === undefined) return undefined;
      return runInUnitOfWork(services.database, async (em) => {
        const rows = translationsOf(em);
        const row: unknown = await em.findOne(rows, { locale: language, publishedSlug: slug });
        const id = publicationId(row);
        const title = textOf(property(row, 'publishedTitle'));
        if (id === undefined || title === undefined) return undefined;
        const translations = await em.find(rows, { publication: id, publishedSlug: { $ne: null } });
        const paths = Object.fromEntries(
          translations.flatMap((entry) => {
            const tag = textOf(property(entry, 'locale'));
            const url = textOf(property(entry, 'publishedSlug'));
            return tag === undefined || url === undefined ? [] : [[tag, url === 'home' ? '' : url]];
          }),
        );
        const excerpt = textOf(property(row, 'publishedExcerpt'));
        const record: unknown = await em.findOne(publicationOf(em), { id });
        const datePublished = isoDate(property(row, 'firstPublishedAt'));
        const dateModified = isoDate(property(row, 'publishedAt'));
        const seo =
          property(record, 'kind') === 'article'
            ? {
                type: 'article',
                structured: {
                  article: {
                    ...(datePublished === undefined ? {} : { datePublished }),
                    ...(dateModified === undefined ? {} : { dateModified }),
                  },
                },
              }
            : undefined;
        return {
          title,
          paths,
          document: jsonValue(property(row, 'publishedDocument')),
          ...(excerpt === undefined ? {} : { excerpt }),
          ...(seo === undefined ? {} : { seo, article: true }),
        };
      });
    },
  }),
  sitemapFragment('page'),
  sitemapFragment('article'),
];
