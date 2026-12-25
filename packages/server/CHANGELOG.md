<!--
  BieberKit

  @file        packages/server/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/server.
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

# @bieberkit/server

## 1.2.0

### Minor Changes

- b0e8364: Dead jobs and the log of webhook deliveries are deleted after 30 days (Q-04, WH-05). Before, they stayed for ever. Each has a setting, `queue.dead-retention-days` and `webhooks.retention-days`, which starts from `QUEUE_DEAD_RETENTION_DAYS` and `WEBHOOKS_RETENTION_DAYS`. **The first run after the upgrade deletes what is older than 30 days**: set a longer time before you upgrade if you need older ones. `queue.purge` takes `deadOlderThanMs`; without it dead jobs stay, as before.

### Patch Changes

- 3176dd9: The scheduler deletes every day at 04:11 UTC what the framework writes down and never reads again: the finished jobs of the `database` queue and the ids of the handled events after seven days, and the counters of the rate limits after one (MOD-18). Before, nothing called the functions that delete them, and the tables only grew. Dead and waiting jobs stay. `@bieberkit/auth` exports `purgeRateLimits`.
- 2b15f3a: All web processes of a project answer for one `Idempotency-Key`: the server keeps the answers in the cache of the project (§13.1). Before, each process had a store of its own, so a retry that reached another replica did the write again. Several web processes need `CACHE_DRIVER=redis`, which the check of the environment asks for in production already. An answer that cannot be kept, because the cache is away, is still sent, and is logged. The memory store of `@bieberkit/http` drops the keys that expired.
- Updated dependencies [a1fb2bb]
- Updated dependencies [1efa345]
- Updated dependencies [ff40d94]
- Updated dependencies [a8d429d]
- Updated dependencies [17f5b46]
- Updated dependencies [e692a8b]
- Updated dependencies [7235f5f]
- Updated dependencies [3176dd9]
- Updated dependencies [05adaf5]
- Updated dependencies [5d4fafa]
- Updated dependencies [9785c73]
- Updated dependencies [439fa00]
- Updated dependencies [2a77760]
- Updated dependencies [4b08e5e]
- Updated dependencies [6e4ac5b]
- Updated dependencies [b0e8364]
- Updated dependencies [e352e8c]
- Updated dependencies [4732da8]
- Updated dependencies [38c2462]
- Updated dependencies [a335dae]
- Updated dependencies [53399cd]
- Updated dependencies [16b1d49]
- Updated dependencies [2b0b1c1]
- Updated dependencies [f6eb111]
- Updated dependencies [2b15f3a]
- Updated dependencies [b703703]
- Updated dependencies [467167c]
- Updated dependencies [6e592e4]
- Updated dependencies [21fdcd2]
- Updated dependencies [6266928]
- Updated dependencies [bb75a3a]
  - @bieberkit/http@1.2.0
  - @bieberkit/admin-core@1.2.0
  - @bieberkit/storage@1.2.0
  - @bieberkit/auth@1.2.0
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0
  - @bieberkit/queue@1.2.0
  - @bieberkit/transfer@1.2.0
  - @bieberkit/cache@1.2.0
  - @bieberkit/documents@1.2.0
  - @bieberkit/search@1.2.0
  - @bieberkit/workflows@1.2.0
  - @bieberkit/content@1.2.0
  - @bieberkit/log@1.2.0
  - @bieberkit/mail@1.2.0
  - @bieberkit/tokens@1.2.0

## 1.1.0

### Minor Changes

- 7769a79: `bieberkit dev` makes the tables with the migrations of the project and with nothing else (ADR 0069), so `dev` and `migrate` no longer disagree about a database. With no migration it writes and applies `initial`, and with entities that differ from the snapshot it stops with `BK_DEV_MIGRATION_PENDING` and says to run `bieberkit migrate:make`. A database that an earlier `dev` made, with every table of the entities, takes `initial` as run. New: `migrateDevelopment`, `projectHeader` (moved from the CLI), and `Migrator.hasMigrations()` and `Migrator.drifted()`. `migrate:make` and the migration that `dev` writes both have the header of the project. `add` names the migration of the tables of the plugin.

  To update a project that runs `dev`: after changing an entity run `bieberkit migrate:make <name>` before `bieberkit dev`. A development database that has only some of the tables is rebuilt once.

### Patch Changes

- 2787912: The policy of the admin has `media-src 'self'`, and adds the origin of the S3 bucket to it, so a video or a sound of the library plays in the admin (ADR 0068).
- f896a9f: The web role now makes the CSRF protection of SEC-03 and serves `GET /api/v1/csrf`. It was written and tested in `@bieberkit/http` but never started, so the route answered 404 and the refusal `HTTP_CSRF_FAILED`, which tells a caller to ask it for a token, led nowhere. The secret is derived from `APP_KEY`.
- Updated dependencies [7769a79]
- Updated dependencies [9d91593]
- Updated dependencies [24c5dfd]
  - @bieberkit/data@1.1.0
  - @bieberkit/documents@1.1.0
  - @bieberkit/auth@1.1.0
  - @bieberkit/cache@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/queue@1.1.0
  - @bieberkit/search@1.1.0
  - @bieberkit/storage@1.1.0
  - @bieberkit/transfer@1.1.0
  - @bieberkit/workflows@1.1.0
  - @bieberkit/mail@1.1.0
  - @bieberkit/admin-core@1.1.0
  - @bieberkit/content@1.1.0
  - @bieberkit/core@1.1.0
  - @bieberkit/log@1.1.0
  - @bieberkit/tokens@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/admin-core@1.0.0
  - @bieberkit/auth@1.0.0
  - @bieberkit/cache@1.0.0
  - @bieberkit/content@1.0.0
  - @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/documents@1.0.0
  - @bieberkit/http@1.0.0
  - @bieberkit/log@1.0.0
  - @bieberkit/mail@1.0.0
  - @bieberkit/queue@1.0.0
  - @bieberkit/search@1.0.0
  - @bieberkit/storage@1.0.0
  - @bieberkit/tokens@1.0.0
  - @bieberkit/transfer@1.0.0
  - @bieberkit/workflows@1.0.0

