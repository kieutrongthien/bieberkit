<!--
  BieberKit

  @file        plugins/seo/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/plugin-seo.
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

# @bieberkit/plugin-seo

## 0.6.1

### Patch Changes

- c0ffb20: Use the shared admin page, responsive list, form sections and unsaved-change protection throughout taxonomy, menus, search metadata, redirects and public comments. Choose SEO metadata from published content, keep menu languages separate, and show named confirmations and actionable errors.

  Existing projects should rebuild their admin. No data migration is required.

- Updated dependencies [cee6dab]
- Updated dependencies [e108e37]
- Updated dependencies [e108e37]
- Updated dependencies [c0ffb20]
  - @bieberkit/admin-antd@0.6.1
  - @bieberkit/admin-core@0.6.1
  - @bieberkit/plugin-pages@0.6.1
  - @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1
  - @bieberkit/http@0.6.1

## 0.6.0

### Minor Changes

- f8dcdec: Add `--template cms` with localized pages and articles, categories, tags, menus, SEO, redirects and a public theme. The public site is enabled by default. Use `--no-site` for an API and admin project.

  After creating a CMS project, run `pnpm exec bieberkit migrate:make`, `pnpm exec bieberkit migrate` and `pnpm exec bieberkit db:seed` to publish the starter homepage and article and add the main menu. Rerunning the seed preserves existing editorial content.

### Patch Changes

- Updated dependencies [f8dcdec]
- Updated dependencies [b87af44]
- Updated dependencies [2b2bd1c]
- Updated dependencies [b27ba2d]
- Updated dependencies [d69343e]
- Updated dependencies [f8dcdec]
- Updated dependencies [4958f26]
- Updated dependencies [6bf1a53]
- Updated dependencies [594f5db]
- Updated dependencies [41d3311]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
- Updated dependencies [a9ecbb2]
- Updated dependencies [531fba5]
- Updated dependencies [9ee9a18]
- Updated dependencies [8b309a4]
  - @bieberkit/plugin-pages@0.6.0
  - @bieberkit/admin-antd@0.6.0
  - @bieberkit/admin-core@0.6.0
  - @bieberkit/http@0.6.0
  - @bieberkit/core@0.6.0
  - @bieberkit/data@0.6.0
