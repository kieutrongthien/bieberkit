<!--
  BieberKit

  @file        packages/site-kit/api/index.api.md
  @description API report of @bieberkit/site-kit: its public surface, checked in CI and reviewed in pull requests.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm api:update
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# API report: @bieberkit/site-kit

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
interface PageFacts {
  readonly title: string;
  readonly excerpt?: string;
  readonly url: string;
}
interface SeoFields {
  readonly title?: string;
  readonly description?: string;
  readonly canonical?: string;
  readonly image?: string;
  readonly type?: "website" | "article" | "product";
  readonly robots?: "index" | "noindex";
}
type MetaTag = {
  readonly title: string;
} | {
  readonly name: string;
  readonly content: string;
} | {
  readonly property: string;
  readonly content: string;
};
interface LinkTag {
  readonly rel: string;
  readonly href: string;
  readonly hrefLang?: string;
}
interface Head {
  readonly meta: readonly MetaTag[];
  readonly links: readonly LinkTag[];
}
export declare function seoHead(page: PageFacts, fields?: SeoFields, options?: {
  readonly indexable?: boolean;
}): Head;
interface Alternates {
  readonly base: string;
  readonly locales: readonly string[];
  readonly defaultLocale: string;
  readonly paths: Readonly<Record<string, string>>;
}
export declare function alternates(input: Alternates): readonly LinkTag[];
type JsonLd = Readonly<Record<string, unknown>>;
export declare const organization: (input: {
  name: string;
  url: string;
  logo?: string;
}) => JsonLd;
export declare const website: (input: {
  name: string;
  url: string;
}) => JsonLd;
export declare const article: (input: {
  headline: string;
  url: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  author?: string;
}) => JsonLd;
export declare const product: (input: {
  name: string;
  description?: string;
  image?: string;
  price?: string;
  currency?: string;
}) => JsonLd;
export declare const breadcrumbs: (trail: readonly {
  name: string;
  url: string;
}[]) => JsonLd;
export declare const faqPage: (entries: readonly {
  question: string;
  answer: string;
}[]) => JsonLd;
export declare const jsonLdText: (data: JsonLd) => string;
export declare function slugify(title: string, maxLength?: number): string;
export declare function uniqueSlug(slug: string, taken: Iterable<string>): string;
interface SitemapEntry {
  readonly loc: string;
  readonly lastmod?: string;
}
export declare const sitemap: (entries: readonly SitemapEntry[]) => string;
export declare const sitemapIndex: (files: readonly SitemapEntry[]) => string;
export declare const robotsTxt: (input: {
  readonly production: boolean;
  readonly sitemap: string;
}) => string;
interface Picture {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly variants: readonly {
    readonly url: string;
    readonly width: number;
  }[];
}
interface ImageAttributes {
  readonly src: string;
  readonly srcSet?: string;
  readonly sizes?: string;
  readonly width: number;
  readonly height: number;
  readonly loading: "lazy" | "eager";
  readonly fetchPriority?: "high";
  readonly decoding: "async";
}
export declare function responsiveImage(picture: Picture, options?: {
  readonly sizes?: string;
  readonly aboveTheFold?: boolean;
}): ImageAttributes;
interface RenderedPage {
  readonly sessionRead: boolean;
  readonly setsCookie: boolean;
  readonly preview?: boolean;
  readonly sMaxAge?: number;
  readonly staleWhileRevalidate?: number;
}
export declare function pageCacheHeaders(page: RenderedPage): Readonly<Record<string, string>>;
interface PreviewSubject {
  readonly entity: string;
  readonly id: string;
  readonly locale?: string;
}
export declare function previewToken(input: {
  readonly secret: string;
  readonly subject: PreviewSubject;
  readonly ttlSeconds?: number;
  readonly now?: () => number;
}): Promise<string>;
export declare function readPreviewToken(input: {
  readonly secret: string;
  readonly token: string;
  readonly now?: () => number;
}): Promise<PreviewSubject | undefined>;
export declare const packageName = "@bieberkit/site-kit";
export type { Alternates, Head, ImageAttributes, JsonLd, LinkTag, MetaTag, PageFacts, Picture, PreviewSubject, RenderedPage, SeoFields, SitemapEntry };
```
