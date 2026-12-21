/**
 * cms
 *
 * @file        apps/site/src/sitemap.server.ts
 * @description Renders XML sitemaps from public data in the generated API client.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { pageCacheHeaders, sitemap, sitemapIndex } from '@bieberkit/site-kit';
import type { SitemapEntry } from '@bieberkit/site-kit';
import { ApiError } from '../../../packages/client/src/index.ts';
import { publicSiteSettings, siteServerClient } from './api.server.ts';

const validType = /^[a-z][a-z0-9-]{0,63}$/;

function dataOf(response: unknown): unknown {
  return typeof response === 'object' && response !== null && 'data' in response ? response.data : undefined;
}

function indexedOrigin(): string | undefined {
  const { origin, indexable } = publicSiteSettings();
  return indexable ? origin : undefined;
}

function xml(body: string): Response {
  return new Response(body, {
    headers: {
      ...pageCacheHeaders({ sessionRead: false, setsCookie: false }),
      'content-type': 'application/xml; charset=utf-8',
      'cache-tag': 'site:sitemap',
    },
  });
}

function missing(): Response {
  return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });
}

async function types(): Promise<string[]> {
  const api = siteServerClient();
  if (!('getSiteSitemap' in api) || typeof api.getSiteSitemap !== 'function') return [];
  try {
    const data = dataOf(await api.getSiteSitemap());
    if (typeof data !== 'object' || data === null || !('types' in data) || !Array.isArray(data.types)) return [];
    return data.types.filter((type: unknown): type is string => typeof type === 'string' && validType.test(type));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return [];
    throw error;
  }
}

export async function sitemapIndexResponse(): Promise<Response> {
  const origin = indexedOrigin();
  if (origin === undefined) return missing();
  return xml(sitemapIndex((await types()).map((type) => ({ loc: origin + '/sitemap/' + type + '.xml' }))));
}

function entries(data: unknown, origin: string): SitemapEntry[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((item: unknown) => {
    if (typeof item !== 'object' || item === null || !('path' in item) ||
      typeof item.path !== 'string' || !item.path.startsWith('/')) return [];
    const address = URL.parse(item.path, origin);
    if (address?.origin !== origin || address.hash !== '' || address.search !== '' ||
      address.username !== '' || address.password !== '') return [];
    const lastmod = 'lastmod' in item && typeof item.lastmod === 'string' ? item.lastmod : undefined;
    return [{ loc: address.href, ...(lastmod === undefined ? {} : { lastmod }) }];
  });
}

export async function sitemapFileResponse(file: string): Promise<Response> {
  const origin = indexedOrigin();
  if (origin === undefined || !file.endsWith('.xml')) return missing();
  const type = file.slice(0, -4);
  if (!validType.test(type)) return missing();
  const api = siteServerClient();
  if (!('getSiteSitemapByType' in api) || typeof api.getSiteSitemapByType !== 'function') return missing();
  try {
    const data = dataOf(await api.getSiteSitemapByType({ path: { type } }));
    return xml(sitemap(entries(data, origin)));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return missing();
    throw error;
  }
}