## 0.7.2

### Patch Changes

- f727da9: A publication can only be written, previewed and published in a language that the site serves (`locales.supported`). Before, an editor could add any language, such as `vi` on a project that serves only `en`, and the preview answered "Preview unavailable" and the public address answered "not found". The framework gets a `locales` service, the pages plugin refuses another language with `PUBLICATION_LOCALE_UNSUPPORTED` and lists the right ones at `GET /api/v1/pages/locales`, and its editor offers only those. A project that serves more languages adds them to `locales.supported` in `bieberkit.config.ts` and to `apps/site/src/locales.ts`.
- Updated dependencies [ae3fc60]
- Updated dependencies [c5efc0f]
- Updated dependencies [f727da9]
- Updated dependencies [1db2b02]
- Updated dependencies [2344346]
  - @bieberkit/auth@0.7.2
  - @bieberkit/cache@0.7.2
  - @bieberkit/core@0.7.2
  - @bieberkit/admin-core@0.7.2
  - @bieberkit/workflows@0.7.2
  - @bieberkit/content@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/documents@0.7.2
  - @bieberkit/http@0.7.2
  - @bieberkit/log@0.7.2
  - @bieberkit/mail@0.7.2
  - @bieberkit/queue@0.7.2
  - @bieberkit/search@0.7.2
  - @bieberkit/storage@0.7.2
  - @bieberkit/transfer@0.7.2
  - @bieberkit/tokens@0.7.2

## 0.7.1

### Patch Changes

- a807f84: The message of a command that is run outside a project now says to make one with `pnpm create bieberkit@beta`. The tag `latest` is an empty placeholder.
- Updated dependencies [99006d9]
- Updated dependencies [57df08c]
- Updated dependencies [05d4993]
  - @bieberkit/http@0.7.1
  - @bieberkit/workflows@0.7.1
  - @bieberkit/auth@0.7.1
  - @bieberkit/cache@0.7.1
  - @bieberkit/documents@0.7.1
  - @bieberkit/transfer@0.7.1
  - @bieberkit/admin-core@0.7.1
  - @bieberkit/content@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/log@0.7.1
  - @bieberkit/mail@0.7.1
  - @bieberkit/queue@0.7.1
  - @bieberkit/search@0.7.1
  - @bieberkit/storage@0.7.1
  - @bieberkit/tokens@0.7.1

## 0.7.0

### Minor Changes

- f3c55fb: `@bieberkit/documents` renders printable documents to PDF in the worker as the person who asked (MOD-14, DOC-01 to DOC-08, ADR 0065): `defineDocument` with the entity, the permission and a template file; `POST /api/v1/documents/:name/:id` makes a render, a job on the queue `reports` asks the permission and the record again, and the PDF is private, given by a link of 5 minutes and removed after `documents.retention-hours`. `@bieberkit/documents/react-pdf` renders with `@react-pdf/renderer` on a thread of the worker pool and bundles Noto Sans for English and Vietnamese; Chinese needs a font of the project. A module contributes `documents`; the server registers the jobs `documents.render` and `documents.prune` and a migration makes the table `bk_document_renders`. A project that declares no document registers no job. Core reads `DOCUMENTS_RETENTION_HOURS` (1 to 168, 24 by default). The admin has a Print button on the form screen of an entity with a document, and `@bieberkit/testing` takes `documents: { renderer }` in `createTestApp`.

- e93728e: `defineEntity` takes `retention: { after, from, action }` (anonymize or delete the rows older than a period, PDP-04) and `subjectField` (the `pii` field that names the person of a row, PDP-03). An entity that anonymizes gets a column `anonymized_at`, so a project that adds `retention` with `anonymize`, or `subjectField`, to an existing entity needs a migration for it. `@bieberkit/data/orm` gives `anonymizeRecord` and `subjectWhere`, `@bieberkit/data/schema` gives `retentionOf`, `describeRetention` and `cutoffOf`, and the container has a service `entities`. `@bieberkit/plugin-privacy` adds the job `privacy.retention` (every day at 02:23), the entity `privacy.Request` with the routes below `/api/v1/privacy/requests` (make, start, complete, reject; an access request writes a JSON file of the rows of the person, a deletion anonymizes them when it is completed and spares a record under a legal hold), the permissions `privacy.requests.read` and `privacy.requests.manage` and the setting `privacy.request.due-days`. `bieberkit check` prints the rule of each entity in the inventory and reports `BK_PII_NO_RETENTION` for a `pii` field whose entity has none: a warning, or an error with `requireRetention: true` in the options of the privacy plugin. The plugin has an admin screen at `/privacy-requests` (list with due dates and overdue marks, new request, start, complete, reject with a reason, and the details with the file and what the answer left out), in English, Vietnamese and Chinese.

- 6a20dae: Every request of a project is now limited per address (1200 a minute) and per person or API key (600 a minute), on the counters of the auth limiter, whether or not the project has a site. Before, only a project with `SITE_URL` had the limit per address, and the limit per person was never on (section 13.4, SEC-10). The service principal of the site is not limited as a person.

  `bieberkit doctor` warns in production when `TRUST_PROXY` is off: behind a load balancer every visitor would share one address and one limit. A project behind a proxy must set `TRUST_PROXY` to the number of proxies before it takes this release.

- 819dd17: The five account mails (reset, verification, invitation, new device, second factor removed) are templates in `en`, `vi` and `zh` with an HTML part and a text part (M-02, ADR 0060), sent in the default locale of the project (`locales.default`), or `en` when a language has no text, which is logged. The sender and the English words are the same as before; the mail now also has HTML. `authMessages` takes `{ locale, onFallback }`. `react`, `react-dom` and `@react-email/render` are dependencies of the server.

