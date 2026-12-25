<!--
  BieberKit

  @file        packages/testing/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/testing.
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

# @bieberkit/testing

## 1.2.0

### Patch Changes

- b0e8364: Dead jobs and the log of webhook deliveries are deleted after 30 days (Q-04, WH-05). Before, they stayed for ever. Each has a setting, `queue.dead-retention-days` and `webhooks.retention-days`, which starts from `QUEUE_DEAD_RETENTION_DAYS` and `WEBHOOKS_RETENTION_DAYS`. **The first run after the upgrade deletes what is older than 30 days**: set a longer time before you upgrade if you need older ones. `queue.purge` takes `deadOlderThanMs`; without it dead jobs stay, as before.
- Updated dependencies [a1fb2bb]
- Updated dependencies [ff40d94]
- Updated dependencies [a8d429d]
- Updated dependencies [17f5b46]
- Updated dependencies [e692a8b]
- Updated dependencies [3176dd9]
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
  - @bieberkit/mail@1.2.0

## 1.1.0

### Patch Changes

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
  - @bieberkit/content@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/auth@1.0.0
  - @bieberkit/cache@1.0.0
  - @bieberkit/content@1.0.0
  - @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/documents@1.0.0
  - @bieberkit/http@1.0.0
  - @bieberkit/mail@1.0.0
  - @bieberkit/queue@1.0.0
  - @bieberkit/search@1.0.0
  - @bieberkit/storage@1.0.0
  - @bieberkit/transfer@1.0.0
  - @bieberkit/workflows@1.0.0

## 0.7.2

### Patch Changes

- f727da9: A publication can only be written, previewed and published in a language that the site serves (`locales.supported`). Before, an editor could add any language, such as `vi` on a project that serves only `en`, and the preview answered "Preview unavailable" and the public address answered "not found". The framework gets a `locales` service, the pages plugin refuses another language with `PUBLICATION_LOCALE_UNSUPPORTED` and lists the right ones at `GET /api/v1/pages/locales`, and its editor offers only those. A project that serves more languages adds them to `locales.supported` in `bieberkit.config.ts` and to `apps/site/src/locales.ts`.
- Updated dependencies [ae3fc60]
- Updated dependencies [c5efc0f]
- Updated dependencies [f727da9]
- Updated dependencies [2344346]
  - @bieberkit/auth@0.7.2
  - @bieberkit/cache@0.7.2
  - @bieberkit/core@0.7.2
  - @bieberkit/workflows@0.7.2
  - @bieberkit/content@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/documents@0.7.2
  - @bieberkit/http@0.7.2
  - @bieberkit/mail@0.7.2
  - @bieberkit/queue@0.7.2
  - @bieberkit/search@0.7.2
  - @bieberkit/storage@0.7.2
  - @bieberkit/transfer@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [99006d9]
- Updated dependencies [57df08c]
- Updated dependencies [05d4993]
  - @bieberkit/http@0.7.1
  - @bieberkit/workflows@0.7.1
  - @bieberkit/auth@0.7.1
  - @bieberkit/cache@0.7.1
  - @bieberkit/documents@0.7.1
  - @bieberkit/transfer@0.7.1
  - @bieberkit/content@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/mail@0.7.1
  - @bieberkit/queue@0.7.1
  - @bieberkit/search@0.7.1
  - @bieberkit/storage@0.7.1

## 0.7.0

### Minor Changes

- f3c55fb: `@bieberkit/documents` renders printable documents to PDF in the worker as the person who asked (MOD-14, DOC-01 to DOC-08, ADR 0065): `defineDocument` with the entity, the permission and a template file; `POST /api/v1/documents/:name/:id` makes a render, a job on the queue `reports` asks the permission and the record again, and the PDF is private, given by a link of 5 minutes and removed after `documents.retention-hours`. `@bieberkit/documents/react-pdf` renders with `@react-pdf/renderer` on a thread of the worker pool and bundles Noto Sans for English and Vietnamese; Chinese needs a font of the project. A module contributes `documents`; the server registers the jobs `documents.render` and `documents.prune` and a migration makes the table `bk_document_renders`. A project that declares no document registers no job. Core reads `DOCUMENTS_RETENTION_HOURS` (1 to 168, 24 by default). The admin has a Print button on the form screen of an entity with a document, and `@bieberkit/testing` takes `documents: { renderer }` in `createTestApp`.

