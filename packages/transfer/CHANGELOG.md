<!--
  BieberKit

  @file        packages/transfer/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/transfer.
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

# @bieberkit/transfer

## 1.2.0

### Patch Changes

- 38c2462: A list that is sorted by a long text goes on to its next page: a cursor may be 8,192 characters (`MAX_CURSOR_LENGTH`) in the place of 1,024 (DATA-11). Before, some 250 letters with Vietnamese marks were enough for a 500. A text that is longer still is a 400 `DATA_CURSOR_INVALID` that says to sort by a shorter field, and a page that is asked for by its number works.
- bb75a3a: A job that passes its `timeoutMs` is told to stop (Q-16, ADR 0071). Before, it went on while its retry started. The handler gets `context.signal`, which is aborted at the timeout, and the next delivery waits until the handler has ended, at most 10 seconds. `http.fetch` takes a `signal`. A bulk call, an export and the delivery of a webhook listen to it: a bulk call that runs out of time now changes no row. A handler needs no change; a test that builds a `JobContext` by hand has to add a `signal`.
- Updated dependencies [a1fb2bb]
- Updated dependencies [ff40d94]
- Updated dependencies [a8d429d]
- Updated dependencies [17f5b46]
- Updated dependencies [e692a8b]
- Updated dependencies [05adaf5]
- Updated dependencies [439fa00]
- Updated dependencies [2a77760]
- Updated dependencies [4b08e5e]
- Updated dependencies [6e4ac5b]
- Updated dependencies [b0e8364]
- Updated dependencies [4732da8]
- Updated dependencies [38c2462]
- Updated dependencies [a335dae]
- Updated dependencies [53399cd]
- Updated dependencies [16b1d49]
- Updated dependencies [2b0b1c1]
- Updated dependencies [2b15f3a]
- Updated dependencies [b703703]
- Updated dependencies [467167c]
- Updated dependencies [6e592e4]
- Updated dependencies [21fdcd2]
- Updated dependencies [6266928]
- Updated dependencies [bb75a3a]
  - @bieberkit/http@1.2.0
  - @bieberkit/storage@1.2.0
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0
  - @bieberkit/queue@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/data@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/queue@1.1.0
  - @bieberkit/storage@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/http@1.0.0
  - @bieberkit/queue@1.0.0
  - @bieberkit/storage@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [f727da9]
  - @bieberkit/core@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/http@0.7.2
  - @bieberkit/queue@0.7.2
  - @bieberkit/storage@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [99006d9]
  - @bieberkit/http@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/queue@0.7.1
  - @bieberkit/storage@0.7.1

## 0.7.0

### Patch Changes

- 601a1ad: Move MikroORM from 7.2.9 to 7.2.13, with `kysely` 0.29.9 and `better-sqlite3` 13.2.0 that it depends on. A project that pins `@mikro-orm/*`, `kysely` or `better-sqlite3` itself must use the same versions, so that there is one copy of each.

  Add the rule `shadow-writes` to `bieberkit check`: a native write (`nativeUpdate`, `nativeInsert`, `insert`, `insertMany`) that sets a compared field and leaves its shadow column out is `BK_DATA_SHADOW_NATIVE_WRITE`, an error (DATA-21). Use `bulkInsert` and `bulkUpdate`, or a `bieberkit-ignore` comment with the reason. A project whose code has such a call now fails `bieberkit check` until it is fixed.

  Run the server image of a new project on `dhi.io/node:26`, pinned by digest, as user 1000 and with no shell (SEC-18). The folders of the volumes are now made in the build stage and copied with their owner, and the Dockerfile no longer fails on a project that has no `migrations/` folder yet. The SQLite `compose.prod.yaml` mounts its data volume at `/app/data` again: it was read as one volume at `/app/storage - data`. A project that exists must copy the new `Dockerfile` and fix the `volumes` of `x-app` in its `compose.prod.yaml`, as `create-bieberkit` writes them now.

- Updated dependencies [0e54351]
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
  - @bieberkit/queue@0.6.1
  - @bieberkit/storage@0.6.1

## 0.6.0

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
  - @bieberkit/queue@0.6.0
  - @bieberkit/storage@0.6.0

## 0.5.0

### Minor Changes

- 692b8de: The export of the admin is made by the server (IO-01, IO-05, UI-40). **Export** on the people and on every generic list opens a box: the chosen rows or all that match the filters, Excel or CSV. The worker makes the file and the browser saves it; the box says why when there is none, and closing it cancels an export that waits. The file holds every column that the person may read, with headers in the language of the admin, so `POST /api/v1/transfers/exports` takes `language`. The CSV that the browser made from the pages of a list, at most 10,000 rows and with no entry in the audit log, is gone. `@bieberkit/admin-core` adds `askExport`, `readExport`, `cancelExport`, `exportProblem`, `pollDelay` and `MOST_CHOSEN`; a plugin screen shows `<ExportButton definition="…" query={…} chosen={…} />` of `@bieberkit/admin-antd`. The messages `list.export`, `list.exportTruncated` and `list.exportError` are gone.

  **A project that exists** needs a running worker for an export, as it does for its other jobs.