- c0d50a0: With `REDIS_URL` set, the worker role sends a realtime signal after the queue took each outbox row, the web role serves the stream at `/api/v1/events` from a Valkey subscription, and the stream is told to go before the server stops (RT-02, RT-05, ADR 0059). Without `REDIS_URL` nothing changes except that the route answers `404 REALTIME_OFF` and the metadata says `realtime: false`.

- 7c5a932: The server makes the table of the search with the other steps (run `bieberkit migrate` to get it), starts the job `search.index` for each entity that has a searchable string, email or text, and registers the service `search`. Rows that exist before the upgrade are indexed by `reindex`.

- 40dc40a: `@bieberkit/workflows` runs multi-step workflows that survive a crash (WF-01 to WF-05, ADR 0063): `defineWorkflow` with steps, retry with backoff, compensation in reverse order, cancel, and waits for a timer, an event or the transition of a record that hold no worker. A module contributes `workflows`; the server registers the jobs `workflows.advance`, `workflows.wake` and `workflows.sweep` (every minute) and the service `workflows`, and a migration makes the tables `bk_workflow_runs` and `bk_workflow_steps`. A project that declares no workflow registers no job.

### Patch Changes

- d951fff: `loadProject` and `loadConfig` read `bieberkit.config.ts` again after an edit that falls in the same millisecond as the previous write. The module address now carries a hash of the file instead of its time, so a process that edits and reloads the config (for example `bieberkit plugin add` followed by `remove` in one process) no longer sees the old config.

- d0b169a: The scheduler of a project with the `sync` queue (the default of `bieberkit dev`) or the `redis` queue never ran a schedule: it takes its lock in the table `bk_locks`, which the migrate role made only for the `database` driver, and a tick that failed was dropped without a word. So `workflows.sweep`, the prune jobs and every other schedule did nothing. The migrate role and `bieberkit migrate` now make the steps of the queue for every driver (Q-07), `createScheduler` takes `onError` to hear a failed tick, and the server logs it as `a tick of the scheduler failed`. A project that exists runs `bieberkit migrate` once to get `bk_locks`.

- Updated dependencies [62533dc]
- Updated dependencies [2f93757]
- Updated dependencies [04b74cc]
- Updated dependencies [1ef5ddd]
- Updated dependencies [455bfe0]
- Updated dependencies [0bdd68e]
- Updated dependencies [0e54351]
- Updated dependencies [f3c55fb]
- Updated dependencies [601a1ad]
- Updated dependencies [3e3f8d5]
- Updated dependencies [c0d50a0]
- Updated dependencies [219af6a]
- Updated dependencies [e3472ad]
- Updated dependencies [2484d8e]
- Updated dependencies [7b23a56]
- Updated dependencies [f36d2fb]
- Updated dependencies [156fd37]
- Updated dependencies [1477a26]
- Updated dependencies [0383e04]
- Updated dependencies [e93728e]
- Updated dependencies [97dc105]
- Updated dependencies [56df728]
- Updated dependencies [ea9e5b5]
- Updated dependencies [6a20dae]
- Updated dependencies [7c5a932]
- Updated dependencies [851ac21]
- Updated dependencies [40dc40a]
  - @bieberkit/admin-core@0.7.0
  - @bieberkit/core@0.7.0
  - @bieberkit/documents@0.7.0
  - @bieberkit/data@0.7.0
  - @bieberkit/auth@0.7.0
  - @bieberkit/queue@0.7.0
  - @bieberkit/transfer@0.7.0
  - @bieberkit/http@0.7.0
  - @bieberkit/mail@0.7.0
  - @bieberkit/search@0.7.0
  - @bieberkit/storage@0.7.0
  - @bieberkit/workflows@0.7.0
  - @bieberkit/cache@0.7.0
  - @bieberkit/content@0.7.0
  - @bieberkit/log@0.7.0
  - @bieberkit/tokens@0.7.0

## 0.6.1

### Patch Changes

- Updated dependencies [e108e37]
  - @bieberkit/admin-core@0.6.1
  - @bieberkit/auth@0.6.1
  - @bieberkit/cache@0.6.1
  - @bieberkit/content@0.6.1
  - @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1
  - @bieberkit/http@0.6.1
  - @bieberkit/log@0.6.1
  - @bieberkit/mail@0.6.1
  - @bieberkit/queue@0.6.1
  - @bieberkit/storage@0.6.1
  - @bieberkit/tokens@0.6.1
  - @bieberkit/transfer@0.6.1

## 0.6.0

### Minor Changes

- f8dcdec: Register plugin content blocks through `definePlugin` using the types from `@bieberkit/content/plugin`. Use the plugin's short name as the block namespace and export the same `blocks` from a browser-safe `./content` package entry. The server validates publication writes and exposes framework-free HTML rendering through `services.content`.

  New projects wire the portable blocks into admin previews and server rendering. To use plugin blocks in an existing project, add `bieberkitContent()` from `bieberkit/content-vite` to its admin and site Vite configs. Copy the `virtual:bieberkit/content-blocks` type declaration from the new scaffold, then import `blocks` and pass it as `contentBlocks` to `startAdmin` and as `blocks` to the site's `createContent`.

- f1811d7: Authenticate site-to-API requests with `SITE_SERVICE_TOKEN` on internal connections. Use the verified visitor IP for API rate limits and forward the visitor session without granting permissions to the service token.

  Existing deployments should share the token between web and site and apply the generated proxy header rules and trusted proxy configuration. Set `SITE_URL` and `SITE_REVALIDATE_SECRET` in the web environment as shown in the production example.