- e93728e: `defineEntity` takes `retention: { after, from, action }` (anonymize or delete the rows older than a period, PDP-04) and `subjectField` (the `pii` field that names the person of a row, PDP-03). An entity that anonymizes gets a column `anonymized_at`, so a project that adds `retention` with `anonymize`, or `subjectField`, to an existing entity needs a migration for it. `@bieberkit/data/orm` gives `anonymizeRecord` and `subjectWhere`, `@bieberkit/data/schema` gives `retentionOf`, `describeRetention` and `cutoffOf`, and the container has a service `entities`. `@bieberkit/plugin-privacy` adds the job `privacy.retention` (every day at 02:23), the entity `privacy.Request` with the routes below `/api/v1/privacy/requests` (make, start, complete, reject; an access request writes a JSON file of the rows of the person, a deletion anonymizes them when it is completed and spares a record under a legal hold), the permissions `privacy.requests.read` and `privacy.requests.manage` and the setting `privacy.request.due-days`. `bieberkit check` prints the rule of each entity in the inventory and reports `BK_PII_NO_RETENTION` for a `pii` field whose entity has none: a warning, or an error with `requireRetention: true` in the options of the privacy plugin. The plugin has an admin screen at `/privacy-requests` (list with due dates and overdue marks, new request, start, complete, reject with a reason, and the details with the file and what the answer left out), in English, Vietnamese and Chinese.

- 5988424: `createTestApp` opens its database with the new `openTestDatabase`: SQLite by default, or a database on the PostgreSQL or MySQL server when `BK_TEST_DIALECT=postgres|mysql`, so a whole suite can run on each dialect with no edit. `describeEntityPermissions` registers the permission and tenant matrix of `@bieberkit/auth/testing` for each entity that has a generated API, and `TestApp.actingWith(user, permissions)` calls as a user who holds exactly the permissions given (TST-04).

- 7c5a932: `createTestApp` has the search of the project: `app.search` and the service `search`, kept right by the job that every write event starts. A test makes a write findable with `app.runOutbox()`.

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

## 0.6.1

### Patch Changes

- @bieberkit/auth@0.6.1
  - @bieberkit/cache@0.6.1
  - @bieberkit/content@0.6.1
  - @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1
  - @bieberkit/http@0.6.1
  - @bieberkit/mail@0.6.1
  - @bieberkit/queue@0.6.1
  - @bieberkit/storage@0.6.1
  - @bieberkit/transfer@0.6.1

## 0.6.0

### Minor Changes

- f8dcdec: Register plugin content blocks through `definePlugin` using the types from `@bieberkit/content/plugin`. Use the plugin's short name as the block namespace and export the same `blocks` from a browser-safe `./content` package entry. The server validates publication writes and exposes framework-free HTML rendering through `services.content`.

  New projects wire the portable blocks into admin previews and server rendering. To use plugin blocks in an existing project, add `bieberkitContent()` from `bieberkit/content-vite` to its admin and site Vite configs. Copy the `virtual:bieberkit/content-blocks` type declaration from the new scaffold, then import `blocks` and pass it as `contentBlocks` to `startAdmin` and as `blocks` to the site's `createContent`.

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
  - @bieberkit/content@0.6.0
  - @bieberkit/http@0.6.0
  - @bieberkit/core@0.6.0
  - @bieberkit/auth@0.6.0
  - @bieberkit/cache@0.6.0
  - @bieberkit/transfer@0.6.0
  - @bieberkit/data@0.6.0
  - @bieberkit/mail@0.6.0
  - @bieberkit/queue@0.6.0
  - @bieberkit/storage@0.6.0

## 0.5.0

### Minor Changes

- 2eec295: The options of the media library are settings of the group `media`: the largest file, the allowed types, the quota of a tenant, the hours that a file may wait for its upload, the widths and format of the copies of pictures, and the record of private downloads. The variables `MEDIA_*` hold until an administrator stores a value, so a project that exists changes nothing.

  A service of a plugin reads its options through the new framework service `settingReader`, which the server and `createTestApp` register; `createTestApp` takes `settingValues` for a test. `readSetting` now throws what the container refuses for any reason other than a service that is not registered. A `json` setting that is a list can give `values`.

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