- b92dab3: Exports of data with the rules of the API (IO-01, IO-04, IO-05, ADR 0045). Every entity with `api.list`, and the people of the `users` plugin, can be exported to CSV or XLSX: `POST /api/v1/transfers/exports` takes the query of a list, a job of the worker makes the file as the person who asked, with the rights that they have then, and the state and a signed link of 5 minutes are read at `/api/v1/transfers/:id`. A transfer is its owner's alone, the audit log records it without any value, and the file is removed after `TRANSFER_RETENTION_HOURS` (24). `TRANSFER_MAX_ROWS` (50,000) limits one export. A module declares another kind of data with `defineTransfer` and `transfers`. XLSX is written and read by `createXlsx` of `@bieberkit/transfer/xlsx`, on a thread with its own memory; reading needs the package `read-excel-file`, an optional peer. `@bieberkit/http` exports `permissionOf`.

  **A project that exists** gets the table `bk_transfers` from the migrate role at its next deploy.

- bfcc1db: Imports of CSV and XLSX with the rules of the API (IO-02, IO-03, IO-05). Every entity with `api.create` can be imported: a signed upload, a suggested mapping, a dry run of every row that leaves nothing behind, then the run of the rows that passed, with a file of the failed ones. With `importKey` a record that exists is skipped, overwritten or refused. The jobs run as the person who asked and ask their rights again as they go; a transfer is its owner's alone. `TRANSFER_MAX_FILE_MB` (10) limits a file. A module declares the import of another kind of data with `defineTransfer({ ..., import })`. `createTestApp` takes `transfers` for the limits of a test.

  **A project that exists** gets the tables `bk_transfer_imports` and `bk_transfer_problems` from the migrate role at its next deploy, and adds `read-excel-file` to `apps/server` to import XLSX.

- 9920490: The limits of imports and exports are settings of the group `transfer`: the most rows, the largest file of an import and how long the files are kept. `TRANSFER_MAX_ROWS`, `TRANSFER_MAX_FILE_MB` and `TRANSFER_RETENTION_HOURS` hold until an administrator stores a value, so a project that exists changes nothing. `createTransfers` takes each limit as a number or as a function that is asked at each use, and `transferLimits(reader)` gives the three from the settings.

### Patch Changes

- 562c0e7: Why a row of an import failed is said in the language of the admin: English, Vietnamese or Chinese, in the list of problems and in the file of the failed rows, which also names the columns in that language. The admin sends its language with the check of a file (`POST /api/v1/transfers/imports/:id/check` takes `language`). The answers of the API are otherwise unchanged, and stay in English.

  - A transfer of your own says its refusals with `import.messages`, by language and by the code of the error. Without a sentence, a refusal keeps its own words.
  - `ValidationIssue` has `params`, the values of the rule that failed, and `ValidationFailed` keeps its `issues` on the server.

  Nothing to change in a project that exists. If a test of yours compares the issues of a validator exactly, they now have `params`.

- a8208cf: A date and time with an offset, such as 2026-03-09T08:30:00+07:00, is imported. It was refused, although the sentence of a bad value asked for that form: the entity takes an instant in UTC, and the offset is now applied before it is checked.
- Updated dependencies [d20625f]
- Updated dependencies [a7b0273]
- Updated dependencies [e391d7e]
- Updated dependencies [ecc1d57]
- Updated dependencies [6c78e87]
- Updated dependencies [ce133b2]
- Updated dependencies [562c0e7]
- Updated dependencies [71e990a]
- Updated dependencies [2eec295]
- Updated dependencies [cf14a97]
- Updated dependencies [3019c24]
- Updated dependencies [5de2dd2]
- Updated dependencies [91403f2]
- Updated dependencies [6e4bb6f]
- Updated dependencies [b221f35]
- Updated dependencies [3e2d50f]
- Updated dependencies [5f16191]
- Updated dependencies [ca146f4]
- Updated dependencies [f3bc2e0]
- Updated dependencies [2b54cc2]
- Updated dependencies [e7372de]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
- Updated dependencies [e73b6ee]
- Updated dependencies [1c99ae7]
  - @bieberkit/data@0.5.0
  - @bieberkit/core@0.5.0
  - @bieberkit/http@0.5.0
  - @bieberkit/storage@0.5.0
  - @bieberkit/queue@0.5.0
