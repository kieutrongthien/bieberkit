<!--
  BieberKit

  @file        packages/content/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/content.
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

# @bieberkit/content

## 1.2.0

### Patch Changes

- Updated dependencies [b0e8364]
  - @bieberkit/core@1.2.0

## 1.1.0

### Patch Changes

- @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/core@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [f727da9]
  - @bieberkit/core@0.7.2

## 0.7.1

### Patch Changes

- @bieberkit/core@0.7.1

## 0.7.0

### Patch Changes

- Updated dependencies [0e54351]
- Updated dependencies [f3c55fb]
- Updated dependencies [156fd37]
  - @bieberkit/core@0.7.0

## 0.6.1

### Patch Changes

- @bieberkit/core@0.6.1

## 0.6.0

### Minor Changes

- 2b2bd1c: Add a lazy Tiptap editor to the Ant Design admin. Use `f.custom(contentFieldOptions())` for versioned block JSON in an entity. The admin preview uses the shared public content renderer.

- f8dcdec: Register plugin content blocks through `definePlugin` using the types from `@bieberkit/content/plugin`. Use the plugin's short name as the block namespace and export the same `blocks` from a browser-safe `./content` package entry. The server validates publication writes and exposes framework-free HTML rendering through `services.content`.

  New projects wire the portable blocks into admin previews and server rendering. To use plugin blocks in an existing project, add `bieberkitContent()` from `bieberkit/content-vite` to its admin and site Vite configs. Copy the `virtual:bieberkit/content-blocks` type declaration from the new scaffold, then import `blocks` and pass it as `contentBlocks` to `startAdmin` and as `blocks` to the site's `createContent`.

### Patch Changes

- Updated dependencies [4958f26]
- Updated dependencies [594f5db]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
  - @bieberkit/core@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [a7b0273]
- Updated dependencies [2eec295]
- Updated dependencies [b221f35]
- Updated dependencies [5f16191]
- Updated dependencies [e7372de]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
  - @bieberkit/core@0.5.0

## 0.4.1

### Patch Changes

- @bieberkit/core@0.4.1

## 0.4.0

### Minor Changes

- e9e15e8: `@bieberkit/content` has its first API (CNT-01 to CNT-03, CNT-05, ADR 0038): rich content as `{ version: 1, blocks }`, checked by `parse`, drawn as HTML by `html` and as React elements by `renderContent` of `@bieberkit/content/react`, with an allowlist for links, images, videos and the blocks that `defineBlock` adds. `@bieberkit/core` has the subpath `@bieberkit/core/errors`, which a browser bundle can import.

### Patch Changes

- Updated dependencies [e9e15e8]
  - @bieberkit/core@0.4.0

## 0.3.0

No changes in this release.

## 0.2.0

No changes in this release.
