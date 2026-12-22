/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/lib/publications.ts
 * @description Reads and writes publications through the admin API.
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

import { AdminApiError } from '@bieberkit/admin-core';
import type { AdminClient } from '@bieberkit/admin-core';

const API = '/api/v1/pages/publications';
export const publicationsKey: readonly string[] = ['site-publications'];

export type Kind = 'page' | 'article';
export type Status = 'missing' | 'draft' | 'published' | 'changed';

interface ListOptions {
  readonly locale?: string;
  readonly q?: string;
  readonly kind?: Kind;
  readonly published?: boolean;
}

interface Published {
  readonly slug: string;
  readonly path?: string;
  readonly url?: string;
}

export const emptyDocument: unknown = { version: 1, blocks: [] };

export function languageTag(value: string | undefined): string | undefined {
  if (value === undefined || value.length > 32) return undefined;
  try {
    return Intl.getCanonicalLocales(value.trim())[0];
  } catch {
    return undefined;
  }
}

/** The languages that the site serves: the only ones that content may be written, previewed and published in. */
export interface Locales {
  readonly default: string;
  readonly supported: readonly string[];
}

export const localesKey: readonly string[] = [...publicationsKey, 'locales'];

/** The languages of the site, or `undefined` when the answer names none. */
export async function readLocales(client: AdminClient): Promise<Locales | undefined> {
  const data = valueOf(await client.request('GET', '/api/v1/pages/locales'), 'data');
  const list = valueOf(data, 'supported');
  const supported = Array.isArray(list)
    ? list.filter((tag): tag is string => typeof tag === 'string' && languageTag(tag) !== undefined)
    : [];
  const fallback = textOf(valueOf(data, 'default'));
  const [first] = supported;
  if (first === undefined) return undefined;
  return { default: fallback !== undefined && supported.includes(fallback) ? fallback : first, supported };
}

/**
 * The language that the screen works in: the one of the address, then the one of the admin, then the default of the site,
 * each only when the site serves it.
 */
export function chooseLocale(requested: string | undefined, preferred: string, locales: Locales): string {
  for (const candidate of [requested, preferred]) {
    const tag = languageTag(candidate);
    if (tag !== undefined && locales.supported.includes(tag)) return tag;
  }
  return locales.default;
}

/** The language of the address when it is a language tag that the site does not serve, such as a translation that was made before. */
export function unservedLocale(requested: string | undefined, locales: Locales): string | undefined {
  const tag = languageTag(requested);
  return tag === undefined || locales.supported.includes(tag) ? undefined : tag;
}

export interface Summary {
  readonly id: string;
  readonly kind: Kind;
  readonly title?: string;
  readonly locale?: string;
  readonly slug?: string;
  readonly publishedSlug?: string;
  readonly updatedAt?: string;
  readonly status?: Status;
}

export interface Draft {
  readonly title: string;
  readonly slug?: string;
  readonly excerpt?: string;
  readonly document: unknown;
}

const valueOf = (input: unknown, key: string): unknown =>
  typeof input === 'object' && input !== null ? Reflect.get(input, key) : undefined;
const textOf = (input: unknown): string | undefined => (typeof input === 'string' ? input : undefined);

function readSummary(input: unknown): Summary | undefined {
  const id = textOf(valueOf(input, 'id'));
  const kind = valueOf(input, 'kind');
  const title = textOf(valueOf(input, 'title'));
  if (id === undefined || (kind !== 'page' && kind !== 'article')) return undefined;
  const locale = textOf(valueOf(input, 'locale'));
  const slug = textOf(valueOf(input, 'slug'));
  const publishedSlug = textOf(valueOf(input, 'publishedSlug'));
  const updatedAt = textOf(valueOf(input, 'updatedAt'));
  const status = valueOf(input, 'status');
  return {
    id,
    kind,
    ...(title === undefined ? {} : { title }),
    ...(locale === undefined ? {} : { locale }),
    ...(slug === undefined ? {} : { slug }),
    ...(publishedSlug === undefined ? {} : { publishedSlug }),
    ...(updatedAt === undefined || !Number.isFinite(Date.parse(updatedAt)) ? {} : { updatedAt }),
    ...(status === 'missing' || status === 'draft' || status === 'published' || status === 'changed' ? { status } : {}),
  };
}

