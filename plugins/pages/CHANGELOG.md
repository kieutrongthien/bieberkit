<!--
  BieberKit

  @file        plugins/pages/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/plugin-pages.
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

# @bieberkit/plugin-pages

## 1.2.0

### Patch Changes

- Updated dependencies [a1fb2bb]
- Updated dependencies [1efa345]
- Updated dependencies [ff40d94]
- Updated dependencies [a8d429d]
- Updated dependencies [17f5b46]
- Updated dependencies [7235f5f]
- Updated dependencies [05adaf5]
- Updated dependencies [5d4fafa]
- Updated dependencies [9785c73]
- Updated dependencies [7b8d864]
- Updated dependencies [439fa00]
- Updated dependencies [23b8f4d]
- Updated dependencies [49ddcc2]
- Updated dependencies [2a77760]
- Updated dependencies [4b08e5e]
- Updated dependencies [6e4ac5b]
- Updated dependencies [b0e8364]
- Updated dependencies [b817333]
- Updated dependencies [e352e8c]
- Updated dependencies [38c2462]
- Updated dependencies [53399cd]
- Updated dependencies [16b1d49]
- Updated dependencies [2b0b1c1]
- Updated dependencies [e7b6be5]
- Updated dependencies [f6eb111]
- Updated dependencies [2b15f3a]
- Updated dependencies [b28de5a]
- Updated dependencies [b703703]
- Updated dependencies [467167c]
- Updated dependencies [b2f4f76]
- Updated dependencies [21fdcd2]
- Updated dependencies [6266928]
- Updated dependencies [bb75a3a]
  - @bieberkit/http@1.2.0
  - @bieberkit/admin-core@1.2.0
  - @bieberkit/admin-antd@1.2.0
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0
  - @bieberkit/plugin-redirects@1.2.0
  - @bieberkit/content@1.2.0
  - @bieberkit/site-kit@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7b105c0]
- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/admin-antd@1.1.0
  - @bieberkit/data@1.1.0
  - @bieberkit/plugin-redirects@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/admin-core@1.1.0
  - @bieberkit/content@1.1.0
  - @bieberkit/core@1.1.0
  - @bieberkit/site-kit@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/admin-antd@1.0.0
  - @bieberkit/admin-core@1.0.0
  - @bieberkit/content@1.0.0
  - @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/http@1.0.0
  - @bieberkit/site-kit@1.0.0
  - @bieberkit/plugin-redirects@1.0.0

## 0.7.2

### Patch Changes

- f727da9: A publication can only be written, previewed and published in a language that the site serves (`locales.supported`). Before, an editor could add any language, such as `vi` on a project that serves only `en`, and the preview answered "Preview unavailable" and the public address answered "not found". The framework gets a `locales` service, the pages plugin refuses another language with `PUBLICATION_LOCALE_UNSUPPORTED` and lists the right ones at `GET /api/v1/pages/locales`, and its editor offers only those. A project that serves more languages adds them to `locales.supported` in `bieberkit.config.ts` and to `apps/site/src/locales.ts`.
- Updated dependencies [f727da9]
- Updated dependencies [1db2b02]
  - @bieberkit/core@0.7.2
  - @bieberkit/admin-core@0.7.2
  - @bieberkit/admin-antd@0.7.2
  - @bieberkit/content@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/http@0.7.2
  - @bieberkit/plugin-redirects@0.7.2
  - @bieberkit/site-kit@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [99006d9]
  - @bieberkit/http@0.7.1
  - @bieberkit/plugin-redirects@0.7.1
  - @bieberkit/admin-antd@0.7.1
  - @bieberkit/admin-core@0.7.1
  - @bieberkit/content@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/site-kit@0.7.1

## 0.7.0

### Minor Changes

- 2f93757: The editor of a publication saves a valid change about two and a half seconds after the last key, says whether the work is saved, and has a switch for it that the browser keeps. A block of an image has a button that opens the media library, with a search and thumbnails of the public pictures, and puts the address of the one chosen in the block. `ContentEditor` takes an optional `imagePicker`; the pages plugin gives it to a person who may read the media library.

- 1ef5ddd: The editor of a page or article has the writing on the left, and publish, language, address and summary on the right. Its toolbar uses one set of icons, stays in view, and a count of words and characters sits under it. `LanguageInput` and `languageName` name a language in the language of the person. Menu entries have icons and show their whole name as a title. The roles screen names every area and wraps its tags, and the settings screen names the groups of documents and privacy.

### Patch Changes

- 455bfe0: The blocks of a document (image, gallery, video, call to action) are drawn in a frame with a bar that names them and an Edit button, in place of a small `edit` under them. The dialogs of the blocks put a label over each field with room between them, say what the alternative text is for, and show the picture of an address. The paragraphs, quotes and blocks share one left edge. The preview is an icon that keeps its place at the end of the first line of the toolbar. The list of the blocks to insert is as wide as its names. The frame of the writing surface turns to the colour of the brand and keeps its rounded corners. The line at the switch of the automatic save does not repeat what the bar at the bottom or the message of the save says. The dialog that chooses a picture explains what it lists, and shows no paging when there is one page.

