/**
 * BieberKit
 *
 * @file        packages/http/src/composition.ts
 * @description The site composition endpoints: modules contribute fragments, and one call answers all that a page or the layout needs (API-10, COMP-01 to COMP-03).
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

import { createHash } from 'node:crypto';
import type { JsonSchema } from '@bieberkit/data/schema';
import type { ServiceRegistry } from '@bieberkit/core';
import { currentTenantId, emitEvent } from '@bieberkit/data/orm';
import { HttpError } from './problem.ts';
import type { RouteContext, RouteDef } from './route.ts';

/** What a fragment answers: JSON, since it is kept in a cache. */
export type FragmentValue =
  | null
  | boolean
  | number
  | string
  | readonly FragmentValue[]
  | { readonly [key: string]: FragmentValue };

export interface FragmentInput {
  /** The slug of the page; `undefined` for the layout. */
  readonly slug: string | undefined;
  readonly locale: string | undefined;
}

/** A part of a page or of the layout (COMP-01). A loader gets no caller: a fragment answers public data only (COMP-03). */
export interface Fragment {
  /** `<module>.<what>`, such as `menus.main`. */
  readonly name: string;
  readonly on: 'page' | 'layout' | 'sitemap';
  /** A page exists when a primary fragment finds something. */
  readonly primary?: true;
  /** The tags under which the value is kept, here and at the CDN, and which a publish purges. */
  tags(input: FragmentInput): readonly string[];
  /** `undefined` when there is nothing to show. */
  load(input: FragmentInput, services: ServiceRegistry): Promise<FragmentValue | undefined>;
  /** How long the value is kept when nothing purges it. 300 by default. */
  readonly ttlSeconds?: number;
}

/** Where the values of fragments are kept: one entry for a key, readable until one of its tags is dropped. */
export interface FragmentCache {
  remember(
    key: string,
    tags: readonly string[],
    ttlMs: number,
    load: () => Promise<FragmentValue>,
  ): Promise<FragmentValue>;
}

/** The event of a publish: the server drops what is cached under its tags, then tells the CDN. */
export const SITE_PURGE_EVENT = 'site.purge';
export const SITE_SITEMAP_TAG = 'site:sitemap';

/**
 * Says that what is kept under `tags` is out of date. It is written by the flush of the change, in its transaction, and acted on
 * after the commit (SEO-07, COMP-03).
 */
export function purgeSite(em: Parameters<typeof emitEvent>[0], tags: readonly string[]): void {
  if (tags.length > 0) emitEvent(em, { name: SITE_PURGE_EVENT, payload: { tags: [...new Set(tags)] } });
}

const NAME = /^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/;
const SITEMAP_TYPE = '^[a-z][a-z0-9-]{0,63}$';
const SITEMAP_NAME = /^[a-z][a-z0-9-]{0,63}\.sitemap$/;
const sitemapPath = /^\/(?!\/)[^\\\s\p{Cc}?#]*$/u;
const sitemapDate = /^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d))?$/;
const TTL_SECONDS = 300;

const invalid = (message: string): never => {
  throw new HttpError(
    'SITE_FRAGMENT_INVALID',
    500,
    message,
    'Give a fragment a name of its own, as <module>.<what> in lower case.',
  );
};

export function defineFragment(fragment: Fragment): Fragment {
  if (!NAME.test(fragment.name)) invalid(`"${fragment.name}" is not the name of a fragment.`);
  if (fragment.on === 'sitemap' && !SITEMAP_NAME.test(fragment.name)) {
    invalid(`"${fragment.name}" must use the name <type>.sitemap.`);
  }
  return fragment;
}

const slug = { type: 'string', minLength: 1, maxLength: 120, pattern: '^(?!\\.{1,2}$)[\\p{L}\\p{N}._-]+$' } as const;

