<!--
  BieberKit

  @file        plugins/privacy/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/plugin-privacy.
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

# @bieberkit/plugin-privacy

## 1.2.0

### Patch Changes

- Updated dependencies [a1fb2bb]
- Updated dependencies [1efa345]
- Updated dependencies [ff40d94]
- Updated dependencies [a8d429d]
- Updated dependencies [17f5b46]
- Updated dependencies [e692a8b]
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
- Updated dependencies [4732da8]
- Updated dependencies [38c2462]
- Updated dependencies [a335dae]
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
- Updated dependencies [6e592e4]
- Updated dependencies [21fdcd2]
- Updated dependencies [6266928]
- Updated dependencies [bb75a3a]
  - @bieberkit/http@1.2.0
  - @bieberkit/admin-core@1.2.0
  - @bieberkit/admin-antd@1.2.0
  - @bieberkit/storage@1.2.0
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0
  - @bieberkit/queue@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7b105c0]
- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/admin-antd@1.1.0
  - @bieberkit/data@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/queue@1.1.0
  - @bieberkit/storage@1.1.0
  - @bieberkit/admin-core@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/admin-antd@1.0.0
  - @bieberkit/admin-core@1.0.0
  - @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/http@1.0.0
  - @bieberkit/queue@1.0.0
  - @bieberkit/storage@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [f727da9]
- Updated dependencies [1db2b02]
  - @bieberkit/core@0.7.2
  - @bieberkit/admin-core@0.7.2
  - @bieberkit/admin-antd@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/http@0.7.2
  - @bieberkit/queue@0.7.2
  - @bieberkit/storage@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [99006d9]
  - @bieberkit/http@0.7.1
  - @bieberkit/admin-antd@0.7.1
  - @bieberkit/admin-core@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/queue@0.7.1
  - @bieberkit/storage@0.7.1

## 0.7.0

### Minor Changes

- e93728e: `defineEntity` takes `retention: { after, from, action }` (anonymize or delete the rows older than a period, PDP-04) and `subjectField` (the `pii` field that names the person of a row, PDP-03). An entity that anonymizes gets a column `anonymized_at`, so a project that adds `retention` with `anonymize`, or `subjectField`, to an existing entity needs a migration for it. `@bieberkit/data/orm` gives `anonymizeRecord` and `subjectWhere`, `@bieberkit/data/schema` gives `retentionOf`, `describeRetention` and `cutoffOf`, and the container has a service `entities`. `@bieberkit/plugin-privacy` adds the job `privacy.retention` (every day at 02:23), the entity `privacy.Request` with the routes below `/api/v1/privacy/requests` (make, start, complete, reject; an access request writes a JSON file of the rows of the person, a deletion anonymizes them when it is completed and spares a record under a legal hold), the permissions `privacy.requests.read` and `privacy.requests.manage` and the setting `privacy.request.due-days`. `bieberkit check` prints the rule of each entity in the inventory and reports `BK_PII_NO_RETENTION` for a `pii` field whose entity has none: a warning, or an error with `requireRetention: true` in the options of the privacy plugin. The plugin has an admin screen at `/privacy-requests` (list with due dates and overdue marks, new request, start, complete, reject with a reason, and the details with the file and what the answer left out), in English, Vietnamese and Chinese.

### Patch Changes

- 1ef5ddd: The editor of a page or article has the writing on the left, and publish, language, address and summary on the right. Its toolbar uses one set of icons, stays in view, and a count of words and characters sits under it. `LanguageInput` and `languageName` name a language in the language of the person. Menu entries have icons and show their whole name as a title. The roles screen names every area and wraps its tags, and the settings screen names the groups of documents and privacy.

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
- Updated dependencies [97dc105]
- Updated dependencies [56df728]
- Updated dependencies [ea9e5b5]
- Updated dependencies [6a20dae]
- Updated dependencies [851ac21]
  - @bieberkit/admin-antd@0.7.0
  - @bieberkit/admin-core@0.7.0
  - @bieberkit/core@0.7.0
  - @bieberkit/data@0.7.0
  - @bieberkit/queue@0.7.0
  - @bieberkit/http@0.7.0
  - @bieberkit/storage@0.7.0

## 0.6.1

### Patch Changes

- @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1
  - @bieberkit/http@0.6.1

## 0.6.0

### Minor Changes

- 302267c: Add optional-script consent to generated public sites and store decisions in the privacy plugin. Analytics and marketing choices are independent and can be withdrawn. Configure script URLs in `apps/site/src/optional-scripts.ts`.

### Patch Changes

- Updated dependencies [b27ba2d]
- Updated dependencies [d69343e]
- Updated dependencies [4958f26]
- Updated dependencies [6bf1a53]
- Updated dependencies [594f5db]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
- Updated dependencies [a9ecbb2]
- Updated dependencies [9ee9a18]
- Updated dependencies [8b309a4]
  - @bieberkit/http@0.6.0
  - @bieberkit/core@0.6.0
  - @bieberkit/data@0.6.0
