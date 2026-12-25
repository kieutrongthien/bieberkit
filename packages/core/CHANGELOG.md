<!--
  BieberKit

  @file        packages/core/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/core.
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

# @bieberkit/core

## 1.2.0

### Minor Changes

- b0e8364: Dead jobs and the log of webhook deliveries are deleted after 30 days (Q-04, WH-05). Before, they stayed for ever. Each has a setting, `queue.dead-retention-days` and `webhooks.retention-days`, which starts from `QUEUE_DEAD_RETENTION_DAYS` and `WEBHOOKS_RETENTION_DAYS`. **The first run after the upgrade deletes what is older than 30 days**: set a longer time before you upgrade if you need older ones. `queue.purge` takes `deadOlderThanMs`; without it dead jobs stay, as before.

## 1.1.0

No changes in this release.

## 1.0.0

No changes in this release.

## 0.7.2

### Patch Changes

- f727da9: A publication can only be written, previewed and published in a language that the site serves (`locales.supported`). Before, an editor could add any language, such as `vi` on a project that serves only `en`, and the preview answered "Preview unavailable" and the public address answered "not found". The framework gets a `locales` service, the pages plugin refuses another language with `PUBLICATION_LOCALE_UNSUPPORTED` and lists the right ones at `GET /api/v1/pages/locales`, and its editor offers only those. A project that serves more languages adds them to `locales.supported` in `bieberkit.config.ts` and to `apps/site/src/locales.ts`.

## 0.7.1

No changes in this release.

## 0.7.0

### Minor Changes

- 0e54351: Each published package carries its docs in `docs/`, stamped with its version, and `@bieberkit/core` carries `docs/llms.txt`, an index of the docs of every package (AI-05). `AGENTS.md` of a new project points at them and at the skills.

- f3c55fb: `@bieberkit/documents` renders printable documents to PDF in the worker as the person who asked (MOD-14, DOC-01 to DOC-08, ADR 0065): `defineDocument` with the entity, the permission and a template file; `POST /api/v1/documents/:name/:id` makes a render, a job on the queue `reports` asks the permission and the record again, and the PDF is private, given by a link of 5 minutes and removed after `documents.retention-hours`. `@bieberkit/documents/react-pdf` renders with `@react-pdf/renderer` on a thread of the worker pool and bundles Noto Sans for English and Vietnamese; Chinese needs a font of the project. A module contributes `documents`; the server registers the jobs `documents.render` and `documents.prune` and a migration makes the table `bk_document_renders`. A project that declares no document registers no job. Core reads `DOCUMENTS_RETENTION_HOURS` (1 to 168, 24 by default). The admin has a Print button on the form screen of an entity with a document, and `@bieberkit/testing` takes `documents: { renderer }` in `createTestApp`.

- 156fd37: `@bieberkit/mcp` serves MCP over stdio and over HTTP on the machine itself, with no SDK. `bieberkit mcp [--port <n>]` offers nine read-only tools to an agent (modules, entities, fields, permissions, routes, workflows, the log of `bieberkit dev`, a check of an entity file and `bieberkit check`) and stops with `BK_MCP_PRODUCTION` in production. `bieberkit dev` keeps what the server prints in `.bieberkit/dev.log`. `@bieberkit/core` exports `readAppEnv`, which reads only the mode of the process (AI-04, MCP-01 to MCP-05).

## 0.6.1

No changes in this release.

## 0.6.0

### Minor Changes

- 4958f26: Render public site pages through the generated composition client and shared block renderer, with a dedicated API origin loader for the site.

- 594f5db: Give generated production sites a readiness delay on shutdown and a failing exit status when requests exceed the shutdown deadline. The site's start command stays the same. Existing generated sites can adopt the updated Nitro entry, its pinned srvx dependency and the Caddy health check interval.

- ab624de: Render canonical metadata and alternate links for published site translations using the validated public site origin.

- f1811d7: Authenticate site-to-API requests with `SITE_SERVICE_TOKEN` on internal connections. Use the verified visitor IP for API rate limits and forward the visitor session without granting permissions to the service token.

  Existing deployments should share the token between web and site and apply the generated proxy header rules and trusted proxy configuration. Set `SITE_URL` and `SITE_REVALIDATE_SECRET` in the web environment as shown in the production example.