const query: JsonSchema = {
  type: 'object',
  properties: {
    // Match the project locale grammar in CFG-09.
    locale: { type: 'string', pattern: '^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$' },
    fragments: { type: 'string', maxLength: 1000 },
  },
  additionalProperties: false,
};

const response: JsonSchema = {
  type: 'object',
  properties: { data: { type: 'object', additionalProperties: true } },
  required: ['data'],
};

const textOf = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined);

function wantedOf(fragments: readonly Fragment[], asked: string | undefined): readonly Fragment[] {
  if (asked === undefined) return fragments;
  return asked.split(',').map((name) => {
    const found = fragments.find((fragment) => fragment.name === name);
    if (found === undefined) {
      throw new HttpError(
        'SITE_FRAGMENT_UNKNOWN',
        400,
        `There is no fragment ${name} here.`,
        `Ask for some of ${fragments.map((fragment) => fragment.name).join(', ')}.`,
      );
    }
    return found;
  });
}

async function sitemapListing(
  fragment: Fragment,
  cache: FragmentCache,
  services: ServiceRegistry,
): Promise<FragmentValue> {
  return cache.remember(
    `site:${currentTenantId() ?? '-'}:${fragment.name}`,
    [SITE_SITEMAP_TAG],
    (fragment.ttlSeconds ?? TTL_SECONDS) * 1000,
    async () => {
      const value = await fragment.load({ slug: undefined, locale: undefined }, services);
      if (value === undefined) return [];
      if (!Array.isArray(value) || value.length > 50_000) {
        return invalid(`Sitemap fragment "${fragment.name}" must return at most 50,000 path entries.`);
      }
      return value.map((item: unknown) => {
        if (
          typeof item !== 'object' ||
          item === null ||
          !('path' in item) ||
          typeof item.path !== 'string' ||
          !sitemapPath.test(item.path) ||
          item.path.length > 2047
        ) {
          return invalid(`Sitemap fragment "${fragment.name}" has an invalid site path.`);
        }
        const lastmod = 'lastmod' in item ? item.lastmod : undefined;
        if (lastmod === undefined) return { path: item.path };
        if (typeof lastmod !== 'string' || !sitemapDate.test(lastmod) || !Number.isFinite(Date.parse(lastmod))) {
          return invalid(`Sitemap fragment "${fragment.name}" has an invalid last modification date.`);
        }
        return { path: item.path, lastmod };
      });
    },
  );
}

/** Populate the same sitemap entries that the web role reads, after publish and before purging the CDN. */
export async function warmSitemap(
  fragments: readonly Fragment[],
  cache: FragmentCache,
  services: ServiceRegistry,
): Promise<void> {
  await Promise.all(
    fragments
      .filter((fragment) => fragment.on === 'sitemap')
      .map((fragment) => sitemapListing(fragment, cache, services)),
  );
}

function sitemapRoutes(fragments: readonly Fragment[], cache: FragmentCache): readonly RouteDef[] {
  const sources = new Map(
    fragments
      .filter((fragment) => fragment.on === 'sitemap')
      .map((fragment) => [fragment.name.slice(0, -'.sitemap'.length), fragment]),
  );
  if (sources.size === 0) return [];
  const policy = { public: true as const, cache: { sMaxAge: 60, staleWhileRevalidate: 300, tags: [SITE_SITEMAP_TAG] } };
  return [
    {
      method: 'GET',
      url: '/api/v1/site/sitemap',
      ...policy,
      schema: {
        response: {
          200: {
            type: 'object',
            properties: {
              data: {
                type: 'object',
                properties: { types: { type: 'array', items: { type: 'string' } } },
                required: ['types'],
              },
            },
            required: ['data'],
          },
        },
      },
      handler: () => ({ data: { types: [...sources.keys()].toSorted() } }),
    },
    {
      method: 'GET',
      url: '/api/v1/site/sitemap/:type',
      ...policy,
      schema: {
        params: { type: 'object', properties: { type: { type: 'string', pattern: SITEMAP_TYPE } }, required: ['type'] },
        response: {
          200: {
            type: 'object',
            properties: {
              data: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { path: { type: 'string' }, lastmod: { type: 'string' } },
                  required: ['path'],
                },
              },
            },
            required: ['data'],
          },
        },
      },
      handler: async (ctx) => {
        const fragment = sources.get(textOf(ctx.params['type']) ?? '');
        if (fragment === undefined)
          throw new HttpError(
            'SITE_SITEMAP_NOT_FOUND',
            404,
            'There is no sitemap for this entity type.',
            'Read the sitemap index for the available types.',
          );
        return { data: await sitemapListing(fragment, cache, ctx.services) };
      },
    },
  ];
}

