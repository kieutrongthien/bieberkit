<!--
  BieberKit

  @file        plugins/workflows/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/plugin-workflows.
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

# @bieberkit/plugin-workflows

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
  - @bieberkit/workflows@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7b105c0]
- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/admin-antd@1.1.0
  - @bieberkit/data@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/workflows@1.1.0
  - @bieberkit/admin-core@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/admin-antd@1.0.0
  - @bieberkit/admin-core@1.0.0
  - @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/http@1.0.0
  - @bieberkit/workflows@1.0.0

## 0.7.2

### Patch Changes

- 2344346: A step runs once at a time. A worker takes a step with a lease before it runs it (`wake_at`, the time of a try and 30 seconds), so a second worker, a duplicate job or the sweep leaves it alone; before, two of them could run the same step together and only one result was saved. After a crash, or a try that outlives its lease, the sweep gives the run again and the step runs again, so a step must still be idempotent (`idempotencyKey`). A step has `timeoutMs` (1 ms to 1 hour, 5 minutes unless it says): a try that takes longer fails as a try, and `ctx.signal` is aborted so that a call that can be cancelled is. The admin does not show the lease of a run that is on its first try as its next try. No migration.
- Updated dependencies [f727da9]
- Updated dependencies [1db2b02]
- Updated dependencies [2344346]
  - @bieberkit/core@0.7.2
  - @bieberkit/admin-core@0.7.2
  - @bieberkit/admin-antd@0.7.2
  - @bieberkit/workflows@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/http@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [99006d9]
- Updated dependencies [57df08c]
- Updated dependencies [05d4993]
  - @bieberkit/http@0.7.1
  - @bieberkit/workflows@0.7.1
  - @bieberkit/admin-antd@0.7.1
  - @bieberkit/admin-core@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1

## 0.7.0

### Minor Changes

- 1f67991: `@bieberkit/plugin-workflows` shows the runs of the workflows in the admin (WF-06, ADR 0063): the routes `GET /api/v1/workflows/runs[/:id]`, `POST .../:id/retry` and `POST .../:id/cancel`, the permissions `workflows.read` and `workflows.manage`, and the screen at `/workflows` with a filter by status, the history of every try of a run, and the retry and cancel actions. A run is shown without its input and its outputs.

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
- Updated dependencies [6a20dae]
- Updated dependencies [40dc40a]
  - @bieberkit/admin-antd@0.7.0
  - @bieberkit/admin-core@0.7.0
  - @bieberkit/core@0.7.0
  - @bieberkit/data@0.7.0
  - @bieberkit/http@0.7.0
  - @bieberkit/workflows@0.7.0
