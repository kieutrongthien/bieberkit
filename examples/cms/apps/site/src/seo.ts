/**
 * cms
 *
 * @file        apps/site/src/seo.ts
 * @description Builds metadata, language links and structured data for published site routes.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createIsomorphicFn } from '@tanstack/react-start';
import { alternates, jsonLdText, seoHead } from '@bieberkit/site-kit';
import { publicSiteSettings } from './api.server.ts';
import { defaultLocale, supportedLocales } from './locales.ts';
import { pageJsonLd, seoFields } from './seo-fields.ts';
import type { SitePage } from './composition.ts';

export const publicSite = createIsomorphicFn().server(publicSiteSettings).client(() => ({
  origin: document.documentElement.dataset.siteOrigin,
  indexable: document.documentElement.dataset.siteIndexable === 'true',
}));

export function isSlug(value: unknown): value is string {
  return typeof value === 'string' && /^[\p{L}\p{N}._-]{1,120}$/u.test(value) && value !== '.' && value !== '..';
}

export function pageHead(site: ReturnType<typeof publicSiteSettings>, locale: string, slug: string, title: string, page?: SitePage) {
  if (site.origin === undefined) return { meta: [{ title }, { name: 'robots', content: 'noindex, nofollow' }] };
  const paths: Record<string, string> = Object.create(null);
  for (const language of supportedLocales) {
    const path: unknown = page?.paths === undefined ? undefined : Reflect.get(page.paths, language);
    if (path === '' || (isSlug(path) && path !== 'home')) paths[language] = encodeURIComponent(path);
  }
  const encodedSlug = encodeURIComponent(slug);
  paths[locale] = encodedSlug;
  const url = site.origin + '/' + locale + '/' + encodedSlug;
  const fields = seoFields(page?.seo, site.origin);
  const tags = seoHead({ title, url, ...(page?.excerpt === undefined ? {} : { excerpt: page.excerpt }) }, fields, {
    indexable: site.indexable && page !== undefined,
  });
  const localized = alternates({ base: site.origin, locales: supportedLocales, defaultLocale, paths });
  const homes = new Set(supportedLocales.filter((language) => paths[language] === '')
    .map((language) => site.origin + '/' + language));
  const links = localized.map((link) => homes.has(link.href) ? { ...link, href: link.href + '/' } : link);
  const scripts = page === undefined ? [] : pageJsonLd(page, fields, {
    origin: site.origin, url, locale, home: slug === '',
  }).map((entry) => ({
    type: 'application/ld+json',
    children: jsonLdText(entry),
  }));
  return { meta: [...tags.meta], links: [...tags.links, ...links], scripts };
}
