<!--
  BieberKit

  @file        packages/site-kit/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/site-kit.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm changeset version (license header normalized)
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

# @bieberkit/site-kit

## 1.2.0

### Patch Changes

- @bieberkit/content@1.2.0

## 1.1.0

### Patch Changes

- @bieberkit/content@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/content@1.0.0

## 0.7.2

### Patch Changes

- @bieberkit/content@0.7.2

## 0.7.1

### Patch Changes

- @bieberkit/content@0.7.1

## 0.7.0

### Patch Changes

- @bieberkit/content@0.7.0

## 0.6.1

### Patch Changes

- @bieberkit/content@0.6.1

## 0.6.0

### Minor Changes

- fd7800b: Serve robots.txt and send noindex when the generated public site disables indexing. Allow robotsTxt to omit a sitemap URL.

### Patch Changes

- dc55f67: Keep slugs valid when the length limit falls inside a Unicode character. This prevents a URL encoding error when publishing a page with a long title.

- Updated dependencies [2b2bd1c]
- Updated dependencies [f8dcdec]
  - @bieberkit/content@0.6.0

## 0.5.0

### Minor Changes

- 6c78e87: Image variants (SEO-08, ADR 0043).

  - Set `MEDIA_IMAGE_WIDTHS` and add `sharp` to the server: the worker copies each uploaded PNG, JPEG, WebP or AVIF in the widths that are narrower than it. `GET /api/v1/media/media/:id/url?width=` serves a copy that was made.
  - A media file has `width`, `height` and `variants`.
  - `@bieberkit/storage` has the `ImageTransformer` contract and the adapter `@bieberkit/storage/images-sharp`; `sharp` is an optional peer.
  - `@bieberkit/site-kit` has `responsiveImage()` for `srcset`, `width`, `height` and lazy loading.

  **Upgrading:** `bk_media` has three new nullable columns. Run `bieberkit migrate:make` and `bieberkit migrate`.

- d80a152: What a public site needs beside its components: `seoHead()`, `alternates()` (hreflang), the JSON-LD helpers with `jsonLdText()`, `slugify()` and `uniqueSlug()`, `sitemap()`, `sitemapIndex()`, `robotsTxt()`, `pageCacheHeaders()` (SITE-18) and the preview tokens `previewToken()` and `readPreviewToken()` (SEO-01 to SEO-05, SITE-05).

### Patch Changes

- @bieberkit/content@0.5.0

## 0.4.1

### Patch Changes

- @bieberkit/content@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies [e9e15e8]
  - @bieberkit/content@0.4.0

## 0.3.0

### Patch Changes

- @bieberkit/content@0.3.0

## 0.2.0

### Patch Changes

- @bieberkit/content@0.2.0
