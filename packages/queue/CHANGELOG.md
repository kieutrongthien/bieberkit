<!--
  BieberKit

  @file        packages/queue/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/queue.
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

# @bieberkit/queue

## 1.2.0

### Minor Changes

- b0e8364: Dead jobs and the log of webhook deliveries are deleted after 30 days (Q-04, WH-05). Before, they stayed for ever. Each has a setting, `queue.dead-retention-days` and `webhooks.retention-days`, which starts from `QUEUE_DEAD_RETENTION_DAYS` and `WEBHOOKS_RETENTION_DAYS`. **The first run after the upgrade deletes what is older than 30 days**: set a longer time before you upgrade if you need older ones. `queue.purge` takes `deadOlderThanMs`; without it dead jobs stay, as before.
- bb75a3a: A job that passes its `timeoutMs` is told to stop (Q-16, ADR 0071). Before, it went on while its retry started. The handler gets `context.signal`, which is aborted at the timeout, and the next delivery waits until the handler has ended, at most 10 seconds. `http.fetch` takes a `signal`. A bulk call, an export and the delivery of a webhook listen to it: a bulk call that runs out of time now changes no row. A handler needs no change; a test that builds a `JobContext` by hand has to add a `signal`.

### Patch Changes

- 6e592e4: A schedule that cannot be dispatched does not stop the other schedules of the minute, and a tick that failed is tried again every second until its minute is over (Q-07). Before, one bad schedule stopped all that came after it, and a daily job was lost when the database was away for the second of its tick. `tick` throws `QUEUE_SCHEDULE_FAILED`, which names the schedules that failed, after it has tried them all.
- Updated dependencies [05adaf5]
- Updated dependencies [439fa00]
- Updated dependencies [b0e8364]
- Updated dependencies [38c2462]
- Updated dependencies [53399cd]
- Updated dependencies [b703703]
- Updated dependencies [467167c]
- Updated dependencies [21fdcd2]
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/data@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [f727da9]
  - @bieberkit/core@0.7.2
  - @bieberkit/data@0.7.2

## 0.7.1

### Patch Changes

- @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1

## 0.7.0

### Minor Changes

- 97dc105: An outbox event may have several jobs (`queue.subscribe(event, job)` once for each job), and `queue.subscribe('*', job)` gives a job every event (Q-06, ADR 0062). With one job the id stays `ob-<id>`; with several each has `ob-<id>:<job name>`. The same job twice for one event or for `*` is still `QUEUE_SUBSCRIPTION_DUPLICATE`.

- 56df728: `withSignals`, `SignalSender` and `SignalSource` send a realtime signal for each outbox row after the queue took it, and `registerOutbox` takes a `signals` option (RT-02, ADR 0059). `createValkeyRealtime` in `@bieberkit/queue/redis` carries the signals on a pub/sub channel and never fails the dispatcher. Nothing changes for a project that does not pass `signals`.

### Patch Changes

- 601a1ad: Move MikroORM from 7.2.9 to 7.2.13, with `kysely` 0.29.9 and `better-sqlite3` 13.2.0 that it depends on. A project that pins `@mikro-orm/*`, `kysely` or `better-sqlite3` itself must use the same versions, so that there is one copy of each.

  Add the rule `shadow-writes` to `bieberkit check`: a native write (`nativeUpdate`, `nativeInsert`, `insert`, `insertMany`) that sets a compared field and leaves its shadow column out is `BK_DATA_SHADOW_NATIVE_WRITE`, an error (DATA-21). Use `bulkInsert` and `bulkUpdate`, or a `bieberkit-ignore` comment with the reason. A project whose code has such a call now fails `bieberkit check` until it is fixed.

  Run the server image of a new project on `dhi.io/node:26`, pinned by digest, as user 1000 and with no shell (SEC-18). The folders of the volumes are now made in the build stage and copied with their owner, and the Dockerfile no longer fails on a project that has no `migrations/` folder yet. The SQLite `compose.prod.yaml` mounts its data volume at `/app/data` again: it was read as one volume at `/app/storage - data`. A project that exists must copy the new `Dockerfile` and fix the `volumes` of `x-app` in its `compose.prod.yaml`, as `create-bieberkit` writes them now.

- ea9e5b5: The source of realtime signals no longer gives up when Valkey cannot be reached as the web role starts: it logs a warning and subscribes when the connection is ready (RT-02).

