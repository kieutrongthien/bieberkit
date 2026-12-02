/**
 * BieberKit
 *
 * @file        plugins/seo/src/services/metadata.ts
 * @description Validates and serves overrides for published translations.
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

import { runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { defineFragment, HttpError, purgeSite } from '@bieberkit/http';
import type { Fragment } from '@bieberkit/http';
import { Metadata } from '../entities/metadata.ts';

const META_TAG = 'seo:meta';
const PAGES_TAG = 'pages:content';
const SITE_ORIGIN = 'https://seo.invalid';

type SeoMeta = {
  readonly title?: string;
  readonly description?: string;
  readonly canonical?: string;
  readonly image?: string;
  readonly robots?: 'index' | 'noindex';
};

type EntityManager = Parameters<Parameters<typeof runInUnitOfWork>[1]>[0];
const tableOf = (em: EntityManager) => em.getMetadata().getByClassName(Metadata.name).class;

function invalid(): never {
  throw new HttpError(
    'SEO_META_INVALID',
    400,
    'Enter valid search metadata.',
    'Use a valid locale, a published slug and site paths or HTTP(S) URLs for canonical and image.',
  );
}

function absent(): never {
  throw new HttpError(
    'SEO_PAGE_NOT_FOUND',
    404,
    'There is no published page at this address.',
    'Check the locale and slug.',
  );
}

function localeOf(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 32) return undefined;
  try {
    return Intl.getCanonicalLocales(value)[0];
  } catch {
    return undefined;
  }
}

function slugOf(value: unknown): string | undefined {
  return typeof value === 'string' && value.length <= 120 && /^(?!\.{1,2}$)[\p{L}\p{N}._-]+$/u.test(value)
    ? value
    : undefined;
}

function addressOf(value: string): string | undefined {
  if (/[\p{Cc}\\\s]/u.test(value) || value.startsWith('//')) return undefined;
  const relative = value.startsWith('/');
  if (!relative && !/^https?:\/\//i.test(value)) return undefined;
  const url = relative ? URL.parse(value, SITE_ORIGIN) : URL.parse(value);
  if (
    url === null ||
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username !== '' ||
    url.password !== '' ||
    (relative && (url.origin !== SITE_ORIGIN || url.pathname.startsWith('//')))
  )
    return undefined;
  const address = relative ? url.pathname + url.search + url.hash : url.href;
  return address.length <= 2048 ? address : undefined;
}

function readText(value: unknown, maximum: number): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') return invalid();
  const text = value.trim();
  if (text.length > maximum || /\p{Cc}/u.test(text)) return invalid();
  return text === '' ? undefined : text;
}

function readAddress(value: unknown): string | undefined {
  const text = readText(value, 2048);
  return text === undefined ? undefined : (addressOf(text) ?? invalid());
}

function readMeta(input: unknown): SeoMeta {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return invalid();
  const title = readText(Reflect.get(input, 'title'), 240);
  const description = readText(Reflect.get(input, 'description'), 1000);
  const canonical = readAddress(Reflect.get(input, 'canonical'));
  const image = readAddress(Reflect.get(input, 'image'));
  const robots: unknown = Reflect.get(input, 'robots');
  if (robots != null && robots !== 'index' && robots !== 'noindex') return invalid();
  return {
    ...(title === undefined ? {} : { title }),
    ...(description === undefined ? {} : { description }),
    ...(canonical === undefined ? {} : { canonical }),
    ...(image === undefined ? {} : { image }),
    ...(robots == null ? {} : { robots }),
  };
}

async function publishedTranslation(em: EntityManager, locale: string, slug: string): Promise<string | undefined> {
  const translations = em.getMetadata().getByClassName('pages.Translation').class;
  const row = await em.findOne(translations, { locale, publishedSlug: slug }, { fields: ['id'] });
  const id: unknown = row?.['id'];
  return typeof id === 'string' ? id : undefined;
}

async function readPublishedMeta(db: Database, locale: string, slug: string): Promise<SeoMeta | undefined> {
  return runInUnitOfWork(db, async (em) => {
    const translationId = await publishedTranslation(em, locale, slug);
    if (translationId === undefined) return undefined;
    const row = await em.findOne(tableOf(em), { translationId });
    return row == null ? {} : readMeta(row);
  });
}

export async function getMeta(db: Database, language: unknown, path: unknown): Promise<SeoMeta> {
  const locale = localeOf(language);
  const slug = slugOf(path);
  if (locale === undefined || slug === undefined) return invalid();
  return (await readPublishedMeta(db, locale, slug)) ?? absent();
}

export async function saveMeta(db: Database, language: unknown, path: unknown, input: unknown): Promise<SeoMeta> {
  const locale = localeOf(language);
  const slug = slugOf(path);
  if (locale === undefined || slug === undefined) return invalid();
  const fields = readMeta(input);
  return runInTransaction(db, async (em) => {
    const translationId = await publishedTranslation(em, locale, slug);
    if (translationId === undefined) return absent();
    if (Object.keys(fields).length === 0) {
      if ((await em.nativeDelete(tableOf(em), { translationId })) === 0) return fields;
    } else {
      await em.upsert(
        tableOf(em),
        {
          translationId,
          title: fields.title ?? null,
          description: fields.description ?? null,
          canonical: fields.canonical ?? null,
          image: fields.image ?? null,
          robots: fields.robots ?? null,
        },
        {
          onConflictFields: ['translationId'],
          onConflictMergeFields: ['title', 'description', 'canonical', 'image', 'robots'],
        },
      );
    }
    purgeSite(em, [META_TAG]);
    await em.flush();
    return fields;
  });
}

export const meta: Fragment = defineFragment({
  name: 'seo.meta',
  on: 'page',
  tags: () => [META_TAG, PAGES_TAG],
  load: async ({ locale, slug }, { database }) => {
    const language = localeOf(locale ?? 'en');
    if (language === undefined || slug === undefined) return undefined;
    const found = await readPublishedMeta(database, language, slug);
    return found !== undefined && Object.keys(found).length > 0 ? found : undefined;
  },
});
