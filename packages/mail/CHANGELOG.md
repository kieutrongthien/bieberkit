<!--
  BieberKit

  @file        packages/mail/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/mail.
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

# @bieberkit/mail

## 1.2.0

### Patch Changes

- Updated dependencies [b0e8364]
- Updated dependencies [6e592e4]
- Updated dependencies [bb75a3a]
  - @bieberkit/core@1.2.0
  - @bieberkit/queue@1.2.0

## 1.1.0

### Patch Changes

- @bieberkit/queue@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/core@1.0.0
  - @bieberkit/queue@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [f727da9]
  - @bieberkit/core@0.7.2
  - @bieberkit/queue@0.7.2

## 0.7.1

### Patch Changes

- @bieberkit/core@0.7.1
  - @bieberkit/queue@0.7.1

## 0.7.0

### Minor Changes

- f36d2fb: `@bieberkit/mail/react-email` makes mail templates (M-02, ADR 0060): `defineMailTemplate` and `createMailTemplates` render a component with its texts in `en`, `vi` and `zh` to a subject, HTML and a text part, fall back to `en` and report it, and keep the subject to one line. Block HTML from the serializer of `@bieberkit/content` goes in through `BlockHtml`. React, `react-dom` and `@react-email/render` are optional peer dependencies: a project that does not use the subpath installs none of them.

### Patch Changes

- Updated dependencies [0e54351]
- Updated dependencies [f3c55fb]
- Updated dependencies [601a1ad]
- Updated dependencies [156fd37]
- Updated dependencies [97dc105]
- Updated dependencies [56df728]
- Updated dependencies [ea9e5b5]
  - @bieberkit/core@0.7.0
  - @bieberkit/queue@0.7.0

## 0.6.1

### Patch Changes

- @bieberkit/core@0.6.1
  - @bieberkit/queue@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [4958f26]
- Updated dependencies [594f5db]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
  - @bieberkit/core@0.6.0
  - @bieberkit/queue@0.6.0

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
  - @bieberkit/queue@0.5.0

## 0.4.1

### Patch Changes

- @bieberkit/core@0.4.1
  - @bieberkit/queue@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies [e9e15e8]
  - @bieberkit/core@0.4.0
  - @bieberkit/queue@0.4.0

## 0.3.0

### Minor Changes

- c90bf7e: Notifications are complete on the API side (NTF-01 to NTF-07). The `notifier` service sends to a user, a list or a role inside the caller's transaction, with levels, categories, links, data, dedupe keys, expiry, preferences per category and channel, mail through the outbox, and a `notifications.created` event. The signed-in person lists, counts, reads, reads all, deletes and sets preferences under `/api/v1/notifications/me`. A daily job prunes old and expired notifications (`NOTIFICATIONS_RETENTION_DAYS`).

  Platform: `@bieberkit/queue` types the `schedules` contribution and gives `schedulesOf`, which the scheduler role now runs. The sync driver runs a job from the outbox after the dispatcher's transaction, and `queue.settle()` waits for such jobs. `Mail` gains `prepare(message)` for an outbox intent.

  Breaking for clients of the thin slice: the entity routes of notifications keep only list, get and delete. Creating is `POST /api/v1/notifications/send` with the new permission `notifications.send`. A caller of the sync queue that read a job's effect right after `publish` now awaits `queue.settle()`.

### Patch Changes

- Updated dependencies [88a425e]
- Updated dependencies [c90bf7e]
- Updated dependencies [20908d4]
- Updated dependencies [288b6b4]
- Updated dependencies [bf916e3]
- Updated dependencies [16b7239]
- Updated dependencies [7c9da65]
  - @bieberkit/core@0.3.0
  - @bieberkit/queue@0.3.0

## 0.2.0

### Minor Changes

- 480c563: Register typed `mail`, `queue` and `cache` services for every process role and seeders, with authentication reset and verification messages sent through the queue. Web processes can dispatch jobs with the database queue without running a worker.

  Give `createTestApp` the same services backed by memory and a sync queue, a readable `mailbox`, and `runOutbox()` to deliver one committed batch explicitly.

  Let modules contribute `subscriptions` that map outbox events to their registered jobs. `applySubscriptions` installs the mappings in process boot, seeders and the test app. Every queue driver rejects a duplicate event mapping with `QUEUE_SUBSCRIPTION_DUPLICATE` instead of silently replacing it.

  Authentication mail inside a transaction uses the built-in `mail.send` outbox mapping so rollback sends nothing and the database queue cannot deadlock the HTTP request. Reject unregistered subscription jobs at registration with `QUEUE_JOB_UNKNOWN`, and release acquired platform, metrics and database resources when boot, seed or test-app initialization fails.

### Patch Changes

- Updated dependencies [480c563]
  - @bieberkit/queue@0.2.0
  - @bieberkit/core@0.2.0
