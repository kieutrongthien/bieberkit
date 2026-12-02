/**
 * BieberKit
 *
 * @file        packages/create/src/scaffold/site-seo.ts
 * @description Generates validation and structured data for public page metadata.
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

export function siteSeoFile(
  file: (path: string, description: string, source: string) => ProjectFile,
  siteKit: string,
): ProjectFile {
  return file(
    'src/seo-fields.ts',
    'Validates metadata from composition and renders known JSON-LD types.',
    `import { article, breadcrumbs, faqPage, organization, product, website } from '${siteKit}';
import type { JsonLd, SeoFields } from '${siteKit}';
import type { SitePage } from './composition.ts';

function field(value: unknown, name: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, name) : undefined;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

function urlOf(value: unknown, origin: string): string | undefined {
  const address = text(value);
  if (address === undefined) return undefined;
  const rootRelative = address.startsWith('/');
  const url = rootRelative ? URL.parse(address, origin) : URL.parse(address);
  if (url === null || (url.protocol !== 'https:' && url.protocol !== 'http:') ||
      url.username !== '' || url.password !== '' || (rootRelative && url.origin !== origin)) return undefined;
  return url.href;
}

export function seoFields(input: unknown, origin: string): SeoFields {
  const title = text(field(input, 'title'));
  const description = text(field(input, 'description'));
  const canonical = urlOf(field(input, 'canonical'), origin);
  const image = urlOf(field(input, 'image'), origin);
  const type = field(input, 'type');
  const robots = field(input, 'robots');
  return {
    ...(title === undefined ? {} : { title }),
    ...(description === undefined ? {} : { description }),
    ...(canonical === undefined ? {} : { canonical }),
    ...(image === undefined ? {} : { image }),
    ...(type === 'website' || type === 'article' || type === 'product' ? { type } : {}),
    ...(robots === 'index' || robots === 'noindex' ? { robots } : {}),
  };
}

function dateOf(value: unknown): string | undefined {
  const date = text(value);
  return date !== undefined && /^\\d{4}-\\d{2}-\\d{2}(?:T.+)?$/.test(date) && Number.isFinite(Date.parse(date))
    ? date : undefined;
}

function listOf<T>(value: unknown, entry: (item: unknown) => T | undefined): T[] {
  return Array.isArray(value) ? value.flatMap((item) => {
    const read = entry(item);
    return read === undefined ? [] : [read];
  }) : [];
}

export function pageJsonLd(
  page: SitePage,
  fields: SeoFields,
  context: { readonly origin: string; readonly url: string; readonly locale: string; readonly home: boolean },
): readonly JsonLd[] {
  const { origin, locale, home } = context;
  const url = fields.canonical ?? context.url;
  const description = fields.description ?? page.excerpt;
  const image = fields.image === undefined ? {} : { image: fields.image };
  const structured = field(page.seo, 'structured');
  const result: JsonLd[] = [];

  if (fields.type === 'article') {
    const metadata = field(structured, 'article');
    const datePublished = dateOf(field(metadata, 'datePublished'));
    const dateModified = dateOf(field(metadata, 'dateModified'));
    const author = text(field(metadata, 'author'));
    result.push({ ...article({
      headline: page.title, url, ...image,
      ...(datePublished === undefined ? {} : { datePublished }),
      ...(dateModified === undefined ? {} : { dateModified }),
      ...(author === undefined ? {} : { author }),
    }), inLanguage: locale });
  } else if (fields.type === 'product') {
    const metadata = field(structured, 'product');
    const price = text(field(metadata, 'price'));
    const currency = text(field(metadata, 'currency'));
    const offer = price !== undefined && currency !== undefined && /^\\d+(?:\\.\\d+)?$/.test(price) &&
      /^[A-Z]{3}$/.test(currency) ? { price, currency } : {};
    result.push({ ...product({
      name: page.title, ...image, ...offer, ...(description === undefined ? {} : { description }),
    }), url });
  } else {
    result.push({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: page.title,
      url,
      inLanguage: locale,
      description,
    });
  }

  const org = field(structured, 'organization');
  const organizationName = text(field(org, 'name'));
  if (organizationName !== undefined) {
    const logo = urlOf(field(org, 'logo'), origin);
    result.push(organization({
      name: organizationName,
      url: urlOf(field(org, 'url'), origin) ?? origin + '/',
      ...(logo === undefined ? {} : { logo }),
    }));
  }

  const site = field(structured, 'website');
  const websiteName = text(field(site, 'name')) ?? (home ? page.title : undefined);
  if (websiteName !== undefined) result.push(website({ name: websiteName, url: urlOf(field(site, 'url'), origin) ?? origin + '/' }));

  const trail = listOf(field(structured, 'breadcrumbs'), (item) => {
    const name = text(field(item, 'name'));
    const address = urlOf(field(item, 'url'), origin);
    return name === undefined || address === undefined ? undefined : { name, url: address };
  });
  if (trail.length > 0) result.push(breadcrumbs(trail));

  const questions = listOf(field(structured, 'faq'), (item) => {
    const question = text(field(item, 'question'));
    const answer = text(field(item, 'answer'));
    return question === undefined || answer === undefined ? undefined : { question, answer };
  });
  if (questions.length > 0) result.push(faqPage(questions));

  return result;
}
`,
  );
}