- d0b169a: The scheduler of a project with the `sync` queue (the default of `bieberkit dev`) or the `redis` queue never ran a schedule: it takes its lock in the table `bk_locks`, which the migrate role made only for the `database` driver, and a tick that failed was dropped without a word. So `workflows.sweep`, the prune jobs and every other schedule did nothing. The migrate role and `bieberkit migrate` now make the steps of the queue for every driver (Q-07), `createScheduler` takes `onError` to hear a failed tick, and the server logs it as `a tick of the scheduler failed`. A project that exists runs `bieberkit migrate` once to get `bk_locks`.

- Updated dependencies [0e54351]
- Updated dependencies [f3c55fb]
- Updated dependencies [601a1ad]
- Updated dependencies [156fd37]
- Updated dependencies [1477a26]
- Updated dependencies [e93728e]
  - @bieberkit/core@0.7.0
  - @bieberkit/data@0.7.0

## 0.6.1

### Patch Changes

- @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [4958f26]
- Updated dependencies [594f5db]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
  - @bieberkit/core@0.6.0
  - @bieberkit/data@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [d20625f]
- Updated dependencies [a7b0273]
- Updated dependencies [ecc1d57]
- Updated dependencies [ce133b2]
- Updated dependencies [562c0e7]
- Updated dependencies [2eec295]
- Updated dependencies [cf14a97]
- Updated dependencies [6e4bb6f]
- Updated dependencies [b221f35]
- Updated dependencies [3e2d50f]
- Updated dependencies [5f16191]
- Updated dependencies [ca146f4]
- Updated dependencies [f3bc2e0]
- Updated dependencies [e7372de]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
  - @bieberkit/data@0.5.0
  - @bieberkit/core@0.5.0

## 0.4.1

### Patch Changes

- @bieberkit/core@0.4.1
  - @bieberkit/data@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies [e9e15e8]
  - @bieberkit/core@0.4.0
  - @bieberkit/data@0.4.0

## 0.3.0

### Minor Changes

- c90bf7e: Notifications are complete on the API side (NTF-01 to NTF-07). The `notifier` service sends to a user, a list or a role inside the caller's transaction, with levels, categories, links, data, dedupe keys, expiry, preferences per category and channel, mail through the outbox, and a `notifications.created` event. The signed-in person lists, counts, reads, reads all, deletes and sets preferences under `/api/v1/notifications/me`. A daily job prunes old and expired notifications (`NOTIFICATIONS_RETENTION_DAYS`).

  Platform: `@bieberkit/queue` types the `schedules` contribution and gives `schedulesOf`, which the scheduler role now runs. The sync driver runs a job from the outbox after the dispatcher's transaction, and `queue.settle()` waits for such jobs. `Mail` gains `prepare(message)` for an outbox intent.

  Breaking for clients of the thin slice: the entity routes of notifications keep only list, get and delete. Creating is `POST /api/v1/notifications/send` with the new permission `notifications.send`. A caller of the sync queue that read a job's effect right after `publish` now awaits `queue.settle()`.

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
- Updated dependencies [1aa0d82]
- Updated dependencies [0089e52]
  - @bieberkit/data@0.3.0
  - @bieberkit/core@0.3.0

## 0.2.0

### Minor Changes

- 480c563: Register typed `mail`, `queue` and `cache` services for every process role and seeders, with authentication reset and verification messages sent through the queue. Web processes can dispatch jobs with the database queue without running a worker.

  Give `createTestApp` the same services backed by memory and a sync queue, a readable `mailbox`, and `runOutbox()` to deliver one committed batch explicitly.

  Let modules contribute `subscriptions` that map outbox events to their registered jobs. `applySubscriptions` installs the mappings in process boot, seeders and the test app. Every queue driver rejects a duplicate event mapping with `QUEUE_SUBSCRIPTION_DUPLICATE` instead of silently replacing it.

  Authentication mail inside a transaction uses the built-in `mail.send` outbox mapping so rollback sends nothing and the database queue cannot deadlock the HTTP request. Reject unregistered subscription jobs at registration with `QUEUE_JOB_UNKNOWN`, and release acquired platform, metrics and database resources when boot, seed or test-app initialization fails.

### Patch Changes

- @bieberkit/core@0.2.0
  - @bieberkit/data@0.2.0
