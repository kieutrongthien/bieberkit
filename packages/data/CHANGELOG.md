<!--
  BieberKit

  @file        packages/data/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/data.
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

# @bieberkit/data

## 1.2.0

### Minor Changes

- 53399cd: A required text refuses a value of white space only (SCH-09). Before, `{"name": "   "}` was stored for `f.string({ min: 1 })`. The routes, the imports and the forms of the admin now answer `required` at the field, also for a field that its `requiredWhen` asks for, a required custom field and the name of a person. Nothing is trimmed, an empty text is still for `min` to judge, and an optional field takes what it took. **A client that sends spaces to pass a required field now gets 400.** Stored rows stay as they are; an update that sends such a value again is refused. The OpenAPI document has a `pattern` for these fields.

### Patch Changes

- 05adaf5: A deadlock on MySQL or MariaDB no longer loses events of the outbox (MOD-18, ADR 0010). When the server ended the transaction of the dispatcher while it deleted the delivered rows, only the delete was tried again: the jobs of the batch were gone with the transaction, the row was deleted all the same, and the batch was counted as delivered. The whole batch now starts again from the claim, on every database, up to five times. A subscriber may get an event twice, as before (at least once).
- 439fa00: A filter with a value that no column can hold is a 400 `DATA_QUERY_INVALID` (SEC-04): a day that does not exist, such as `filter[day][eq]=2026-02-31` or `yesterday`, an instant outside of the years 1 to 9999, and a number that is too large to be one. Before, PostgreSQL and MySQL answered most of them with an error, so the request was a 500, and SQLite answered an empty or a wrong list.
- 38c2462: A list that is sorted by a long text goes on to its next page: a cursor may be 8,192 characters (`MAX_CURSOR_LENGTH`) in the place of 1,024 (DATA-11). Before, some 250 letters with Vietnamese marks were enough for a 500. A text that is longer still is a 400 `DATA_CURSOR_INVALID` that says to sort by a shorter field, and a page that is asked for by its number works.
- b703703: `processOnce` throws a unique violation that comes from the handler, so the event is delivered again (MOD-18). Before, it took any unique violation for "this event was already handled": it answered `false`, rolled the handler back, and the event was lost.
- 467167c: The ETag of one record is `W/"<version>-<digest of the answer>"` in the place of `W/"<version>"` (API-08). Before, a caller who lost the right to a field still got a 304 for the copy that had it. `If-Match` takes the new tag, the old one and a bare version, so a client that sends back what it read changes nothing. A client that cut the version out of the tag reads `version` of the record instead.
- 21fdcd2: The search of a list (`q`) finds `_`, `%` and `\` as the characters that they are, so `nguyen_v` finds `nguyen_van` (UI-11). Before, the signs were left out of the text. A filter of the data layer has `$startsWith`, which takes a text as it is and reads the index as `$like` does.
- Updated dependencies [b0e8364]
  - @bieberkit/core@1.2.0

## 1.1.0

### Minor Changes

- 7769a79: `bieberkit dev` makes the tables with the migrations of the project and with nothing else (ADR 0069), so `dev` and `migrate` no longer disagree about a database. With no migration it writes and applies `initial`, and with entities that differ from the snapshot it stops with `BK_DEV_MIGRATION_PENDING` and says to run `bieberkit migrate:make`. A database that an earlier `dev` made, with every table of the entities, takes `initial` as run. New: `migrateDevelopment`, `projectHeader` (moved from the CLI), and `Migrator.hasMigrations()` and `Migrator.drifted()`. `migrate:make` and the migration that `dev` writes both have the header of the project. `add` names the migration of the tables of the plugin.

  To update a project that runs `dev`: after changing an entity run `bieberkit migrate:make <name>` before `bieberkit dev`. A development database that has only some of the tables is rebuilt once.

### Patch Changes

- 24c5dfd: `migrate` answers `DATA_MIGRATION_OBJECT_EXISTS` (409), with a way out, when a table or a column that a migration makes is already in the database, as it is on a database that `bieberkit dev` made. It was an unexpected error with the text of the driver, and nothing was marked as run.
- @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/core@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [f727da9]
  - @bieberkit/core@0.7.2

## 0.7.1

### Patch Changes

- @bieberkit/core@0.7.1

## 0.7.0

### Minor Changes

- 1477a26: `emitEvent` takes `realtime: { toUser }`, which makes the event a realtime signal for that person only (RT-01, ADR 0059). `signalOf` and `RealtimeSignal` turn an outbox row into the signal, which never holds the payload. `bk_outbox` gets one nullable column, `realtime_user_id`, through an expand step: a project that exists runs the migrate role as usual and needs no change in its code.

- e93728e: `defineEntity` takes `retention: { after, from, action }` (anonymize or delete the rows older than a period, PDP-04) and `subjectField` (the `pii` field that names the person of a row, PDP-03). An entity that anonymizes gets a column `anonymized_at`, so a project that adds `retention` with `anonymize`, or `subjectField`, to an existing entity needs a migration for it. `@bieberkit/data/orm` gives `anonymizeRecord` and `subjectWhere`, `@bieberkit/data/schema` gives `retentionOf`, `describeRetention` and `cutoffOf`, and the container has a service `entities`. `@bieberkit/plugin-privacy` adds the job `privacy.retention` (every day at 02:23), the entity `privacy.Request` with the routes below `/api/v1/privacy/requests` (make, start, complete, reject; an access request writes a JSON file of the rows of the person, a deletion anonymizes them when it is completed and spares a record under a legal hold), the permissions `privacy.requests.read` and `privacy.requests.manage` and the setting `privacy.request.due-days`. `bieberkit check` prints the rule of each entity in the inventory and reports `BK_PII_NO_RETENTION` for a `pii` field whose entity has none: a warning, or an error with `requireRetention: true` in the options of the privacy plugin. The plugin has an admin screen at `/privacy-requests` (list with due dates and overdue marks, new request, start, complete, reject with a reason, and the details with the file and what the answer left out), in English, Vietnamese and Chinese.

### Patch Changes

- 601a1ad: Move MikroORM from 7.2.9 to 7.2.13, with `kysely` 0.29.9 and `better-sqlite3` 13.2.0 that it depends on. A project that pins `@mikro-orm/*`, `kysely` or `better-sqlite3` itself must use the same versions, so that there is one copy of each.

  Add the rule `shadow-writes` to `bieberkit check`: a native write (`nativeUpdate`, `nativeInsert`, `insert`, `insertMany`) that sets a compared field and leaves its shadow column out is `BK_DATA_SHADOW_NATIVE_WRITE`, an error (DATA-21). Use `bulkInsert` and `bulkUpdate`, or a `bieberkit-ignore` comment with the reason. A project whose code has such a call now fails `bieberkit check` until it is fixed.

  Run the server image of a new project on `dhi.io/node:26`, pinned by digest, as user 1000 and with no shell (SEC-18). The folders of the volumes are now made in the build stage and copied with their owner, and the Dockerfile no longer fails on a project that has no `migrations/` folder yet. The SQLite `compose.prod.yaml` mounts its data volume at `/app/data` again: it was read as one volume at `/app/storage - data`. A project that exists must copy the new `Dockerfile` and fix the `volumes` of `x-app` in its `compose.prod.yaml`, as `create-bieberkit` writes them now.

- f0fd666: Move MikroORM from 7.2.13 to 7.2.14, which depends on `mysql2` 3.25.0. 7.2.13 pinned 3.24.6 exactly, which has a vulnerability. `kysely` 0.29.9 and `better-sqlite3` 13.2.0 stay. A project that pins `@mikro-orm/*` or `mysql2` itself must use the same versions.

- Updated dependencies [0e54351]
- Updated dependencies [f3c55fb]
- Updated dependencies [156fd37]
  - @bieberkit/core@0.7.0

## 0.6.1

### Patch Changes

- @bieberkit/core@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [4958f26]
- Updated dependencies [594f5db]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
  - @bieberkit/core@0.6.0

## 0.5.0

### Minor Changes

- ce133b2: `defineEntity` takes `importKey`: the name of one field with `.unique()` of the kind `string`, `email` or `int`, by which an import matches a row with a record (IO-03). Another field is refused with `DATA_ENTITY_IMPORT_KEY`. Nothing in a project has to change.
- 3e2d50f: A project with `tenancy.mode: 'single'` has one default tenant (CFG-11, ADR 0041). An entity with `tenant: true`, such as the files of `media`, works there without `X-Tenant`; before, every such request was `400 DATA_TENANT_REQUIRED`.

  - No migration: the tables of every project already have the tenant columns.
  - `@bieberkit/data/orm` exports `DEFAULT_TENANT` and `setDefaultTenant()`.
  - Roles, settings and the audit log are unchanged: the default tenant is not the tenant of the request.

### Patch Changes

- d20625f: **Data loss and wrong results, between tenant entities** (ADR 0048). A relation between two entities with `tenant: true` was run wrongly by the ORM in every condition but one, and no schema changes with this fix.

  **Check your data if your project has such relations.** A native update, a native delete or a query builder with a condition on the id of a relation, such as `em.nativeDelete(Note, { desk: { id: { $ne: x } } })`, was run on `tenant_id`: it named **every row of the tenant**. Search your code and your jobs for `nativeDelete`, `nativeUpdate`, `bulkUpdate` and `createQueryBuilder` with a condition on a relation, and compare what they were to change with what is in the database and in a backup. The framework and its plugins run no such statement of their own.

  Also fixed:

  - `populate` and `collection.init()` of a `hasMany` gave an empty collection with no error. Code that took "no children" from it saw wrong data.
  - `{ desk: { $nin: [id] } }` in a find answered every row. `{ desk: { $in } }`, `{ desk: entity }` answered no row. `{ desk: id }`, `$eq` and `$ne` threw.
  - `filter[deskId][eq|ne|in|null]` of the API, the aggregate route with such a filter, and the scope of a role that names a relation answered 500.

  Not covered: a condition given to `join` or `having` of a query builder, other than in the form `{ relation: { id } }`.

- ecc1d57: An application with `f.hasOne()` did not start (`1:1 which is incompatible with its owning side ... m:1`). The `belongsTo` that points back is now compiled as the owning side of the one to one. It must be `.unique()`; without it the start is refused with `DATA_ENTITY_INVALID`, which says so. The tables, keys and indexes are the same with and without the `hasOne`.
- 562c0e7: Why a row of an import failed is said in the language of the admin: English, Vietnamese or Chinese, in the list of problems and in the file of the failed rows, which also names the columns in that language. The admin sends its language with the check of a file (`POST /api/v1/transfers/imports/:id/check` takes `language`). The answers of the API are otherwise unchanged, and stay in English.

  - A transfer of your own says its refusals with `import.messages`, by language and by the code of the error. Without a sentence, a refusal keeps its own words.
  - `ValidationIssue` has `params`, the values of the rule that failed, and `ValidationFailed` keeps its `issues` on the server.

  Nothing to change in a project that exists. If a test of yours compares the issues of a validator exactly, they now have `params`.

- cf14a97: An optional relation between two tenant entities (`f.belongsTo(...).optional()`) works. Its foreign key holds the tenant, and the ORM had the database empty both columns when the record that was pointed at was deleted: MySQL did not make the table, and PostgreSQL and SQLite answered 500. The key now has the rule `no action`: while a record is pointed at, deleting it answers 409 `HTTP_CONFLICT`. Empty the links first. `orm.properties` with `deleteRule: 'set null'` on such a relation is refused; `cascade` is allowed. A record that is only marked as deleted is not affected, and a relation with a key of one column keeps `set null` (ADR 0046).

  What a project that exists does (PostgreSQL and SQLite; MySQL never made such a table):

  - Run `bieberkit migrate:make` and keep the migration. A development server also changes the tables as it starts.
  - PostgreSQL: each such key is dropped and added again. No row changes.
  - SQLite: each table with such a relation is made again and its rows copied. The migration reports `drop-table` and `rename`, so run `bieberkit migrate --allow-destructive`, after a backup. No row is lost: the migrator runs it with foreign keys off and checks them before it commits.

- 6e4bb6f: The check of references (DATA-20) reads in the transaction of the write. Inside `runInTransaction` it read on a connection of its own: a write of a relation never ended on SQLite, and on PostgreSQL and MySQL a record that the same transaction had written could not be pointed at. A reference to another tenant is refused as before. Nothing in a project has to change.
- ca146f4: A record that points at a soft-deleted one stays usable. With a required relation it was gone from lists, and reading, changing or deleting it answered 404. With an optional relation its id read `null`, although the database kept it. It is now listed, read, changed and deleted, with the id that it holds. The deleted record itself stays hidden, `include` answers `null` for it, and no write may newly point at it. The tenant filter is not changed.

  For a project that exists: no schema change. Records that were hidden show again. Code that relied on that, or on a `null` id, must now ask whether the target is there. With `em.find` and `populate` of your own, a relation to a soft-deleted record is loaded, with its `deletedAt` set.

- f3bc2e0: SQLite: a foreign key of two columns is read back as one key. In development the server rebuilt every table with such a key (each tenant relation) at each start, outside a transaction; now a schema that has not changed has nothing to update. The first start after this change brings the tables up to date once, and no row is lost.
- Updated dependencies [a7b0273]
- Updated dependencies [2eec295]
- Updated dependencies [b221f35]
- Updated dependencies [5f16191]
- Updated dependencies [e7372de]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
  - @bieberkit/core@0.5.0

## 0.4.1

### Patch Changes

- @bieberkit/core@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies [e9e15e8]
  - @bieberkit/core@0.4.0

## 0.3.0

### Minor Changes

- b7300dc: Audit for an enterprise (AUD-07 to AUD-09). `AUDIT_LOG_MIRROR=true` copies every audit entry to the log after commit as one line with `audit: true`, through the outbox and a worker job. The entries list and the export take `after=<id>` to read oldest first, each entry once, with `meta.nextAfter` to resume. Legal holds (`POST`, `GET` and `DELETE /api/v1/audit-log/holds`, new permission `audit-log.hold`) keep entries from `bieberkit audit:prune`, which now says how many it kept. Data migration step 0.5.0 adds the table `bk_audit_holds` (ADR 0032). `pruneAuditLog` returns `kept`, and `createDatabase` takes `auditMirror`.

- 88a425e: The audit log is complete on the API side (AUD-01 to AUD-06). The entries list filters by time, action (exact or `prefix*`), entity, record, actor and request. Reads stay inside the tenant of the request. `GET .../entries/:id` returns one entry, and every entry carries its `actor`. `GET .../export?format=csv|ndjson` streams up to `AUDIT_LOG_EXPORT_MAX_ROWS` entries, escapes formula cells, sets `X-Export-Truncated` when it cuts, and is audited itself (new permission `audit-log.export`). `GET .../actions` lists the distinct actions.

  Retention: `bieberkit audit:prune --before <date>` counts first and, with `--yes`, deletes on `MIGRATE_DATABASE_URL` and writes `audit.pruned`. It runs `pruneAuditLog` from `@bieberkit/data/orm` through `pruneAudit` from `@bieberkit/server`.

  Fix: a project loaded a plugin whose short name has a dash (`audit-log`) with the env prefix `AUDIT-LOG_`, while `definePlugin` checks `AUDIT_LOG_`, so such a plugin with env keys could not boot. `@bieberkit/server` now uses `envPrefixOf`, which `@bieberkit/core` exports.

  Breaking for clients of the thin slice: the entries list takes `pageSize` in place of `limit` and answers `meta.nextCursor` in place of `nextCursor`. In a tenant it now shows that tenant's entries only.

- 34f5f66: Operations for an enterprise (OPS-01 to OPS-06). The mail and delete routes of the base plugins honor `Idempotency-Key`; a `DELETE` route may now be `idempotent`, and a 204 is replayed. Invitations and the audit export are limited per person (`limitActor`, `AUTH_ACTION_LIMITED`). `GET /api/v1/settings/export` and `POST /api/v1/settings/import?dryRun=true` carry settings between environments, with secrets left out. `MEDIA_AUDIT_DOWNLOADS=true` audits the reading of private files. New indexes keep the lists of users and of the audit log off full scans (data step 0.5.0, auth migration 0.7.0), and `@bieberkit/testing` exports `planOf`, `fullScans` and `analyze` for tests of a query plan. The lists of users, media and the audit log are tested at 100 000 rows on the three dialects.

- bf916e3: Expand then contract (DATA-08): a deploy is now named. The new env key `DEPLOY_ID` and the flag `bieberkit migrate --deploy-id` give every run of one release the same id, so a retry, or a second migrate role that waited for the lock, can no longer finish a contract step that the first run refused. Without it each run still gets a random id. `BK_MIGRATE_REFUSED` lists the steps that wait behind a refused one, `@bieberkit/data` exports `CONTRACT_SAME_DEPLOY`, and `bieberkit check plugin-steps` warns about a contract step with no `after` (`BK_STEP_CONTRACT_NO_AFTER`).

- 16b7239: Entity extensions (PLG-06). A module or plugin adds fields to an entity of another module with `extends: { 'crm.Account': defineExtension({ table, fields, permissions? }) }`. The fields live in a table of the extending plugin (one row for each row of the target, deleted with it), never in the table of the target, and they appear in the create, update, list and detail routes, the field masks, `_meta`, OpenAPI and the generated types of the target. A change of only extension fields moves the `version` of the record. A filter or a sort by an extension field is not supported yet. `@bieberkit/data` exports `defineExtension`, `resolveExtensions`, `extensionsOfSchema` and the read and write helpers, `@bieberkit/server` exports `entitiesOf` and `extensionRefsOf`, `compileEntities` takes `extensions`, and the manifest `tables` of a plugin lists its extension tables, so `bieberkit remove` lists and drops them. Boot errors: `DATA_EXTENSION_TARGET_UNKNOWN`, `DATA_EXTENSION_FIELD_CLASH`, `DATA_EXTENSION_TABLE_CLASH`, `DATA_EXTENSION_INVALID`.

- 301f5ab: A field may say when it is shown and when it is required: `f.string(...).optional().admin({ visibleWhen: { field: 'active', eq: false }, requiredWhen: { field: 'active', eq: false } })`. A condition is data (`eq`, `ne`, `in`, `set`, `all`, `any`, `not`). The routes of an entity drop a hidden field and refuse a required one at the field, on create, update and bulk update. `_meta` carries the conditions and the form follows them as the person types. `defineEntity` refuses a condition that names an unknown field.

- 28782a9: `f.file()` and `f.image()` make a field that holds the id of a media record. A write is refused at the field unless the file exists, is uploaded and is of a type that the field takes, `_meta` draws the field as a file, and the admin sends the file to the storage with a signed URL. The policy of the admin names the origin of the bucket in `connect-src` and `img-src` when the disk is S3. A disk that cannot sign (the local one) cannot take files from the browser.

- 3bdd7f9: `f.hasMany(() => Line).inline()` is now part of the record in the API: the body of a create and an update takes `lines: [{ id?, ... }]`, the answer gives them, they are saved in the transaction of the record with the permissions of the line entity, and a change of them moves the version of the record. `_meta` describes the collection and the admin edits it as a table inside the form. A save of a row now drops the cached row, which showed old values when the row was opened again.

- 1aa0d82: A plugin can add to the admin with the `admin` key of `definePlugin`: pages (with a menu entry), widgets for the dashboard and for the detail of an entity, controls for the fields that name them with `admin.widget`, and screens that replace the list or the form of an entity. Each is a `.js` file in the folder `admin` of the package, which the web role serves under the admin; the admin gives it React, Ant Design and its client. A contribution that is not valid, or a file that is missing, stops the boot with all the problems. `_meta` carries `extensions` and fills `menu`.

- 0089e52: `.searchable()` on a string or an email folds it (`ci_ai` unless it says `ci`) and a list of an entity with a searchable, indexed field takes `q`: the rows where one of the fields starts with the text, whatever the case and the diacritics. `_meta` lists the searchable fields and the field that names a row of a relation. The admin picks a relation by typing, and a list names the related row. `include` together with `fields` gives the included row whole; it was a `500`.

### Patch Changes

- Updated dependencies [88a425e]
- Updated dependencies [20908d4]
- Updated dependencies [288b6b4]
- Updated dependencies [bf916e3]
- Updated dependencies [16b7239]
- Updated dependencies [7c9da65]
  - @bieberkit/core@0.3.0

## 0.2.0

### Patch Changes

- @bieberkit/core@0.2.0