- a9ecbb2: Add generated XML sitemaps. A module can supply published URLs through a sitemap fragment, which the worker rebuilds after publish and before the CDN purge.

### Patch Changes

- Updated dependencies [2b2bd1c]
- Updated dependencies [b27ba2d]
- Updated dependencies [d69343e]
- Updated dependencies [f8dcdec]
- Updated dependencies [4958f26]
- Updated dependencies [6bf1a53]
- Updated dependencies [594f5db]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
- Updated dependencies [a9ecbb2]
- Updated dependencies [9ee9a18]
- Updated dependencies [8b309a4]
  - @bieberkit/admin-core@0.6.0
  - @bieberkit/content@0.6.0
  - @bieberkit/http@0.6.0
  - @bieberkit/core@0.6.0
  - @bieberkit/auth@0.6.0
  - @bieberkit/cache@0.6.0
  - @bieberkit/transfer@0.6.0
  - @bieberkit/data@0.6.0
  - @bieberkit/log@0.6.0
  - @bieberkit/mail@0.6.0
  - @bieberkit/queue@0.6.0
  - @bieberkit/storage@0.6.0
  - @bieberkit/tokens@0.6.0

## 0.5.0

### Minor Changes

- a7b0273: `bieberkit dev` now answers this machine alone: the API on `localhost` and the metrics on `127.0.0.1`. Before, both listened on every address, so anyone on the same network reached the development server. The `web`, `worker` and `scheduler` roles of production are unchanged.

  **If you reach dev from outside the machine**, such as from a phone, a container or a remote host, set `APP_HOST=0.0.0.0`.

- 71e990a: Uploads work on the local disk, the default one (S-01, S-04, ADR 0044). Before, every upload from the admin failed with `STORAGE_SIGNING_UNSUPPORTED`, and a public file had no address.

  - The local disk signs its URLs, and the web role answers them at `/api/v1/_storage`. No setting is needed; the signature uses a key derived from `APP_KEY`.
  - `@bieberkit/storage/flydrive` has `createLocalFiles()`.
  - `@bieberkit/http`: `mount` takes `bytes: { limit }`, for a handler that takes and gives files as streams.
  - A proxy in front of the server must pass `PUT /api/v1/_storage/…` with a body of up to 25 MB.

  **Upgrading a project:** the `Dockerfile` of an existing project did not make the folders of the volumes, so in production the process could not write to a new `storage` or `data` volume. Add before `USER node`:

  ```dockerfile
  RUN mkdir -p storage data && chown node:node storage data
  ```

  A volume that exists keeps its owner: `chown -R 1000:1000` it once.

- 2eec295: The options of the media library are settings of the group `media`: the largest file, the allowed types, the quota of a tenant, the hours that a file may wait for its upload, the widths and format of the copies of pictures, and the record of private downloads. The variables `MEDIA_*` hold until an administrator stores a value, so a project that exists changes nothing.

  A service of a plugin reads its options through the new framework service `settingReader`, which the server and `createTestApp` register; `createTestApp` takes `settingValues` for a test. `readSetting` now throws what the container refuses for any reason other than a service that is not registered. A `json` setting that is a list can give `values`.

- 3e2d50f: A project with `tenancy.mode: 'single'` has one default tenant (CFG-11, ADR 0041). An entity with `tenant: true`, such as the files of `media`, works there without `X-Tenant`; before, every such request was `400 DATA_TENANT_REQUIRED`.

  - No migration: the tables of every project already have the tenant columns.
  - `@bieberkit/data/orm` exports `DEFAULT_TENANT` and `setDefaultTenant()`.
  - Roles, settings and the audit log are unchanged: the default tenant is not the tenant of the request.

- 5f16191: Site composition (API-10, COMP-01 to COMP-03, SEO-07).

  - A module contributes `fragments` made with `defineFragment`; the server then answers `GET /api/v1/site/pages/:slug` and `GET /api/v1/site/layout`, each fragment cached under its tags.
  - `purgeSite(em, tags)` writes an outbox event; after commit the cached fragments are dropped and the CDN is told.
  - `@bieberkit/cache` has the `PurgeDriver` contract and the drivers `@bieberkit/cache/purge-webhook` and `@bieberkit/cache/purge-cloudflare`, chosen with `CDN_PURGE`.
  - `@bieberkit/server` now depends on `zod` (the version the other packages already use), for the input of the purge job.

- e7372de: A person with the new permission `settings.system` sees what the server runs on: its version and address, whether the database, cache, storage and mail answer, the installed plugins with their permissions, and every variable with its description. A secret is never sent: the report says only whether it is set. A button sends a test mail to the person who asks, five times in ten minutes at most. The report is not given inside a tenant. The server registers the framework service `system`; `createTestApp` takes `system` to stand for it.

  For a project that exists: the built-in role `admin` has the permission already. Give it to another role if that role should see the page.

- b92dab3: Exports of data with the rules of the API (IO-01, IO-04, IO-05, ADR 0045). Every entity with `api.list`, and the people of the `users` plugin, can be exported to CSV or XLSX: `POST /api/v1/transfers/exports` takes the query of a list, a job of the worker makes the file as the person who asked, with the rights that they have then, and the state and a signed link of 5 minutes are read at `/api/v1/transfers/:id`. A transfer is its owner's alone, the audit log records it without any value, and the file is removed after `TRANSFER_RETENTION_HOURS` (24). `TRANSFER_MAX_ROWS` (50,000) limits one export. A module declares another kind of data with `defineTransfer` and `transfers`. XLSX is written and read by `createXlsx` of `@bieberkit/transfer/xlsx`, on a thread with its own memory; reading needs the package `read-excel-file`, an optional peer. `@bieberkit/http` exports `permissionOf`.

  **A project that exists** gets the table `bk_transfers` from the migrate role at its next deploy.