## 0.5.0

### Minor Changes

- a7b0273: `bieberkit dev` now answers this machine alone: the API on `localhost` and the metrics on `127.0.0.1`. Before, both listened on every address, so anyone on the same network reached the development server. The `web`, `worker` and `scheduler` roles of production are unchanged.

  **If you reach dev from outside the machine**, such as from a phone, a container or a remote host, set `APP_HOST=0.0.0.0`.

- 2eec295: The options of the media library are settings of the group `media`: the largest file, the allowed types, the quota of a tenant, the hours that a file may wait for its upload, the widths and format of the copies of pictures, and the record of private downloads. The variables `MEDIA_*` hold until an administrator stores a value, so a project that exists changes nothing.

  A service of a plugin reads its options through the new framework service `settingReader`, which the server and `createTestApp` register; `createTestApp` takes `settingValues` for a test. `readSetting` now throws what the container refuses for any reason other than a service that is not registered. A `json` setting that is a list can give `values`.

- b221f35: A setting can name a variable of the server (`env`). The variable holds while nobody has stored a value, so a project that sets it keeps what it has, and a reset in the admin goes back to it. A number can declare `min` and `max`. `readSetting(services, def)` reads a setting with or without the settings plugin. The views of the settings say `env`, `fromServer`, `min` and `max`.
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

## 0.4.1

No changes in this release.

## 0.4.0

### Minor Changes

- e9e15e8: `@bieberkit/content` has its first API (CNT-01 to CNT-03, CNT-05, ADR 0038): rich content as `{ version: 1, blocks }`, checked by `parse`, drawn as HTML by `html` and as React elements by `renderContent` of `@bieberkit/content/react`, with an allowlist for links, images, videos and the blocks that `defineBlock` adds. `@bieberkit/core` has the subpath `@bieberkit/core/errors`, which a browser bundle can import.

## 0.3.0

### Minor Changes

- 88a425e: The audit log is complete on the API side (AUD-01 to AUD-06). The entries list filters by time, action (exact or `prefix*`), entity, record, actor and request. Reads stay inside the tenant of the request. `GET .../entries/:id` returns one entry, and every entry carries its `actor`. `GET .../export?format=csv|ndjson` streams up to `AUDIT_LOG_EXPORT_MAX_ROWS` entries, escapes formula cells, sets `X-Export-Truncated` when it cuts, and is audited itself (new permission `audit-log.export`). `GET .../actions` lists the distinct actions.

  Retention: `bieberkit audit:prune --before <date>` counts first and, with `--yes`, deletes on `MIGRATE_DATABASE_URL` and writes `audit.pruned`. It runs `pruneAuditLog` from `@bieberkit/data/orm` through `pruneAudit` from `@bieberkit/server`.

  Fix: a project loaded a plugin whose short name has a dash (`audit-log`) with the env prefix `AUDIT-LOG_`, while `definePlugin` checks `AUDIT_LOG_`, so such a plugin with env keys could not boot. `@bieberkit/server` now uses `envPrefixOf`, which `@bieberkit/core` exports.

  Breaking for clients of the thin slice: the entries list takes `pageSize` in place of `limit` and answers `meta.nextCursor` in place of `nextCursor`. In a tenant it now shows that tenant's entries only.

