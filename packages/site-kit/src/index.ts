/**
 * BieberKit
 *
 * @file        packages/site-kit/src/index.ts
 * @description Public entry point of @bieberkit/site-kit.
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

// Public API of @bieberkit/site-kit: what a public site needs beside its components.

export {
  alternates,
  article,
  breadcrumbs,
  faqPage,
  jsonLdText,
  organization,
  product,
  seoHead,
  website,
} from './seo.ts';
export type { Alternates, Head, JsonLd, LinkTag, MetaTag, PageFacts, SeoFields } from './seo.ts';
export { slugify, uniqueSlug } from './slug.ts';
export { robotsTxt, sitemap, sitemapIndex } from './sitemap.ts';
export type { SitemapEntry } from './sitemap.ts';
export { responsiveImage } from './image.ts';
export type { ImageAttributes, Picture } from './image.ts';
export { pageCacheHeaders } from './cache.ts';
export type { RenderedPage } from './cache.ts';
export { previewToken, readPreviewToken } from './preview.ts';
export type { PreviewSubject } from './preview.ts';

/** npm name of this package. */
export const packageName = '@bieberkit/site-kit';