- bfcc1db: Imports of CSV and XLSX with the rules of the API (IO-02, IO-03, IO-05). Every entity with `api.create` can be imported: a signed upload, a suggested mapping, a dry run of every row that leaves nothing behind, then the run of the rows that passed, with a file of the failed ones. With `importKey` a record that exists is skipped, overwritten or refused. The jobs run as the person who asked and ask their rights again as they go; a transfer is its owner's alone. `TRANSFER_MAX_FILE_MB` (10) limits a file. A module declares the import of another kind of data with `defineTransfer({ ..., import })`. `createTestApp` takes `transfers` for the limits of a test.

  **A project that exists** gets the tables `bk_transfer_imports` and `bk_transfer_problems` from the migrate role at its next deploy, and adds `read-excel-file` to `apps/server` to import XLSX.

- 9920490: The limits of imports and exports are settings of the group `transfer`: the most rows, the largest file of an import and how long the files are kept. `TRANSFER_MAX_ROWS`, `TRANSFER_MAX_FILE_MB` and `TRANSFER_RETENTION_HOURS` hold until an administrator stores a value, so a project that exists changes nothing. `createTransfers` takes each limit as a number or as a function that is asked at each use, and `transferLimits(reader)` gives the three from the settings.

### Patch Changes

- be34c7b: A bulk call above 100 rows runs as a queued job. The server registered the routes of the entities without a queue, so such a call was refused with `HTTP_BULK_TOO_LARGE`, and `GET /api/v1/_jobs/:id` was not served. The worker asks the permissions again with the same authorizer as the web role.
- e73b6ee: - `MEDIA_MAX_SIZE_MB` above 25 now works. The storage held every upload to its own 25 MB, so a larger value had no effect: the upload was refused with `STORAGE_TOO_LARGE`. `signedUploadUrl` and `confirmUpload` take `maxBytes` for a caller with a limit of its own, and `@bieberkit/storage` exports `MAX_UPLOAD_BYTES` (5 GB).
  - `MEDIA_ALLOWED_TYPES` with a type that the storage cannot check, such as `image/svg+xml` or `audio/wav`, now stops the boot and names the types that work. Before, the upload failed later with `STORAGE_TYPE_NOT_ALLOWED`.
- Updated dependencies [c5a70a5]
- Updated dependencies [422b1d1]
- Updated dependencies [f7c6a73]
- Updated dependencies [0a932e6]
- Updated dependencies [35c535e]
- Updated dependencies [916ea9f]
- Updated dependencies [d20625f]
- Updated dependencies [d350873]
- Updated dependencies [5f3bda3]
- Updated dependencies [a7b0273]
- Updated dependencies [e391d7e]
- Updated dependencies [692b8de]
- Updated dependencies [ff0f5c2]
- Updated dependencies [ecc1d57]
- Updated dependencies [e7a90a8]
- Updated dependencies [6c78e87]
- Updated dependencies [ce133b2]
- Updated dependencies [562c0e7]
- Updated dependencies [0dd5262]
- Updated dependencies [a8208cf]
- Updated dependencies [a6338b7]
- Updated dependencies [cc8a46d]
- Updated dependencies [71e990a]
- Updated dependencies [2eec295]
- Updated dependencies [cf14a97]
- Updated dependencies [3019c24]
- Updated dependencies [5de2dd2]
- Updated dependencies [91403f2]
- Updated dependencies [4659de4]
- Updated dependencies [6e4bb6f]
- Updated dependencies [d6a4437]
- Updated dependencies [7d59930]
- Updated dependencies [b221f35]
- Updated dependencies [3e2d50f]
- Updated dependencies [5f16191]
- Updated dependencies [ca146f4]
- Updated dependencies [f3bc2e0]
- Updated dependencies [49616c9]
- Updated dependencies [2b54cc2]
- Updated dependencies [e7372de]
- Updated dependencies [976a2e8]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
- Updated dependencies [9920490]
- Updated dependencies [e73b6ee]
- Updated dependencies [1c99ae7]
- Updated dependencies [02b9621]
  - @bieberkit/admin-core@0.5.0
  - @bieberkit/tokens@0.5.0
  - @bieberkit/data@0.5.0
  - @bieberkit/core@0.5.0
  - @bieberkit/http@0.5.0
  - @bieberkit/transfer@0.5.0
  - @bieberkit/storage@0.5.0
  - @bieberkit/auth@0.5.0
  - @bieberkit/cache@0.5.0
  - @bieberkit/queue@0.5.0
  - @bieberkit/log@0.5.0
  - @bieberkit/mail@0.5.0

## 0.4.1

### Patch Changes

- @bieberkit/admin-core@0.4.1
  - @bieberkit/auth@0.4.1
  - @bieberkit/cache@0.4.1
  - @bieberkit/core@0.4.1
  - @bieberkit/data@0.4.1
  - @bieberkit/http@0.4.1
  - @bieberkit/log@0.4.1
  - @bieberkit/mail@0.4.1
  - @bieberkit/queue@0.4.1
  - @bieberkit/storage@0.4.1
  - @bieberkit/tokens@0.4.1

## 0.4.0

### Minor Changes

- a62b594: The admin has the account screens: the sign in with a second factor, a forgotten and a reset password, the invitation, setting up a second factor, and one's own profile, password, factor and sessions.

  What changes for a project:

  - A server now turns TOTP on. Nobody has to set it up unless a role or the security policy asks for it.
  - A password that is set through a link ends every session of the account, and turning the second factor on ends every other session.
  - With the admin installed, the links of an invitation and of a password reset by an administrator lead to `<admin>/reset-password`. Without the admin they lead where they did.
  - A holder of the administrator role may turn `requireMfa` of a system role on and off.
  - `GET /api/v1/users/me` also answers `mfaRequired`.
  - **Breaking:** `AdminClient.signIn` of `@bieberkit/admin-core` answers `{ kind: 'signedIn', user }` or `{ kind: 'secondFactor' }` in place of the user.

