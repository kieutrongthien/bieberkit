/**
 * BieberKit
 *
 * @file        plugins/pages/src/services/publication.ts
 * @description Saves and publishes locale-specific content and canonical paths.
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

import { ContentError } from '@bieberkit/content';
import type { ContentDocument } from '@bieberkit/content';
import type { Content } from '@bieberkit/content/plugin';
import type { ServiceRegistry } from '@bieberkit/core';
import { runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { HttpError, purgeSite, SITE_SITEMAP_TAG } from '@bieberkit/http';
import type { PublicationRedirects } from '@bieberkit/plugin-redirects';
import { slugify, uniqueSlug } from '@bieberkit/site-kit';
import { Publication } from '../entities/publication.ts';
import { Translation } from '../entities/translation.ts';

export const PAGES_TAG = 'pages:content';
type EntityManager = Parameters<Parameters<typeof runInUnitOfWork>[1]>[0];
type EntityClass = abstract new () => Record<string, unknown>;

export interface Draft {
  readonly title: string;
  readonly slug: string;
  readonly excerpt?: string;
  readonly document: ContentDocument;
}

export interface PublicationSeed extends Draft {
  readonly kind: 'page' | 'article';
  readonly locale: string;
}

export const publicationOf = (em: EntityManager): EntityClass =>
  em.getMetadata().getByClassName(Publication.name).class;
export const translationsOf = (em: EntityManager): EntityClass =>
  em.getMetadata().getByClassName(Translation.name).class;
export const property = (row: unknown, key: string): unknown =>
  typeof row === 'object' && row !== null ? Reflect.get(row, key) : undefined;
export const textOf = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);
export const publishedPath = (locale: string, slug: string): string =>
  '/' + locale + '/' + (slug === 'home' ? '' : encodeURIComponent(slug));

export function localeOf(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 32) return undefined;
  try {
    const [locale] = Intl.getCanonicalLocales(value);
    return locale;
  } catch {
    return undefined;
  }
}

function invalid(message: string): never {
  throw new HttpError('PUBLICATION_INVALID', 400, message, 'Check the locale, title, slug and content.');
}

function absent(): never {
  throw new HttpError(
    'PUBLICATION_NOT_FOUND',
    404,
    'There is no publication here.',
    'Check the publication and locale.',
  );
}

function readDocument(content: Content, input: unknown): ContentDocument {
  try {
    return content.parse(input);
  } catch (error) {
    if (error instanceof ContentError) return invalid('Enter a valid block content document.');
    throw error;
  }
}

function draftOf(content: Content, input: unknown): Draft {
  const title = textOf(property(input, 'title'))?.trim();
  if (title === undefined || title === '' || title.length > 240) return invalid('Enter a title.');
  const wanted = textOf(property(input, 'slug'));
  const slug = slugify(wanted ?? title);
  if (slug === '') return invalid('Enter a slug with a letter or number.');
  const excerpt = textOf(property(input, 'excerpt'))?.trim();
  return {
    title,
    slug,
    document: readDocument(content, property(input, 'document')),
    ...(excerpt === undefined || excerpt === '' ? {} : { excerpt }),
  };
}

export async function createPublication(db: Database, kind: unknown): Promise<{ readonly id: string }> {
  if (kind !== 'page' && kind !== 'article') return invalid('Choose page or article.');
  return runInTransaction(db, async (em) => {
    const record = em.create(publicationOf(em), { kind });
    await em.flush();
    const id = textOf(property(record, 'id'));
    if (id === undefined)
      throw new HttpError('PUBLICATION_ID', 500, 'The publication has no identifier.', 'Try again.');
    return { id };
  });
}

export interface PublicationSummary {
  readonly id: string;
  readonly kind: 'page' | 'article';
  readonly title?: string;
}

export async function listPublications(
  db: Database,
  page: number,
): Promise<{ readonly data: readonly PublicationSummary[]; readonly total: number }> {
  return runInUnitOfWork(db, async (em) => {
    const [rows, total] = await em.findAndCount(
      publicationOf(em),
      {},
      {
        orderBy: { createdAt: 'desc', id: 'desc' },
        offset: (page - 1) * 50,
        limit: 50,
      },
    );
    return { data: await summarizePublications(em, rows), total };
  });
}

export async function summarizePublications(
  em: EntityManager,
  rows: readonly Record<string, unknown>[],
): Promise<readonly PublicationSummary[]> {
  const base = rows.flatMap((row) => {
    const id = textOf(property(row, 'id'));
    const kind = property(row, 'kind');
    return id === undefined || (kind !== 'page' && kind !== 'article') ? [] : [{ id, kind } as const];
  });
  const translations = await em.find(
    translationsOf(em),
    { publication: { $in: base.map(({ id }) => id) } },
    {
      orderBy: { updatedAt: 'desc', id: 'desc' },
    },
  );
  const titles = new Map<string, string>();
  for (const row of translations) {
    const publication = property(row, 'publication');
    const id = textOf(publication) ?? textOf(property(publication, 'id'));
    const title = textOf(property(row, 'draftTitle'));
    if (id !== undefined && title !== undefined && !titles.has(id)) titles.set(id, title);
  }
  return base.map((row) => {
    const title = titles.get(row.id);
    return title === undefined ? row : { ...row, title };
  });
}

export async function saveDraft(
  db: Database,
  id: string,
  language: unknown,
  value: unknown,
  content: Content,
): Promise<Draft> {
  const locale = localeOf(language);
  if (locale === undefined) return invalid('Enter a supported language tag.');
  const draft = draftOf(content, value);
  return runInTransaction(db, async (em) => {
    const publication: unknown = await em.findOne(publicationOf(em), { id });
    if (typeof publication !== 'object' || publication === null) return absent();
    const entity = translationsOf(em);
    const existing: unknown = await em.findOne(entity, { publication: id, locale });
    const fields = {
      draftTitle: draft.title,
      draftSlug: draft.slug,
      draftExcerpt: draft.excerpt ?? null,
      draftDocument: draft.document,
    };
    if (typeof existing === 'object' && existing !== null) {
      for (const [key, field] of Object.entries(fields)) Reflect.set(existing, key, field);
    } else {
      em.create(entity, { publication, locale, ...fields });
    }
    await em.flush();
    return draft;
  });
}

export async function readDraft(db: Database, id: string, language: unknown, content: Content): Promise<Draft> {
  const locale = localeOf(language);
  if (locale === undefined) return invalid('Enter a supported language tag.');
  return runInUnitOfWork(db, async (em) => {
    const row: unknown = await em.findOne(translationsOf(em), { publication: id, locale });
    if (row == null) return absent();
    return storedDraft(content, row);
  });
}

function storedDraft(content: Content, row: unknown): Draft {
  const excerpt = textOf(property(row, 'draftExcerpt'));
  return {
    title: textOf(property(row, 'draftTitle')) ?? absent(),
    slug: textOf(property(row, 'draftSlug')) ?? absent(),
    document: readDocument(content, property(row, 'draftDocument')),
    ...(excerpt === undefined ? {} : { excerpt }),
  };
}

async function freeSlug(
  em: EntityManager,
  redirects: PublicationRedirects,
  locale: string,
  proposed: string,
  old: string | undefined,
): Promise<string> {
  const rows = await em.find(translationsOf(em), { locale, publishedSlug: { $like: proposed + '%' } });
  const taken = new Set(
    rows.flatMap((row) => {
      const slug = textOf(property(row, 'publishedSlug'));
      return slug === undefined || slug === old ? [] : [slug];
    }),
  );
  let slug = uniqueSlug(proposed, taken);
  while (slug !== old && (await redirects.isReserved(publishedPath(locale, slug)))) {
    taken.add(slug);
    slug = uniqueSlug(proposed, taken);
  }
  return slug;
}

export async function publishDraft(
  db: Database,
  redirects: PublicationRedirects,
  id: string,
  language: unknown,
  content: Content,
): Promise<{ readonly slug: string }> {
  const locale = localeOf(language);
  if (locale === undefined) return invalid('Enter a supported language tag.');
  return runInTransaction(db, async (em) => {
    const row: unknown = await em.findOne(translationsOf(em), { publication: id, locale });
    if (typeof row !== 'object' || row === null) return absent();
    const draft = storedDraft(content, row);
    const old = textOf(property(row, 'publishedSlug'));
    const slug = await freeSlug(em, redirects, locale, draft.slug, old);
    const now = new Date();
    const snapshot = {
      publishedTitle: draft.title,
      publishedSlug: slug,
      publishedExcerpt: draft.excerpt ?? null,
      publishedDocument: draft.document,
      publishedAt: now,
      firstPublishedAt: property(row, 'firstPublishedAt') ?? now,
    };
    for (const [key, field] of Object.entries(snapshot)) Reflect.set(row, key, field);
    if (old !== undefined && old !== slug)
      await redirects.recordMove(publishedPath(locale, old), publishedPath(locale, slug));
    purgeSite(em, [PAGES_TAG, SITE_SITEMAP_TAG]);
    await em.flush();
    return { slug };
  });
}

/** Installs a starter publication without overwriting a draft, published page or reserved path. */
export async function seedPublication(
  services: Pick<ServiceRegistry, 'database' | 'content' | 'publicationRedirects'>,
  input: PublicationSeed,
): Promise<void> {
  const locale = localeOf(input.locale);
  if (locale === undefined) return invalid('Enter a supported language tag.');
  const draft = draftOf(services.content, input);
  await runInTransaction(services.database, async (em) => {
    const translations = translationsOf(em);
    const existing = await em.findOne(translations, {
      locale,
      $or: [{ publishedSlug: draft.slug }, { draftSlug: draft.slug }],
    });
    if (existing != null || (await services.publicationRedirects.isReserved(publishedPath(locale, draft.slug)))) return;
    const publication = em.create(publicationOf(em), { kind: input.kind });
    const now = new Date();
    em.create(translations, {
      publication,
      locale,
      draftTitle: draft.title,
      draftSlug: draft.slug,
      draftExcerpt: draft.excerpt ?? null,
      draftDocument: draft.document,
      publishedTitle: draft.title,
      publishedSlug: draft.slug,
      publishedExcerpt: draft.excerpt ?? null,
      publishedDocument: draft.document,
      publishedAt: now,
      firstPublishedAt: now,
    });
    purgeSite(em, [PAGES_TAG, SITE_SITEMAP_TAG]);
    await em.flush();
  });
}