- Updated dependencies [d20625f]
- Updated dependencies [a7b0273]
- Updated dependencies [e391d7e]
- Updated dependencies [692b8de]
- Updated dependencies [ecc1d57]
- Updated dependencies [6c78e87]
- Updated dependencies [ce133b2]
- Updated dependencies [562c0e7]
- Updated dependencies [a8208cf]
- Updated dependencies [cc8a46d]
- Updated dependencies [71e990a]
- Updated dependencies [2eec295]
- Updated dependencies [cf14a97]
- Updated dependencies [3019c24]
- Updated dependencies [5de2dd2]
- Updated dependencies [91403f2]
- Updated dependencies [6e4bb6f]
- Updated dependencies [7d59930]
- Updated dependencies [b221f35]
- Updated dependencies [3e2d50f]
- Updated dependencies [5f16191]
- Updated dependencies [ca146f4]
- Updated dependencies [f3bc2e0]
- Updated dependencies [2b54cc2]
- Updated dependencies [e7372de]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
- Updated dependencies [9920490]
- Updated dependencies [e73b6ee]
- Updated dependencies [1c99ae7]
- Updated dependencies [02b9621]
  - @bieberkit/data@0.5.0
  - @bieberkit/core@0.5.0
  - @bieberkit/http@0.5.0
  - @bieberkit/transfer@0.5.0
  - @bieberkit/storage@0.5.0
  - @bieberkit/auth@0.5.0
  - @bieberkit/cache@0.5.0
  - @bieberkit/queue@0.5.0
  - @bieberkit/mail@0.5.0

## 0.4.1

### Patch Changes

- @bieberkit/auth@0.4.1
  - @bieberkit/cache@0.4.1
  - @bieberkit/core@0.4.1
  - @bieberkit/data@0.4.1
  - @bieberkit/http@0.4.1
  - @bieberkit/mail@0.4.1
  - @bieberkit/queue@0.4.1
  - @bieberkit/storage@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies [a62b594]
- Updated dependencies [e9e15e8]
- Updated dependencies [3d9182a]
  - @bieberkit/auth@0.4.0
  - @bieberkit/http@0.4.0
  - @bieberkit/core@0.4.0
  - @bieberkit/cache@0.4.0
  - @bieberkit/data@0.4.0
  - @bieberkit/mail@0.4.0
  - @bieberkit/queue@0.4.0
  - @bieberkit/storage@0.4.0

## 0.3.0

### Minor Changes

- b7300dc: Audit for an enterprise (AUD-07 to AUD-09). `AUDIT_LOG_MIRROR=true` copies every audit entry to the log after commit as one line with `audit: true`, through the outbox and a worker job. The entries list and the export take `after=<id>` to read oldest first, each entry once, with `meta.nextAfter` to resume. Legal holds (`POST`, `GET` and `DELETE /api/v1/audit-log/holds`, new permission `audit-log.hold`) keep entries from `bieberkit audit:prune`, which now says how many it kept. Data migration step 0.5.0 adds the table `bk_audit_holds` (ADR 0032). `pruneAuditLog` returns `kept`, and `createDatabase` takes `auditMirror`.

- 1ba8b1a: Media is complete on the API side (MED-01 to MED-08). Files belong to a tenant and live at `<visibility>/<tenant>/media/<id>/<filename>`. The visibility is fixed when the record is made. `GET .../:id/url` gives a public URL, a signed URL, or on a disk that cannot sign the new `GET .../:id/content` stream. Deleting a record removes its object after commit through the outbox, and a scheduled job removes files left `pending` after `MEDIA_PENDING_TTL_HOURS`. Confirm stores a SHA-256 checksum, keeps refused uploads as `rejected` and emits `media.file.confirmed`. Files have `alt`, `description`, folders (`/api/v1/media/folders`, at most 8 deep) and tags. The list filters by name prefix, kind, folder, status, visibility, size and creation, and the size, type and tenant quota limits are checked before a signed URL is given.

  `createTestApp` takes `disk`, the options of its memory disk.

  Breaking for clients of the thin slice: the generated entity routes of `media.Media` are replaced by the plugin's own routes. Their paths stay, the body of create takes only the fields above, and `PATCH` changes metadata only. `pathOf` now takes the tenant. A refused upload is `rejected`, not `pending`.

- 34f5f66: Operations for an enterprise (OPS-01 to OPS-06). The mail and delete routes of the base plugins honor `Idempotency-Key`; a `DELETE` route may now be `idempotent`, and a 204 is replayed. Invitations and the audit export are limited per person (`limitActor`, `AUTH_ACTION_LIMITED`). `GET /api/v1/settings/export` and `POST /api/v1/settings/import?dryRun=true` carry settings between environments, with secrets left out. `MEDIA_AUDIT_DOWNLOADS=true` audits the reading of private files. New indexes keep the lists of users and of the audit log off full scans (data step 0.5.0, auth migration 0.7.0), and `@bieberkit/testing` exports `planOf`, `fullScans` and `analyze` for tests of a query plan. The lists of users, media and the audit log are tested at 100 000 rows on the three dialects.