- f651cd1: The admin has an identity and a new frame (UI-23, UI-24): a grouped menu whose chosen entry joins the page, a breadcrumb, a box that goes to a page (Ctrl or Cmd and K), a menu of the account, a new sign in and folder tabs, with Be Vietnam Pro bundled (ADR 0039). A project can set its name, logo and sentence, and the order of its menu, with the new `admin` key of `bieberkit.config.ts` (UI-33).

  The default theme changed. The theme has two new colors, `frame` and `accent`, and the default radius is 10. A theme that sets `colors.primary` and no `colors.frame` gets a frame that is a dark tone of it. A project that built its own adapter and makes a `Theme` or a `ThemeColors` by hand has to give the two new colors.

- 3d9182a: **Breaking.** Each plugin ships its own screens, and a project builds its admin from its plugins (ADR 0040). `make:plugin` makes a plugin with a page in the admin; see `docs/guides/writing-a-plugin.md`.

  - There is no prebuilt admin. `@bieberkit/admin-antd` is a library: `apps/admin` calls `startAdmin(root, { parts })`, and `bieberkit build` builds it with Vite. A web role with an `apps/admin` that is not built stops with `BK_ADMIN_NOT_BUILT`.
  - A plugin gives screens through its export `./admin` (`defineAdminPlugin`). `definePlugin({ admin })`, the folder `admin` served under `/plugins/`, and `extensions` and `menu` of `_meta` are gone. `_meta` is `schemaVersion` 2.
  - The sign in and the account screens are in `@bieberkit/plugin-users`, the control of a file in `@bieberkit/plugin-media`, and the history tab in `@bieberkit/plugin-audit-log`, which a person needs `audit-log.read` to see.
  - `AdminClient` lost `signIn`, the calls of the password, the second factor, the sessions and the profile, the calls of files and `history`. It gained `request()`. The related functions and message keys left `@bieberkit/admin-core`.
  - The shell offers hooks, slot prop types and shared components to the screens of plugins.

  Also fixed: `migrate:make` writes the header of the project, and the image of a new project starts (its config saw no `node_modules`).

  **To upgrade a project that exists**, make a new project with `pnpm create bieberkit` at this version beside it, then:

  1. Copy its `apps/admin` folder into yours, keep your name in `apps/admin/package.json`, and add every plugin of your config to its `dependencies`.
  2. Remove `@bieberkit/admin-antd` from `apps/server/package.json`.
  3. In `pnpm-workspace.yaml`, add `dedupePeerDependents: false`, which keeps React out of the image of the server, and list `'plugins/*'` if you hold plugins there. In the root `tsconfig.json`, add `"apps/admin"` and `"plugins/*/src/admin"` to `exclude`, and `"plugins/*/src/**/*.ts"` to `include`.
  4. Copy its `Dockerfile` and `deploy/image.mjs`, or add their two new lines to yours.
  5. Move the screens that a plugin of yours declared in `definePlugin({ admin })` into its `./admin` export.
  6. Run `pnpm install`, then `pnpm bieberkit build`.

  `bieberkit start web` no longer serves an admin that you did not build.

### Patch Changes

- Updated dependencies [a62b594]
- Updated dependencies [f651cd1]
- Updated dependencies [e9e15e8]
- Updated dependencies [3d9182a]
  - @bieberkit/auth@0.4.0
  - @bieberkit/http@0.4.0
  - @bieberkit/admin-core@0.4.0
  - @bieberkit/tokens@0.4.0
  - @bieberkit/core@0.4.0
  - @bieberkit/cache@0.4.0
  - @bieberkit/data@0.4.0
  - @bieberkit/log@0.4.0
  - @bieberkit/mail@0.4.0
  - @bieberkit/queue@0.4.0
  - @bieberkit/storage@0.4.0

## 0.3.0

### Minor Changes

- b7300dc: Audit for an enterprise (AUD-07 to AUD-09). `AUDIT_LOG_MIRROR=true` copies every audit entry to the log after commit as one line with `audit: true`, through the outbox and a worker job. The entries list and the export take `after=<id>` to read oldest first, each entry once, with `meta.nextAfter` to resume. Legal holds (`POST`, `GET` and `DELETE /api/v1/audit-log/holds`, new permission `audit-log.hold`) keep entries from `bieberkit audit:prune`, which now says how many it kept. Data migration step 0.5.0 adds the table `bk_audit_holds` (ADR 0032). `pruneAuditLog` returns `kept`, and `createDatabase` takes `auditMirror`.

- 88a425e: The audit log is complete on the API side (AUD-01 to AUD-06). The entries list filters by time, action (exact or `prefix*`), entity, record, actor and request. Reads stay inside the tenant of the request. `GET .../entries/:id` returns one entry, and every entry carries its `actor`. `GET .../export?format=csv|ndjson` streams up to `AUDIT_LOG_EXPORT_MAX_ROWS` entries, escapes formula cells, sets `X-Export-Truncated` when it cuts, and is audited itself (new permission `audit-log.export`). `GET .../actions` lists the distinct actions.

  Retention: `bieberkit audit:prune --before <date>` counts first and, with `--yes`, deletes on `MIGRATE_DATABASE_URL` and writes `audit.pruned`. It runs `pruneAuditLog` from `@bieberkit/data/orm` through `pruneAudit` from `@bieberkit/server`.

  Fix: a project loaded a plugin whose short name has a dash (`audit-log`) with the env prefix `AUDIT-LOG_`, while `definePlugin` checks `AUDIT_LOG_`, so such a plugin with env keys could not boot. `@bieberkit/server` now uses `envPrefixOf`, which `@bieberkit/core` exports.

  Breaking for clients of the thin slice: the entries list takes `pageSize` in place of `limit` and answers `meta.nextCursor` in place of `nextCursor`. In a tenant it now shows that tenant's entries only.