- Updated dependencies [62533dc]
- Updated dependencies [62533dc]
- Updated dependencies [2f93757]
- Updated dependencies [04b74cc]
- Updated dependencies [1ef5ddd]
- Updated dependencies [455bfe0]
- Updated dependencies [0bdd68e]
- Updated dependencies [0e54351]
- Updated dependencies [000f0d9]
- Updated dependencies [f3c55fb]
- Updated dependencies [601a1ad]
- Updated dependencies [3e3f8d5]
- Updated dependencies [c0d50a0]
- Updated dependencies [219af6a]
- Updated dependencies [e3472ad]
- Updated dependencies [2484d8e]
- Updated dependencies [7b23a56]
- Updated dependencies [156fd37]
- Updated dependencies [1477a26]
- Updated dependencies [0383e04]
- Updated dependencies [e93728e]
- Updated dependencies [6a20dae]
  - @bieberkit/admin-antd@0.7.0
  - @bieberkit/admin-core@0.7.0
  - @bieberkit/plugin-redirects@0.7.0
  - @bieberkit/core@0.7.0
  - @bieberkit/data@0.7.0
  - @bieberkit/http@0.7.0
  - @bieberkit/content@0.7.0
  - @bieberkit/site-kit@0.7.0

## 0.6.1

### Patch Changes

- e108e37: Search and filter publications by content language and kind. Open an editor that preserves list filters, remembers local drafts, and confirms publishing with the selected title and language. The publication API now returns localized summaries and the server-provided public address after publishing.

- c0ffb20: Use the shared admin page, responsive list, form sections and unsaved-change protection throughout taxonomy, menus, search metadata, redirects and public comments. Choose SEO metadata from published content, keep menu languages separate, and show named confirmations and actionable errors.

  Existing projects should rebuild their admin. No data migration is required.

- Updated dependencies [cee6dab]
- Updated dependencies [e108e37]
- Updated dependencies [c0ffb20]
  - @bieberkit/admin-antd@0.6.1
  - @bieberkit/admin-core@0.6.1
  - @bieberkit/plugin-redirects@0.6.1
  - @bieberkit/content@0.6.1
  - @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1
  - @bieberkit/http@0.6.1
  - @bieberkit/site-kit@0.6.1

## 0.6.0

### Minor Changes

- f8dcdec: Add `--template cms` with localized pages and articles, categories, tags, menus, SEO, redirects and a public theme. The public site is enabled by default. Use `--no-site` for an API and admin project.

  After creating a CMS project, run `pnpm exec bieberkit migrate:make`, `pnpm exec bieberkit migrate` and `pnpm exec bieberkit db:seed` to publish the starter homepage and article and add the main menu. Rerunning the seed preserves existing editorial content.

- f8dcdec: Register plugin content blocks through `definePlugin` using the types from `@bieberkit/content/plugin`. Use the plugin's short name as the block namespace and export the same `blocks` from a browser-safe `./content` package entry. The server validates publication writes and exposes framework-free HTML rendering through `services.content`.

  New projects wire the portable blocks into admin previews and server rendering. To use plugin blocks in an existing project, add `bieberkitContent()` from `bieberkit/content-vite` to its admin and site Vite configs. Copy the `virtual:bieberkit/content-blocks` type declaration from the new scaffold, then import `blocks` and pass it as `contentBlocks` to `startAdmin` and as `blocks` to the site's `createContent`.

- 41d3311: Publish localized pages and articles from the admin. Draft changes stay private until published, and a signed preview link can open a draft. New site projects include publication snapshots, distinct localized slugs, permanent redirects on renames and per-type sitemap listings.

- 531fba5: Stream the article shell before related articles and public comments are ready. Publication editors can manage comments for an article locale, and generated articles load no Start client bundle when they have no interactive features.

### Patch Changes

- Updated dependencies [b87af44]
- Updated dependencies [2b2bd1c]
- Updated dependencies [b27ba2d]
- Updated dependencies [d69343e]
- Updated dependencies [f8dcdec]
- Updated dependencies [4958f26]
- Updated dependencies [6bf1a53]
- Updated dependencies [594f5db]
- Updated dependencies [41d3311]
- Updated dependencies [d45cc96]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
- Updated dependencies [a9ecbb2]
- Updated dependencies [dc55f67]
- Updated dependencies [fd7800b]
- Updated dependencies [9ee9a18]
- Updated dependencies [8b309a4]
  - @bieberkit/admin-antd@0.6.0
  - @bieberkit/admin-core@0.6.0
  - @bieberkit/content@0.6.0
  - @bieberkit/http@0.6.0
  - @bieberkit/core@0.6.0
  - @bieberkit/plugin-redirects@0.6.0
  - @bieberkit/site-kit@0.6.0
  - @bieberkit/data@0.6.0
