/**
 * cms
 *
 * @file        apps/site/src/composition.ts
 * @description Reads a public page from the project-generated client.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createIsomorphicFn } from '@tanstack/react-start';
import { ApiError, createClient } from '../../../packages/client/src/index.ts';
import { siteServerClient } from './api.server.ts';
import { sharePublishedPage } from './site-cache.server.ts';

const siteClient = createIsomorphicFn().server(siteServerClient).client(() => createClient({ baseUrl: '', credentials: 'omit' }));
const sharePage = createIsomorphicFn().server(sharePublishedPage).client(() => {});

export interface SitePage {
  readonly title: string;
  readonly document: unknown;
  readonly excerpt?: string;
  readonly paths?: object;
  readonly seo?: unknown;
  readonly article?: true;
  readonly menu?: readonly { readonly label: string; readonly href: string }[];
}

function menuItems(input: unknown): NonNullable<SitePage['menu']> {
  if (!Array.isArray(input)) return [];
  return input.flatMap((item) => {
    if (typeof item !== 'object' || item === null) return [];
    const label: unknown = Reflect.get(item, 'label');
    const href: unknown = Reflect.get(item, 'href');
    if (typeof label !== 'string' || label.trim() === '' || typeof href !== 'string' || !href.startsWith('/')) return [];
    const base = 'https://menu.invalid';
    const url = URL.parse(href, base);
    return url?.origin === base && !url.pathname.startsWith('//')
      ? [{ label, href: url.pathname + url.search + url.hash }] : [];
  });
}

export async function loadPage(locale: string, slug: string): Promise<SitePage | undefined> {
  let headers: Headers | undefined;
  const client = siteClient(undefined, (response) => { if (response.status === 200) headers = response.headers; });
  if (!('getSitePagesBySlug' in client) || typeof client.getSitePagesBySlug !== 'function') return undefined;
  try {
    const response: unknown = await client.getSitePagesBySlug({ path: { slug }, query: { locale } });
    if (typeof response !== 'object' || response === null || !('data' in response)) return undefined;
    const data = response.data;
    if (typeof data !== 'object' || data === null || !('pages.content' in data)) return undefined;
    const page = data['pages.content'];
    if (typeof page !== 'object' || page === null || !('title' in page) || typeof page.title !== 'string' ||
      !('document' in page)) return undefined;
    const menu = menuItems('menus.main' in data ? data['menus.main'] : undefined);
    const baseSeo = 'seo' in page && typeof page.seo === 'object' && page.seo !== null ? page.seo : undefined;
    const overlay = 'seo.meta' in data ? data['seo.meta'] : 'seo.fields' in data ? data['seo.fields'] : undefined;
    const seo = typeof overlay === 'object' && overlay !== null ? { ...baseSeo, ...overlay } : baseSeo;
    sharePage(headers);
    return {
      title: page.title,
      document: page.document,
      ...('excerpt' in page && typeof page.excerpt === 'string' ? { excerpt: page.excerpt } : {}),
      ...('paths' in page && typeof page.paths === 'object' && page.paths !== null ? { paths: page.paths } : {}),
      ...(seo === undefined ? {} : { seo }),
      ...(menu.length === 0 ? {} : { menu }),
      ...('article' in page && page.article === true ? { article: true as const } : {}),
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}
