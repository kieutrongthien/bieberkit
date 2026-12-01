/**
 * BieberKit
 *
 * @file        packages/create/src/scaffold/site-articles.ts
 * @description Generates independent Suspense sections for published articles.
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

import type { ProjectFile } from './render.ts';

export function siteArticlesFile(
  file: (path: string, description: string, source: string) => ProjectFile,
  clientModule: string,
): ProjectFile {
  return file(
    'src/article-sections.tsx',
    'Loads published article sections and renders each behind a Suspense boundary.',
    `import { createIsomorphicFn } from '@tanstack/react-start';
import { Suspense, use } from 'react';
import { createClient } from '${clientModule}';
import { siteServerClient } from './api.server.ts';
import type { SitePage } from './composition.ts';

type Kind = 'related' | 'comments';
interface ArticleLink { readonly title: string; readonly path: string }
interface PublicComment { readonly body: string; readonly name?: string; readonly createdAt: string }

interface Sections {
  readonly related: Promise<readonly ArticleLink[]>;
  readonly comments: Promise<readonly PublicComment[]>;
}

const siteClient = createIsomorphicFn()
  .server(() => siteServerClient(5000))
  .client(() => createClient({
    baseUrl: '', credentials: 'omit',
    fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(5000) }),
  }));

function field(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;
}

async function loadSection(locale: string, slug: string, kind: Kind): Promise<readonly unknown[]> {
  const client = siteClient();
  if (!('getPagesSectionsBySlug' in client) || typeof client.getPagesSectionsBySlug !== 'function') return [];
  try {
    const items = field(await client.getPagesSectionsBySlug({ path: { slug }, query: { locale, kind } }), 'data');
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function linksOf(entries: readonly unknown[]): readonly ArticleLink[] {
  return entries.flatMap((item) => {
    const title = field(item, 'title');
    const path = field(item, 'path');
    if (typeof title !== 'string' || typeof path !== 'string' || !path.startsWith('/') ||
        path.startsWith('//') || /[\\\\\\p{Cc}]/u.test(path)) return [];
    return [{ title, path }];
  });
}

function commentsOf(entries: readonly unknown[]): readonly PublicComment[] {
  return entries.flatMap((item) => {
    const body = field(item, 'body');
    const name = field(item, 'name');
    const createdAt = field(item, 'createdAt');
    if (typeof body !== 'string' || typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt))) return [];
    return [{ body, createdAt, ...(typeof name === 'string' ? { name } : {}) }];
  });
}

export function loadArticleSections(page: SitePage | undefined, locale: string, slug: string): Sections | undefined {
  if (page?.article !== true) return undefined;
  return {
    related: loadSection(locale, slug, 'related').then(linksOf),
    comments: loadSection(locale, slug, 'comments').then(commentsOf),
  };
}

const messages = {
  en: { related: 'Related articles', comments: 'Comments', loadingRelated: 'Loading related articles…', loadingComments: 'Loading comments…' },
  vi: { related: 'Bài viết liên quan', comments: 'Bình luận', loadingRelated: 'Đang tải bài viết liên quan…', loadingComments: 'Đang tải bình luận…' },
  zh: { related: '相关文章', comments: '评论', loadingRelated: '正在加载相关文章…', loadingComments: '正在加载评论…' },
};

function Related({ title, items }: { readonly title: string; readonly items: Sections['related'] }) {
  const links = use(items);
  if (links.length === 0) return null;
  return <section><h2>{title}</h2><ul>{links.map((link) => (
    <li key={link.path}><a href={link.path}>{link.title}</a></li>
  ))}</ul></section>;
}

function Comments({ title, locale, items }: {
  readonly title: string; readonly locale: string; readonly items: Sections['comments'];
}) {
  const comments = use(items);
  if (comments.length === 0) return null;
  const format = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  return <section><h2>{title}</h2><ol>{comments.map((comment, index) => (
    <li key={comment.createdAt + ':' + index}>
      {comment.name !== undefined && <strong>{comment.name}</strong>}
      <p>{comment.body}</p>
      <time dateTime={comment.createdAt}>{format.format(new Date(comment.createdAt))}</time>
    </li>
  ))}</ol></section>;
}

export function ArticleSections({ locale, sections }: { readonly locale: string; readonly sections?: Sections | undefined }) {
  if (sections === undefined) return null;
  const base = locale.split('-')[0]?.toLowerCase();
  const text = base === 'vi' || base === 'zh' ? messages[base] : messages.en;
  return <>
    <Suspense fallback={<p>{text.loadingRelated}</p>}>
      <Related title={text.related} items={sections.related} />
    </Suspense>
    <Suspense fallback={<p>{text.loadingComments}</p>}>
      <Comments title={text.comments} locale={locale} items={sections.comments} />
    </Suspense>
  </>;
}
`,
  );
}