- 16b7239: Entity extensions (PLG-06). A module or plugin adds fields to an entity of another module with `extends: { 'crm.Account': defineExtension({ table, fields, permissions? }) }`. The fields live in a table of the extending plugin (one row for each row of the target, deleted with it), never in the table of the target, and they appear in the create, update, list and detail routes, the field masks, `_meta`, OpenAPI and the generated types of the target. A change of only extension fields moves the `version` of the record. A filter or a sort by an extension field is not supported yet. `@bieberkit/data` exports `defineExtension`, `resolveExtensions`, `extensionsOfSchema` and the read and write helpers, `@bieberkit/server` exports `entitiesOf` and `extensionRefsOf`, `compileEntities` takes `extensions`, and the manifest `tables` of a plugin lists its extension tables, so `bieberkit remove` lists and drops them. Boot errors: `DATA_EXTENSION_TARGET_UNKNOWN`, `DATA_EXTENSION_FIELD_CLASH`, `DATA_EXTENSION_TABLE_CLASH`, `DATA_EXTENSION_INVALID`.

### Patch Changes

- c90bf7e: Notifications are complete on the API side (NTF-01 to NTF-07). The `notifier` service sends to a user, a list or a role inside the caller's transaction, with levels, categories, links, data, dedupe keys, expiry, preferences per category and channel, mail through the outbox, and a `notifications.created` event. The signed-in person lists, counts, reads, reads all, deletes and sets preferences under `/api/v1/notifications/me`. A daily job prunes old and expired notifications (`NOTIFICATIONS_RETENTION_DAYS`).

  Platform: `@bieberkit/queue` types the `schedules` contribution and gives `schedulesOf`, which the scheduler role now runs. The sync driver runs a job from the outbox after the dispatcher's transaction, and `queue.settle()` waits for such jobs. `Mail` gains `prepare(message)` for an outbox intent.

  Breaking for clients of the thin slice: the entity routes of notifications keep only list, get and delete. Creating is `POST /api/v1/notifications/send` with the new permission `notifications.send`. A caller of the sync queue that read a job's effect right after `publish` now awaits `queue.settle()`.

- 288b6b4: Settings are declared (ADR 0030). `@bieberkit/core` exports `defineSetting` and `SettingDef`, and a plugin or module contributes `settings: [...]`; `definePlugin` checks the key prefix. The settings plugin serves the `settings` service (`get(def)` typed by the declaration, cached and flushed after commit, `set`, `reset`) and the routes `GET /api/v1/settings/settings`, `GET/PUT/DELETE .../:key` and `GET /api/v1/settings/public`. Secrets are encrypted with `APP_KEY` and never returned. Tenant values fall back to the global value, then to the default.

  Breaking for clients of the thin slice: the generated entity routes of `settings.Setting` are gone, and an undeclared key is `SETTINGS_UNKNOWN_KEY`. The `bk_settings` table gains `scope` and `secret_value`, and its key is unique for each scope, which a project picks up with `migrate:make`. Server and seed now give the database the key ring of `APP_KEY`, and the test client gains `put`.

- 210b082: Users and roles are complete on the API side (USR-01 to USR-12, ROL-01 to ROL-08). `@bieberkit/auth` gains `createUserService` (list with filters and cursors, detail, create with roles or by invitation, change, disable, delete by anonymizing, sessions, reset and MFA-reset mail) and a role service with batches, duplicate, delete with `reassignTo`, member pages, effective permissions, an MFA warning and an escalation guard. Nobody acts on themselves, and the last active administrator keeps the role. Auth migration 0.6.0 adds `last_sign_in_at`, `deleted_at` and an index on `lower(name)`. `createAuth({ mail })` takes `sendInvite` and `sendMfaReset`.

  Breaking for clients of the thin slice: the users list answers `{ data, meta }` and takes `pageSize` instead of `limit`; `POST /api/v1/roles/roles/:id/assign` and `.../revoke` take `userIds` and answer `results`; `GET /api/v1/roles/permissions` answers objects; deleting a role with members needs `reassignTo`. A role can only be created, changed or given by someone who holds its permissions.

- Updated dependencies [b7300dc]
- Updated dependencies [88a425e]
- Updated dependencies [c90bf7e]
- Updated dependencies [34f5f66]
- Updated dependencies [20908d4]
- Updated dependencies [288b6b4]
- Updated dependencies [210b082]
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
  - @bieberkit/queue@0.3.0
  - @bieberkit/mail@0.3.0
  - @bieberkit/http@0.3.0
  - @bieberkit/auth@0.3.0
  - @bieberkit/cache@0.3.0
  - @bieberkit/storage@0.3.0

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
  - @bieberkit/storage@0.2.0