- 20908d4: Security policies (POL-01 to POL-05). `@bieberkit/auth` declares the `security.*` settings and reads them on every request through a `PolicyReader` port that `@bieberkit/server` fills from the settings service (ADR 0031). The authenticator enforces an idle and an absolute session limit (`AUTH_SESSION_EXPIRED`), a second factor for everyone with a grace period (`AUTH_MFA_ENROL_REQUIRED`, `mfaEnrolBy` in `GET /users/me`) and a network allowlist for roles flagged `ipRestricted` (`AUTH_NETWORK_DENIED`, audited, fail closed). Sign in revokes the oldest sessions beyond `security.session.max-concurrent` and mails a notice for a new device.

  Auth migration 0.7.0 adds `bk_auth_roles.ip_restricted` and the table `bk_auth_known_devices`. The roles routes take and return `ipRestricted`. `defineSetting` accepts a `guard`, and the settings service refuses a change that locks the person out with `SETTINGS_SELF_LOCKOUT`. `Principal` gains `mfaEnrolBy`.

  Setting keys are kebab-case, so `security.session.idle-minutes` and not `idleMinutes`.

  Managed identities and delegated administration (IDN-02, IDN-03, ROL-09). A user whose `source` is not `local` cannot be renamed, re-mailed, disabled or enabled through the users routes (`USERS_MANAGED_EXTERNALLY`) without the new permission `users.override-external`. The user service gives provider plugins `upsertExternalUser` and `setExternalDisabled`. A role can be assigned for one group only (`groupId`), users have groups (`PUT /users/:id/groups`), and a manager whose roles are limited to groups reaches the users of those groups only (`USERS_OUT_OF_SCOPE`). The users detail has `groups`. Auth migration 0.7.0 also adds `bk_auth_user_roles.scope_group` and `bk_auth_user_groups`.

- bf916e3: Expand then contract (DATA-08): a deploy is now named. The new env key `DEPLOY_ID` and the flag `bieberkit migrate --deploy-id` give every run of one release the same id, so a retry, or a second migrate role that waited for the lock, can no longer finish a contract step that the first run refused. Without it each run still gets a random id. `BK_MIGRATE_REFUSED` lists the steps that wait behind a refused one, `@bieberkit/data` exports `CONTRACT_SAME_DEPLOY`, and `bieberkit check plugin-steps` warns about a contract step with no `after` (`BK_STEP_CONTRACT_NO_AFTER`).

- 16b7239: Entity extensions (PLG-06). A module or plugin adds fields to an entity of another module with `extends: { 'crm.Account': defineExtension({ table, fields, permissions? }) }`. The fields live in a table of the extending plugin (one row for each row of the target, deleted with it), never in the table of the target, and they appear in the create, update, list and detail routes, the field masks, `_meta`, OpenAPI and the generated types of the target. A change of only extension fields moves the `version` of the record. A filter or a sort by an extension field is not supported yet. `@bieberkit/data` exports `defineExtension`, `resolveExtensions`, `extensionsOfSchema` and the read and write helpers, `@bieberkit/server` exports `entitiesOf` and `extensionRefsOf`, `compileEntities` takes `extensions`, and the manifest `tables` of a plugin lists its extension tables, so `bieberkit remove` lists and drops them. Boot errors: `DATA_EXTENSION_TARGET_UNKNOWN`, `DATA_EXTENSION_FIELD_CLASH`, `DATA_EXTENSION_TABLE_CLASH`, `DATA_EXTENSION_INVALID`.

- 7c9da65: The web role keeps the hashed files of the previous release of the admin for 24 hours after a deploy, in `ADMIN_ASSETS_DIR` (`data/admin-assets` by default), and serves a hashed file that its build lacks from there, so a tab that was open at a rolling deploy still finds its chunks. `serveStatic` takes a `retained` folder.

- 28782a9: `f.file()` and `f.image()` make a field that holds the id of a media record. A write is refused at the field unless the file exists, is uploaded and is of a type that the field takes, `_meta` draws the field as a file, and the admin sends the file to the storage with a signed URL. The policy of the admin names the origin of the bucket in `connect-src` and `img-src` when the disk is S3. A disk that cannot sign (the local one) cannot take files from the browser.

- 1aa0d82: A plugin can add to the admin with the `admin` key of `definePlugin`: pages (with a menu entry), widgets for the dashboard and for the detail of an entity, controls for the fields that name them with `admin.widget`, and screens that replace the list or the form of an entity. Each is a `.js` file in the folder `admin` of the package, which the web role serves under the admin; the admin gives it React, Ant Design and its client. A contribution that is not valid, or a file that is missing, stops the boot with all the problems. `_meta` carries `extensions` and fills `menu`.

- a8b3cf2: The admin sends the errors that nothing caught, and the Core Web Vitals of a sample of the visits, to the new public route `POST /api/v1/_client-reports`. The server hands an error to the error reporter as a warning of the source `client` and counts a vital in the metrics. The report has no email, no long number and no id of a record.

- 42f5218: Brand tokens (UI-06, TOK-01 to TOK-03). `bieberkit.config.ts` takes a `theme` key (colors, dark palette, radius, spacing, fonts, dark mode), validated with every problem reported together. `@bieberkit/tokens` gives the defaults and the font stack for Latin, Vietnamese and Chinese, `parseTheme`, `compileAntdTheme`, `cssVariables` and `tailwindTheme`. The web role writes the theme into the admin page as data and CSS variables, and `@bieberkit/admin-antd` draws with it, following the system setting for `darkMode: 'auto'`.

### Patch Changes

