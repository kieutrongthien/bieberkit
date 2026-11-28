/**
 * BieberKit
 *
 * @file        packages/site-kit/src/seo.test.ts
 * @description Tests of the head of a page, the alternates of its languages and the JSON-LD (SEO-01, SEO-02, SEO-04).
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

import { describe, expect, it } from 'vitest';
import {
  alternates,
  breadcrumbs,
  faqPage,
  jsonLdText,
  article,
  organization,
  product,
  website,
  seoHead,
} from './index.ts';

const page = { title: 'Fallback title', excerpt: 'A short excerpt', url: 'https://x.example/en/about' };

describe('SEO-01 the head of a page', () => {
  it('SEO-01 takes the fields of seo, and falls back to the title and excerpt of the entity', () => {
    const head = seoHead(page, { title: 'SEO title', image: 'https://x.example/a.png' });
    expect(head.meta).toEqual([
      { title: 'SEO title' },
      { name: 'description', content: 'A short excerpt' },
      { name: 'robots', content: 'index, follow' },
      { property: 'og:title', content: 'SEO title' },
      { property: 'og:description', content: 'A short excerpt' },
      { property: 'og:url', content: 'https://x.example/en/about' },
      { property: 'og:type', content: 'website' },
      { property: 'og:image', content: 'https://x.example/a.png' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: 'SEO title' },
      { name: 'twitter:description', content: 'A short excerpt' },
      { name: 'twitter:image', content: 'https://x.example/a.png' },
    ]);
    expect(head.links).toEqual([{ rel: 'canonical', href: 'https://x.example/en/about' }]);
  });

  it('SEO-01 takes a canonical and robots of its own, and says noindex where nothing is indexed', () => {
    const head = seoHead(page, { canonical: 'https://x.example/en/company', robots: 'noindex' });
    expect(head.links).toEqual([{ rel: 'canonical', href: 'https://x.example/en/company' }]);
    expect(head.meta).toContainEqual({ name: 'robots', content: 'noindex' });
    expect(seoHead(page, {}, { indexable: false }).meta).toContainEqual({
      name: 'robots',
      content: 'noindex, nofollow',
    });
    expect(head.meta).toContainEqual({ name: 'twitter:card', content: 'summary' });
  });
});

describe('SEO-02 the languages of a page', () => {
  it('SEO-02 links every alternate and x-default, by a prefix of the path', () => {
    expect(
      alternates({
        base: 'https://x.example',
        locales: ['en', 'vi'],
        defaultLocale: 'en',
        paths: { en: 'about', vi: 've-chung-toi' },
      }),
    ).toEqual([
      { rel: 'alternate', hrefLang: 'en', href: 'https://x.example/en/about' },
      { rel: 'alternate', hrefLang: 'vi', href: 'https://x.example/vi/ve-chung-toi' },
      { rel: 'alternate', hrefLang: 'x-default', href: 'https://x.example/en/about' },
    ]);
  });

  it('SEO-02 leaves out a language that has no page, and writes the home page as the prefix alone', () => {
    expect(
      alternates({
        base: 'https://x.example/',
        locales: ['en', 'vi', 'zh'],
        defaultLocale: 'en',
        paths: { en: '', vi: '' },
      }),
    ).toEqual([
      { rel: 'alternate', hrefLang: 'en', href: 'https://x.example/en' },
      { rel: 'alternate', hrefLang: 'vi', href: 'https://x.example/vi' },
      { rel: 'alternate', hrefLang: 'x-default', href: 'https://x.example/en' },
    ]);
  });
});

describe('SEO-04 JSON-LD', () => {
  it('SEO-04 writes the kinds of the requirement', () => {
    expect(organization({ name: 'Acme', url: 'https://x.example' })['@type']).toBe('Organization');
    expect(website({ name: 'Acme', url: 'https://x.example' })['@type']).toBe('WebSite');
    expect(article({ headline: 'H', url: 'https://x.example/a', datePublished: '2026-01-01' })).toMatchObject({
      '@type': 'Article',
      headline: 'H',
      datePublished: '2026-01-01',
    });
    expect(product({ name: 'P', price: '10.00', currency: 'USD' })).toMatchObject({
      '@type': 'Product',
      offers: { '@type': 'Offer', price: '10.00', priceCurrency: 'USD' },
    });
    expect(breadcrumbs([{ name: 'Home', url: 'https://x.example' }])['itemListElement']).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://x.example' },
    ]);
    expect(faqPage([{ question: 'Q', answer: 'A' }])['mainEntity']).toEqual([
      { '@type': 'Question', name: 'Q', acceptedAnswer: { '@type': 'Answer', text: 'A' } },
    ]);
  });

  it('CNT-03 never ends the script that holds it', () => {
    const text = jsonLdText(article({ headline: '</script><script>alert(1)</script>', url: 'https://x.example' }));
    expect(text).not.toContain('</script>');
    expect(text).not.toContain('<');
    expect(JSON.parse(text).headline).toBe('</script><script>alert(1)</script>');
  });
});
