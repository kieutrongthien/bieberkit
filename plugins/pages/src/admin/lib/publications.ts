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

export interface Summary {
  readonly id: string;
  readonly kind: Kind;
  readonly title?: string;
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
  return title === undefined ? { id, kind } : { id, kind, title };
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

export async function listPublications(client: AdminClient, page: number): Promise<{ data: Summary[]; total: number }> {
  const result = await client.request('GET', API + '?page=' + String(page));
  const items = valueOf(result, 'data');
  const total = valueOf(result, 'total');
  const data = Array.isArray(items) ? items.map(readSummary).filter((item) => item !== undefined) : [];
  return { data, total: typeof total === 'number' ? total : data.length };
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
  publish(): Promise<string | undefined>;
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
      return textOf(valueOf(valueOf(await client.request('POST', root + '/publish/' + language), 'data'), 'slug'));
    },
    async preview() {
      const result = await client.request('POST', root + '/preview/' + language);
      const address = textOf(valueOf(valueOf(result, 'data'), 'url'));
      const url = address === undefined ? null : URL.parse(address);
      if (url?.protocol === 'https:' || url?.protocol === 'http:') return url.href;
      return undefined;
    },
  };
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