function readDraft(input: unknown): Draft | undefined {
  const title = textOf(valueOf(input, 'title'));
  if (title === undefined) return undefined;
  const slug = textOf(valueOf(input, 'slug'));
  const excerpt = textOf(valueOf(input, 'excerpt'));
  return {
    title,
    document: valueOf(input, 'document'),
    ...(slug === undefined ? {} : { slug }),
    ...(excerpt === undefined ? {} : { excerpt }),
  };
}

export async function listPublications(
  client: AdminClient,
  page: number,
  options: ListOptions = {},
): Promise<{ data: Summary[]; total: number }> {
  const query = new URLSearchParams({ page: String(page) });
  for (const [key, value] of Object.entries(options)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const result = await client.request('GET', API + '?' + query);
  const items = valueOf(result, 'data');
  const total = valueOf(result, 'total');
  const data = Array.isArray(items) ? items.map(readSummary).filter((item) => item !== undefined) : [];
  return { data, total: typeof total === 'number' ? total : data.length };
}

export async function readPublication(client: AdminClient, id: string, locale: string): Promise<Summary | undefined> {
  const query = new URLSearchParams({ locale });
  const result = await client.request('GET', API + '/' + encodeURIComponent(id) + '?' + query);
  return readSummary(valueOf(result, 'data'));
}

export async function newPublication(client: AdminClient, kind: Kind): Promise<string | undefined> {
  return textOf(valueOf(valueOf(await client.request('POST', API, { body: { kind } }), 'data'), 'id'));
}

export function draftsApi(
  client: AdminClient,
  id: string,
  locale: string,
): {
  get(): Promise<Draft | null>;
  save(draft: Draft): Promise<Draft | undefined>;
  publish(): Promise<Published | undefined>;
  preview(): Promise<string | undefined>;
} {
  const root = API + '/' + encodeURIComponent(id);
  const language = encodeURIComponent(locale);
  const draft = root + '/drafts/' + language;
  return {
    async get() {
      try {
        return readDraft(valueOf(await client.request('GET', draft), 'data')) ?? null;
      } catch (error) {
        if (error instanceof AdminApiError && error.status === 404) return null;
        throw error;
      }
    },
    async save(body) {
      return readDraft(valueOf(await client.request('PUT', draft, { body }), 'data'));
    },
    async publish() {
      const data = valueOf(await client.request('POST', root + '/publish/' + language), 'data');
      const slug = textOf(valueOf(data, 'slug'));
      if (slug === undefined) return undefined;
      const path = textOf(valueOf(data, 'path'));
      const url = httpUrl(valueOf(data, 'url'));
      return {
        slug,
        ...(path?.startsWith('/') === true && !path.startsWith('//') ? { path } : {}),
        ...(url === undefined ? {} : { url }),
      };
    },
    async preview() {
      const result = await client.request('POST', root + '/preview/' + language);
      return httpUrl(valueOf(valueOf(result, 'data'), 'url'));
    },
  };
}

function httpUrl(input: unknown): string | undefined {
  const url = typeof input === 'string' ? URL.parse(input) : null;
  return url?.protocol === 'https:' || url?.protocol === 'http:' ? url.href : undefined;
}

interface CommentInput {
  readonly body: string;
  readonly name?: string;
}

interface EditorialComment extends CommentInput {
  readonly id: string;
}

export function articleCommentsKey(id: string, locale: string): readonly string[] {
  return [...publicationsKey, 'comments', id, locale];
}

export function articleCommentsApi(
  client: AdminClient,
  id: string,
  locale: string,
): {
  readonly get: () => Promise<readonly EditorialComment[] | null>;
  readonly save: (comment: CommentInput) => Promise<unknown>;
  readonly remove: (comment: string) => Promise<unknown>;
} {
  const url = API + '/' + encodeURIComponent(id) + '/comments/' + encodeURIComponent(locale);
  return {
    async get() {
      try {
        const items = valueOf(await client.request('GET', url), 'data');
        return Array.isArray(items)
          ? items.flatMap((item: unknown) => {
              const key = textOf(valueOf(item, 'id'));
              const body = textOf(valueOf(item, 'body'));
              const name = textOf(valueOf(item, 'name'));
              if (key === undefined || body === undefined) return [];
              return [name === undefined ? { id: key, body } : { id: key, body, name }];
            })
          : [];
      } catch (error) {
        if (error instanceof AdminApiError && error.status === 404) return null;
        throw error;
      }
    },
    save: (body) => client.request('POST', url, { body }),
    remove: (comment) => client.request('DELETE', url + '/' + encodeURIComponent(comment)),
  };
}