- 20908d4: Security policies (POL-01 to POL-05). `@bieberkit/auth` declares the `security.*` settings and reads them on every request through a `PolicyReader` port that `@bieberkit/server` fills from the settings service (ADR 0031). The authenticator enforces an idle and an absolute session limit (`AUTH_SESSION_EXPIRED`), a second factor for everyone with a grace period (`AUTH_MFA_ENROL_REQUIRED`, `mfaEnrolBy` in `GET /users/me`) and a network allowlist for roles flagged `ipRestricted` (`AUTH_NETWORK_DENIED`, audited, fail closed). Sign in revokes the oldest sessions beyond `security.session.max-concurrent` and mails a notice for a new device.

  Auth migration 0.7.0 adds `bk_auth_roles.ip_restricted` and the table `bk_auth_known_devices`. The roles routes take and return `ipRestricted`. `defineSetting` accepts a `guard`, and the settings service refuses a change that locks the person out with `SETTINGS_SELF_LOCKOUT`. `Principal` gains `mfaEnrolBy`.

  Setting keys are kebab-case, so `security.session.idle-minutes` and not `idleMinutes`.

  Managed identities and delegated administration (IDN-02, IDN-03, ROL-09). A user whose `source` is not `local` cannot be renamed, re-mailed, disabled or enabled through the users routes (`USERS_MANAGED_EXTERNALLY`) without the new permission `users.override-external`. The user service gives provider plugins `upsertExternalUser` and `setExternalDisabled`. A role can be assigned for one group only (`groupId`), users have groups (`PUT /users/:id/groups`), and a manager whose roles are limited to groups reaches the users of those groups only (`USERS_OUT_OF_SCOPE`). The users detail has `groups`. Auth migration 0.7.0 also adds `bk_auth_user_roles.scope_group` and `bk_auth_user_groups`.

- 288b6b4: Settings are declared (ADR 0030). `@bieberkit/core` exports `defineSetting` and `SettingDef`, and a plugin or module contributes `settings: [...]`; `definePlugin` checks the key prefix. The settings plugin serves the `settings` service (`get(def)` typed by the declaration, cached and flushed after commit, `set`, `reset`) and the routes `GET /api/v1/settings/settings`, `GET/PUT/DELETE .../:key` and `GET /api/v1/settings/public`. Secrets are encrypted with `APP_KEY` and never returned. Tenant values fall back to the global value, then to the default.

  Breaking for clients of the thin slice: the generated entity routes of `settings.Setting` are gone, and an undeclared key is `SETTINGS_UNKNOWN_KEY`. The `bk_settings` table gains `scope` and `secret_value`, and its key is unique for each scope, which a project picks up with `migrate:make`. Server and seed now give the database the key ring of `APP_KEY`, and the test client gains `put`.

- bf916e3: Expand then contract (DATA-08): a deploy is now named. The new env key `DEPLOY_ID` and the flag `bieberkit migrate --deploy-id` give every run of one release the same id, so a retry, or a second migrate role that waited for the lock, can no longer finish a contract step that the first run refused. Without it each run still gets a random id. `BK_MIGRATE_REFUSED` lists the steps that wait behind a refused one, `@bieberkit/data` exports `CONTRACT_SAME_DEPLOY`, and `bieberkit check plugin-steps` warns about a contract step with no `after` (`BK_STEP_CONTRACT_NO_AFTER`).

- 16b7239: Entity extensions (PLG-06). A module or plugin adds fields to an entity of another module with `extends: { 'crm.Account': defineExtension({ table, fields, permissions? }) }`. The fields live in a table of the extending plugin (one row for each row of the target, deleted with it), never in the table of the target, and they appear in the create, update, list and detail routes, the field masks, `_meta`, OpenAPI and the generated types of the target. A change of only extension fields moves the `version` of the record. A filter or a sort by an extension field is not supported yet. `@bieberkit/data` exports `defineExtension`, `resolveExtensions`, `extensionsOfSchema` and the read and write helpers, `@bieberkit/server` exports `entitiesOf` and `extensionRefsOf`, `compileEntities` takes `extensions`, and the manifest `tables` of a plugin lists its extension tables, so `bieberkit remove` lists and drops them. Boot errors: `DATA_EXTENSION_TARGET_UNKNOWN`, `DATA_EXTENSION_FIELD_CLASH`, `DATA_EXTENSION_TABLE_CLASH`, `DATA_EXTENSION_INVALID`.

- 7c9da65: The web role keeps the hashed files of the previous release of the admin for 24 hours after a deploy, in `ADMIN_ASSETS_DIR` (`data/admin-assets` by default), and serves a hashed file that its build lacks from there, so a tab that was open at a rolling deploy still finds its chunks. `serveStatic` takes a `retained` folder.

## 0.2.0

No changes in this release.
