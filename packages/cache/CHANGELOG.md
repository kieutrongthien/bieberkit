<!--
  BieberKit

  @file        packages/cache/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/cache.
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

# @bieberkit/cache

## 1.2.0

### Patch Changes

- Updated dependencies [a1fb2bb]
- Updated dependencies [ff40d94]
- Updated dependencies [a8d429d]
- Updated dependencies [17f5b46]
- Updated dependencies [05adaf5]
- Updated dependencies [439fa00]
- Updated dependencies [2a77760]
- Updated dependencies [4b08e5e]
- Updated dependencies [6e4ac5b]
- Updated dependencies [b0e8364]
- Updated dependencies [38c2462]
- Updated dependencies [53399cd]
- Updated dependencies [16b1d49]
- Updated dependencies [2b0b1c1]
- Updated dependencies [2b15f3a]
- Updated dependencies [b703703]
- Updated dependencies [467167c]
- Updated dependencies [21fdcd2]
- Updated dependencies [6266928]
- Updated dependencies [bb75a3a]
  - @bieberkit/http@1.2.0
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/data@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/http@1.0.0

## 0.7.2

### Patch Changes

- c5efc0f: The `file` cache driver starts empty at each start. Its tag generations are in memory while its values are on the disk, so after a restart a flush (a setting that an administrator changed, for example) could make an old value readable again and serve it until its TTL ended. With `CACHE_DRIVER=redis` nothing changes.
- Updated dependencies [f727da9]
  - @bieberkit/core@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/http@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [99006d9]
  - @bieberkit/http@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1

## 0.7.0

### Patch Changes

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
- Updated dependencies [6a20dae]
  - @bieberkit/core@0.7.0
  - @bieberkit/data@0.7.0
  - @bieberkit/http@0.7.0

## 0.6.1

### Patch Changes

- @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1
  - @bieberkit/http@0.6.1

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

## 0.5.0

### Minor Changes

- 5f16191: Site composition (API-10, COMP-01 to COMP-03, SEO-07).

  - A module contributes `fragments` made with `defineFragment`; the server then answers `GET /api/v1/site/pages/:slug` and `GET /api/v1/site/layout`, each fragment cached under its tags.
  - `purgeSite(em, tags)` writes an outbox event; after commit the cached fragments are dropped and the CDN is told.
  - `@bieberkit/cache` has the `PurgeDriver` contract and the drivers `@bieberkit/cache/purge-webhook` and `@bieberkit/cache/purge-cloudflare`, chosen with `CDN_PURGE`.
  - `@bieberkit/server` now depends on `zod` (the version the other packages already use), for the input of the purge job.

### Patch Changes

- Updated dependencies [d20625f]
- Updated dependencies [a7b0273]
- Updated dependencies [e391d7e]
- Updated dependencies [ecc1d57]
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
- Updated dependencies [e7372de]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
- Updated dependencies [1c99ae7]
  - @bieberkit/data@0.5.0
  - @bieberkit/core@0.5.0
  - @bieberkit/http@0.5.0

## 0.4.1

### Patch Changes

- @bieberkit/core@0.4.1
  - @bieberkit/data@0.4.1
  - @bieberkit/http@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies [a62b594]
- Updated dependencies [e9e15e8]
- Updated dependencies [3d9182a]
  - @bieberkit/http@0.4.0
  - @bieberkit/core@0.4.0
  - @bieberkit/data@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [b7300dc]
- Updated dependencies [88a425e]
- Updated dependencies [34f5f66]
- Updated dependencies [20908d4]
- Updated dependencies [288b6b4]
- Updated dependencies [bf916e3]
- Updated dependencies [16b7239]
- Updated dependencies [7c9da65]
- Updated dependencies [301f5ab]
- Updated dependencies [28782a9]
- Updated dependencies [3bdd7f9]
- Updated dependencies [a0c784c]
- Updated dependencies [1aa0d82]
- Updated dependencies [0089e52]
  - @bieberkit/data@0.3.0
  - @bieberkit/core@0.3.0
  - @bieberkit/http@0.3.0

## 0.2.0

### Minor Changes

- 480c563: Register typed `mail`, `queue` and `cache` services for every process role and seeders, with authentication reset and verification messages sent through the queue. Web processes can dispatch jobs with the database queue without running a worker.

  Give `createTestApp` the same services backed by memory and a sync queue, a readable `mailbox`, and `runOutbox()` to deliver one committed batch explicitly.

  Let modules contribute `subscriptions` that map outbox events to their registered jobs. `applySubscriptions` installs the mappings in process boot, seeders and the test app. Every queue driver rejects a duplicate event mapping with `QUEUE_SUBSCRIPTION_DUPLICATE` instead of silently replacing it.

  Authentication mail inside a transaction uses the built-in `mail.send` outbox mapping so rollback sends nothing and the database queue cannot deadlock the HTTP request. Reject unregistered subscription jobs at registration with `QUEUE_JOB_UNKNOWN`, and release acquired platform, metrics and database resources when boot, seed or test-app initialization fails.

### Patch Changes

- @bieberkit/http@0.2.0
  - @bieberkit/core@0.2.0
  - @bieberkit/data@0.2.0