/** The two routes, or none when no module contributes a fragment (API-10). */
export function compositionRoutes(options: {
  readonly fragments: readonly Fragment[];
  readonly cache: FragmentCache;
}): readonly RouteDef[] {
  const { fragments, cache } = options;
  const names = new Set<string>();
  for (const fragment of fragments) {
    defineFragment(fragment);
    if (names.has(fragment.name)) invalid(`Two fragments are named ${fragment.name}.`);
    names.add(fragment.name);
  }
  if (fragments.length === 0) return [];

  const compose = async (ctx: RouteContext, on: Fragment['on']): Promise<unknown> => {
    const input: FragmentInput = {
      slug: textOf(ctx.params['slug']),
      locale: textOf(ctx.query['locale']),
    };
    const slugSegment = input.slug ?? '-';
    const cacheSlug = /^[A-Za-z0-9._-]+$/.test(slugSegment)
      ? slugSegment
      : `hash:${createHash('sha256').update(slugSegment).digest('base64url')}`;
    const wanted = wantedOf(
      fragments.filter((fragment) => fragment.on === on),
      textOf(ctx.query['fragments']),
    );
    const found = await Promise.all(
      wanted.map(async (fragment) => {
        const tags = fragment.tags(input);
        const key = `site:${ctx.tenantId ?? '-'}:${input.locale ?? '-'}:${fragment.name}:${cacheSlug}`;
        // A list of none or one, so that "nothing found" is kept too, and is not a value that a fragment could answer.
        const kept = await cache.remember(key, tags, (fragment.ttlSeconds ?? TTL_SECONDS) * 1000, async () => {
          const value = await fragment.load(input, ctx.services);
          return value === undefined ? [] : [value];
        });
        const value = Array.isArray(kept) ? kept : [];
        return { fragment, tags, value };
      }),
    );
    const primary = found.filter((entry) => entry.fragment.primary === true);
    if (
      on === 'page' &&
      (found.length === 0 || (primary.length > 0 && primary.every((entry) => entry.value.length === 0)))
    ) {
      throw new HttpError(
        'SITE_PAGE_NOT_FOUND',
        404,
        'There is no page at this slug.',
        'Check the address of the page.',
      );
    }
    const tags = [...new Set(found.flatMap((entry) => entry.tags))];
    if (tags.length > 0) ctx.header('cache-tag', tags.join(','));
    return {
      data: Object.fromEntries(
        found.flatMap((entry) => (entry.value.length === 0 ? [] : [[entry.fragment.name, entry.value[0]]])),
      ),
    };
  };

  const shared = { public: true as const, cache: { sMaxAge: 60, staleWhileRevalidate: 300 } };
  return [
    {
      method: 'GET',
      url: '/api/v1/site/pages/:slug',
      ...shared,
      schema: {
        params: { type: 'object', properties: { slug }, required: ['slug'] },
        query,
        response: { 200: response },
      },
      handler: (ctx) => compose(ctx, 'page'),
    },
    {
      method: 'GET',
      url: '/api/v1/site/layout',
      ...shared,
      schema: { query, response: { 200: response } },
      handler: (ctx) => compose(ctx, 'layout'),
    },
    ...sitemapRoutes(fragments, cache),
  ];
}
