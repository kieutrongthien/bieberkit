/**
 * BieberKit
 *
 * @file        packages/site-kit/src/seo.ts
 * @description The head of a page, the alternates of its languages, and JSON-LD (SEO-01, SEO-02, SEO-04).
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

export interface PageFacts {
  /** The title and excerpt of the entity, which stand in for fields of seo that are empty. */
  readonly title: string;
  readonly excerpt?: string;
  /** The address of the page. */
  readonly url: string;
}

/** The fields of the `seo` plugin for a page. */
export interface SeoFields {
  readonly title?: string;
  readonly description?: string;
  readonly canonical?: string;
  readonly image?: string;
  readonly type?: 'website' | 'article' | 'product';
  readonly robots?: 'index' | 'noindex';
}

export type MetaTag =
  | { readonly title: string }
  | { readonly name: string; readonly content: string }
  | { readonly property: string; readonly content: string };

export interface LinkTag {
  readonly rel: string;
  readonly href: string;
  readonly hrefLang?: string;
}

export interface Head {
  readonly meta: readonly MetaTag[];
  readonly links: readonly LinkTag[];
}

const filled = (value: string | undefined): string | undefined =>
  value === undefined || value === '' ? undefined : value;

/** A tag, or none when there is nothing to say. */
const byName = (name: string, content: string | undefined): MetaTag[] =>
  content === undefined ? [] : [{ name, content }];
const byProperty = (property: string, content: string | undefined): MetaTag[] =>
  content === undefined ? [] : [{ property, content }];

/**
 * What `head` of a route gives (SEO-01). `indexable` is `false` outside production and in a preview: nothing is indexed there,
 * whatever the page says (SEO-05, SITE-05).
 */
export function seoHead(page: PageFacts, fields: SeoFields = {}, options: { readonly indexable?: boolean } = {}): Head {
  const title = filled(fields.title) ?? page.title;
  const description = filled(fields.description) ?? filled(page.excerpt);
  const canonical = filled(fields.canonical) ?? page.url;
  const image = filled(fields.image);
  const robots =
    options.indexable === false ? 'noindex, nofollow' : fields.robots === 'noindex' ? 'noindex' : 'index, follow';
  return {
    meta: [
      { title },
      ...byName('description', description),
      { name: 'robots', content: robots },
      { property: 'og:title', content: title },
      ...byProperty('og:description', description),
      { property: 'og:url', content: canonical },
      { property: 'og:type', content: fields.type ?? 'website' },
      ...byProperty('og:image', image),
      { name: 'twitter:card', content: image === undefined ? 'summary' : 'summary_large_image' },
      { name: 'twitter:title', content: title },
      ...byName('twitter:description', description),
      ...byName('twitter:image', image),
    ],
    links: [{ rel: 'canonical', href: canonical }],
  };
}

export interface Alternates {
  /** The address of the site. */
  readonly base: string;
  readonly locales: readonly string[];
  readonly defaultLocale: string;
  /** The path of the page in each language that has it, without the prefix; `''` for the home page. */
  readonly paths: Readonly<Record<string, string>>;
}

/** The `hreflang` links of a page, with `x-default`, for languages by a prefix of the path (SEO-02). */
export function alternates(input: Alternates): readonly LinkTag[] {
  const base = input.base.replace(/\/+$/, '');
  const address = (locale: string): string => {
    const path = (input.paths[locale] ?? '').replace(/^\/+/, '');
    return path === '' ? `${base}/${locale}` : `${base}/${locale}/${path}`;
  };
  const had = input.locales.filter((locale) => input.paths[locale] !== undefined);
  const links = had.map((locale) => ({ rel: 'alternate', hrefLang: locale, href: address(locale) }));
  const fallback = had.includes(input.defaultLocale) ? input.defaultLocale : had[0];
  return fallback === undefined
    ? links
    : [...links, { rel: 'alternate', hrefLang: 'x-default', href: address(fallback) }];
}

export type JsonLd = Readonly<Record<string, unknown>>;

const CONTEXT = 'https://schema.org';

const thing = (type: string, fields: JsonLd): JsonLd => ({
  '@context': CONTEXT,
  '@type': type,
  ...Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)),
});

export const organization = (input: { name: string; url: string; logo?: string }): JsonLd =>
  thing('Organization', input);

export const website = (input: { name: string; url: string }): JsonLd => thing('WebSite', input);

export const article = (input: {
  headline: string;
  url: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  author?: string;
}): JsonLd =>
  thing('Article', {
    ...input,
    author: input.author === undefined ? undefined : { '@type': 'Person', name: input.author },
  });

export const product = (input: {
  name: string;
  description?: string;
  image?: string;
  price?: string;
  currency?: string;
}): JsonLd => {
  const { price, currency, ...rest } = input;
  return thing('Product', {
    ...rest,
    offers: price === undefined ? undefined : { '@type': 'Offer', price, priceCurrency: currency },
  });
};

export const breadcrumbs = (trail: readonly { name: string; url: string }[]): JsonLd =>
  thing('BreadcrumbList', {
    itemListElement: trail.map((step, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: step.name,
      item: step.url,
    })),
  });

export const faqPage = (entries: readonly { question: string; answer: string }[]): JsonLd =>
  thing('FAQPage', {
    mainEntity: entries.map((entry) => ({
      '@type': 'Question',
      name: entry.question,
      acceptedAnswer: { '@type': 'Answer', text: entry.answer },
    })),
  });

/** The text of a `<script type="application/ld+json">`: no text of an entity can end the script (CNT-03). */
export const jsonLdText = (data: JsonLd): string =>
  JSON.stringify(data).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026');