- c90bf7e: Notifications are complete on the API side (NTF-01 to NTF-07). The `notifier` service sends to a user, a list or a role inside the caller's transaction, with levels, categories, links, data, dedupe keys, expiry, preferences per category and channel, mail through the outbox, and a `notifications.created` event. The signed-in person lists, counts, reads, reads all, deletes and sets preferences under `/api/v1/notifications/me`. A daily job prunes old and expired notifications (`NOTIFICATIONS_RETENTION_DAYS`).

  Platform: `@bieberkit/queue` types the `schedules` contribution and gives `schedulesOf`, which the scheduler role now runs. The sync driver runs a job from the outbox after the dispatcher's transaction, and `queue.settle()` waits for such jobs. `Mail` gains `prepare(message)` for an outbox intent.

  Breaking for clients of the thin slice: the entity routes of notifications keep only list, get and delete. Creating is `POST /api/v1/notifications/send` with the new permission `notifications.send`. A caller of the sync queue that read a job's effect right after `publish` now awaits `queue.settle()`.

- 288b6b4: Settings are declared (ADR 0030). `@bieberkit/core` exports `defineSetting` and `SettingDef`, and a plugin or module contributes `settings: [...]`; `definePlugin` checks the key prefix. The settings plugin serves the `settings` service (`get(def)` typed by the declaration, cached and flushed after commit, `set`, `reset`) and the routes `GET /api/v1/settings/settings`, `GET/PUT/DELETE .../:key` and `GET /api/v1/settings/public`. Secrets are encrypted with `APP_KEY` and never returned. Tenant values fall back to the global value, then to the default.

  Breaking for clients of the thin slice: the generated entity routes of `settings.Setting` are gone, and an undeclared key is `SETTINGS_UNKNOWN_KEY`. The `bk_settings` table gains `scope` and `secret_value`, and its key is unique for each scope, which a project picks up with `migrate:make`. Server and seed now give the database the key ring of `APP_KEY`, and the test client gains `put`.

- 210b082: Users and roles are complete on the API side (USR-01 to USR-12, ROL-01 to ROL-08). `@bieberkit/auth` gains `createUserService` (list with filters and cursors, detail, create with roles or by invitation, change, disable, delete by anonymizing, sessions, reset and MFA-reset mail) and a role service with batches, duplicate, delete with `reassignTo`, member pages, effective permissions, an MFA warning and an escalation guard. Nobody acts on themselves, and the last active administrator keeps the role. Auth migration 0.6.0 adds `last_sign_in_at`, `deleted_at` and an index on `lower(name)`. `createAuth({ mail })` takes `sendInvite` and `sendMfaReset`.

  Breaking for clients of the thin slice: the users list answers `{ data, meta }` and takes `pageSize` instead of `limit`; `POST /api/v1/roles/roles/:id/assign` and `.../revoke` take `userIds` and answer `results`; `GET /api/v1/roles/permissions` answers objects; deleting a role with members needs `reassignTo`. A role can only be created, changed or given by someone who holds its permissions.

- 31f9423: A new project starts with `pnpm dev`. The root of the project declares `@bieberkit/core`, which `bieberkit.config.ts` imports, and `@types/node`, with `types: ["node"]` in its tsconfig. The plugins are resolved from `apps/server`, where they are installed. An error of Node.js, such as a missing package, is now shown with its message instead of crashing the CLI.

- Updated dependencies [b7300dc]
- Updated dependencies [88a425e]
- Updated dependencies [c90bf7e]
- Updated dependencies [34f5f66]
- Updated dependencies [20908d4]
- Updated dependencies [288b6b4]
- Updated dependencies [210b082]
- Updated dependencies [bf916e3]
- Updated dependencies [16b7239]
- Updated dependencies [ce6f7c3]
- Updated dependencies [7c9da65]
- Updated dependencies [301f5ab]
- Updated dependencies [28782a9]
- Updated dependencies [3bdd7f9]
- Updated dependencies [a0c784c]
- Updated dependencies [1aa0d82]
- Updated dependencies [0089e52]
- Updated dependencies [42f5218]
  - @bieberkit/data@0.3.0
  - @bieberkit/core@0.3.0
  - @bieberkit/queue@0.3.0
  - @bieberkit/mail@0.3.0
  - @bieberkit/http@0.3.0
  - @bieberkit/auth@0.3.0
  - @bieberkit/tokens@0.3.0
  - @bieberkit/cache@0.3.0
  - @bieberkit/storage@0.3.0
  - @bieberkit/log@0.3.0

## 0.2.0

### Minor Changes

- 480c563: Register typed `mail`, `queue` and `cache` services for every process role and seeders, with authentication reset and verification messages sent through the queue. Web processes can dispatch jobs with the database queue without running a worker.

  Give `createTestApp` the same services backed by memory and a sync queue, a readable `mailbox`, and `runOutbox()` to deliver one committed batch explicitly.

  Let modules contribute `subscriptions` that map outbox events to their registered jobs. `applySubscriptions` installs the mappings in process boot, seeders and the test app. Every queue driver rejects a duplicate event mapping with `QUEUE_SUBSCRIPTION_DUPLICATE` instead of silently replacing it.

  Authentication mail inside a transaction uses the built-in `mail.send` outbox mapping so rollback sends nothing and the database queue cannot deadlock the HTTP request. Reject unregistered subscription jobs at registration with `QUEUE_JOB_UNKNOWN`, and release acquired platform, metrics and database resources when boot, seed or test-app initialization fails.

### Patch Changes

- Updated dependencies [7e00afe]
- Updated dependencies [480c563]
  - @bieberkit/auth@0.2.0
  - @bieberkit/cache@0.2.0
  - @bieberkit/mail@0.2.0
  - @bieberkit/queue@0.2.0
  - @bieberkit/http@0.2.0
  - @bieberkit/core@0.2.0
  - @bieberkit/data@0.2.0
  - @bieberkit/log@0.2.0
  - @bieberkit/storage@0.2.0
