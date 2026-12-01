/**
 * BieberKit
 *
 * @file        plugins/pages/src/services/sections.ts
 * @description Loads related articles and manages the public comment feed.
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
import { HttpError, purgeSite } from '@bieberkit/http';
import { PublicComment } from '../entities/public-comment.ts';
import { localeOf, PAGES_TAG, property, publishedPath, textOf, translationsOf } from './publication.ts';

type EntityManager = Parameters<Parameters<typeof runInUnitOfWork>[1]>[0];
const commentsOf = (em: EntityManager) => em.getMetadata().getByClassName(PublicComment.name).class;

interface RelatedArticle {
  readonly title: string;
  readonly path: string;
}

interface Comment {
  readonly body: string;
  readonly name?: string;
  readonly createdAt: string;
}

interface EditorialComment extends Comment {
  readonly id: string;
}

function absent(): never {
  throw new HttpError(
    'ARTICLE_NOT_PUBLISHED',
    404,
    'There is no published article at this locale.',
    'Open a published article.',
  );
}

function languageOf(value: unknown): string {
  return localeOf(value) ?? absent();
}

async function articleId(
  em: EntityManager,
  where: { locale: string; publication?: string; publishedSlug?: string },
): Promise<string> {
  const { locale, publication, publishedSlug } = where;
  const row: unknown = await em.findOne(translationsOf(em), {
    locale,
    publishedSlug: publishedSlug ?? { $ne: null },
    publication: { kind: 'article', ...(publication === undefined ? {} : { id: publication }) },
  });
  return textOf(property(row, 'id')) ?? absent();
}

function readComment(row: unknown): EditorialComment | undefined {
  const id = textOf(property(row, 'id'));
  const name = textOf(property(row, 'name'));
  const body = textOf(property(row, 'body'));
  const at = property(row, 'createdAt');
  if (id === undefined || body === undefined || !(at instanceof Date)) return undefined;
  return { id, body, createdAt: at.toISOString(), ...(name === undefined ? {} : { name }) };
}

async function commentList(em: EntityManager, translation: string): Promise<readonly EditorialComment[]> {
  const rows = await em.find(
    commentsOf(em),
    { translation },
    { orderBy: { createdAt: 'desc', id: 'desc' }, limit: 50 },
  );
  return rows.map(readComment).filter((item) => item !== undefined);
}

export async function readArticleSection(
  db: Database,
  slug: string,
  language: unknown,
  kind: 'related' | 'comments',
): Promise<readonly RelatedArticle[] | readonly Comment[]> {
  const locale = languageOf(language);
  return runInUnitOfWork(db, async (em) => {
    const id = await articleId(em, { locale, publishedSlug: slug });
    if (kind === 'comments') return (await commentList(em, id)).map(({ id: _id, ...comment }) => comment);
    const rows = await em.find(
      translationsOf(em),
      {
        id: { $ne: id },
        locale,
        publishedSlug: { $ne: null },
        publication: { kind: 'article' },
      },
      { orderBy: { publishedAt: 'desc', id: 'desc' }, limit: 3 },
    );
    return rows.flatMap((row) => {
      const title = textOf(property(row, 'publishedTitle'));
      const address = textOf(property(row, 'publishedSlug'));
      return title === undefined || address === undefined ? [] : [{ title, path: publishedPath(locale, address) }];
    });
  });
}

export async function listPublicComments(
  db: Database,
  publication: string,
  language: unknown,
): Promise<readonly EditorialComment[]> {
  const locale = languageOf(language);
  return runInUnitOfWork(db, async (em) => commentList(em, await articleId(em, { locale, publication })));
}

export async function addPublicComment(
  db: Database,
  publication: string,
  language: unknown,
  input: unknown,
): Promise<{ readonly id: string }> {
  const locale = languageOf(language);
  const body = textOf(property(input, 'body'))?.trim();
  const name = textOf(property(input, 'name'))?.trim();
  if (body === undefined || body === '' || body.length > 2000 || (name !== undefined && name.length > 80)) {
    throw new HttpError(
      'PUBLIC_COMMENT_INVALID',
      400,
      'The public comment is invalid.',
      'Enter text and an optional name.',
    );
  }
  return runInTransaction(db, async (em) => {
    const translation = await articleId(em, { locale, publication });
    const row = em.create(commentsOf(em), { translation, body, ...(name ? { name } : {}) });
    purgeSite(em, [PAGES_TAG]);
    await em.flush();
    const id = textOf(property(row, 'id'));
    if (id === undefined) throw new HttpError('PUBLIC_COMMENT_ID', 500, 'The comment has no identifier.', 'Try again.');
    return { id };
  });
}

export async function removePublicComment(
  db: Database,
  publication: string,
  language: unknown,
  comment: string,
): Promise<void> {
  const locale = languageOf(language);
  await runInTransaction(db, async (em) => {
    const translation = await articleId(em, { locale, publication });
    if ((await em.nativeDelete(commentsOf(em), { id: comment, translation })) > 0) {
      purgeSite(em, [PAGES_TAG]);
      await em.flush();
    }
  });
}
