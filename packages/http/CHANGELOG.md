<!--
  BieberKit

  @file        packages/http/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/http.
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

# @bieberkit/http

## 1.2.0

### Minor Changes

- 53399cd: A required text refuses a value of white space only (SCH-09). Before, `{"name": "   "}` was stored for `f.string({ min: 1 })`. The routes, the imports and the forms of the admin now answer `required` at the field, also for a field that its `requiredWhen` asks for, a required custom field and the name of a person. Nothing is trimmed, an empty text is still for `min` to judge, and an optional field takes what it took. **A client that sends spaces to pass a required field now gets 400.** Stored rows stay as they are; an update that sends such a value again is refused. The OpenAPI document has a `pattern` for these fields.
- bb75a3a: A job that passes its `timeoutMs` is told to stop (Q-16, ADR 0071). Before, it went on while its retry started. The handler gets `context.signal`, which is aborted at the timeout, and the next delivery waits until the handler has ended, at most 10 seconds. `http.fetch` takes a `signal`. A bulk call, an export and the delivery of a webhook listen to it: a bulk call that runs out of time now changes no row. A handler needs no change; a test that builds a `JobContext` by hand has to add a `signal`.

### Patch Changes

- a1fb2bb: The aggregate route refuses a filter by a field that the caller may not read, with 403, as the list does (AUTHZ-03). Before, the count of a filter told what the field held.
- ff40d94: A bulk update that names a file is refused when the file is not there, was not uploaded or is of a type that the field does not take, as an update of one record is (UI-11). The check is made at the request, before any row changes or a job is queued.
- a8d429d: A realtime stream asks for its session every 25 seconds on a busy stream too (RT-01). Before, a stream that got a signal more often than that was never checked, and stayed open after the sign out.
- 17f5b46: The circuit breaker of `http.fetch` takes the next call as its trial when a trial ended in `HTTP_FETCH_BLOCKED`, and closes when the trial ended in `HTTP_FETCH_TOO_LARGE`, because the host answered (WH-04). Before, both left the host refused with `HTTP_FETCH_CIRCUIT_OPEN` until the process was started again.
- 2a77760: A file of the admin with a hash in its name does not count for the 1,200 requests a minute of an address (SEC-10). Before, some 30 opened screens in a minute from one office were enough for a 429, and the screen did not load. The page, the API and a name that is not a file still count. A handler that is given to `mount` or `fallback` can leave out requests of its own with `uncounted`.
- 4b08e5e: An `Idempotency-Key` belongs to a tenant too: the same person who sends the same key in another tenant runs the request, and is not told the answer of the first tenant (DATA-19).
- 6e4ac5b: A save of the lines of a record that has more than 200 of them answers 409 `HTTP_INLINE_TOO_MANY` and changes nothing (MOD-09). Before, an answer showed the first 200 lines, and a form that sent them back deleted the others. A save without the collection works as before.
- 16b1d49: `http.fetch` no longer sends credentials past the origin that was called (SEC-06). A redirect from https to http on the same host kept `authorization`, so it went in clear text, and a redirect to another host kept `cookie` and `proxy-authorization`. The three headers are now left out when a redirect changes the scheme, the host or the port.
- 2b0b1c1: A NUL character in the query, the parameters or the body of a request is a 400 `HTTP_VALIDATION_FAILED` that names the value (SEC-04). Before, it reached the database, and PostgreSQL made a 500 of it.
- 2b15f3a: All web processes of a project answer for one `Idempotency-Key`: the server keeps the answers in the cache of the project (§13.1). Before, each process had a store of its own, so a retry that reached another replica did the write again. Several web processes need `CACHE_DRIVER=redis`, which the check of the environment asks for in production already. An answer that cannot be kept, because the cache is away, is still sent, and is logged. The memory store of `@bieberkit/http` drops the keys that expired.
- 467167c: The ETag of one record is `W/"<version>-<digest of the answer>"` in the place of `W/"<version>"` (API-08). Before, a caller who lost the right to a field still got a 304 for the copy that had it. `If-Match` takes the new tag, the old one and a bare version, so a client that sends back what it read changes nothing. A client that cut the version out of the tag reads `version` of the record instead.
- 21fdcd2: The search of a list (`q`) finds `_`, `%` and `\` as the characters that they are, so `nguyen_v` finds `nguyen_van` (UI-11). Before, the signs were left out of the text. A filter of the data layer has `$startsWith`, which takes a text as it is and reads the index as `$like` does.
- 6266928: The `current` record of a 412 `DATA_VERSION_STALE` has only the fields that the caller may read, and only `id` and `version` for a caller who may not read the record (AUTHZ-02, AUTHZ-03). Before, a person who could update an entity and not read one of its fields was told the value of it by a stale save.
- Updated dependencies [05adaf5]
- Updated dependencies [439fa00]
- Updated dependencies [b0e8364]
- Updated dependencies [38c2462]
- Updated dependencies [53399cd]
- Updated dependencies [b703703]
- Updated dependencies [467167c]
- Updated dependencies [6e592e4]
- Updated dependencies [21fdcd2]
- Updated dependencies [bb75a3a]
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0
  - @bieberkit/queue@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/data@1.1.0
  - @bieberkit/queue@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/queue@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [f727da9]
  - @bieberkit/core@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/queue@0.7.2

## 0.7.1

### Patch Changes

- 99006d9: In a project with `tenancy.mode: 'single'`, record signals reach the browser again, so admin lists refresh. The right to a signal was asked in the default tenant, where a person has no roles. It is now asked in the tenant that the request of the stream named, as for any route.
- @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/queue@0.7.1

## 0.7.0

### Minor Changes

- c0d50a0: `/api/v1/_meta` has a `realtime` boolean, `true` when the server sends signals on `/api/v1/events` and `false` when it does not, so the admin knows whether to listen or to poll (RT-03). `registerMeta` takes `realtime` in its options, and the published schema holds the property. `schemaVersion` stays 2: an answer without it is read as `false`.

- e3472ad: `createRealtimeHub` makes the stream `GET /api/v1/events` (RT-01 to RT-05, ADR 0059). It sends a person the signals of the entities that they may read in their tenant, with the right checked again for each signal, and the signals that are meant for them, and never the payload. It sends a ping every 25 s, limits the streams for each person and for the process, and tells every stream to go, with a retry hint, when the server stops. Without a source it answers `404 REALTIME_OFF`.

- 7b23a56: `HttpServer.stream({ url, handler })` adds a long-lived `GET` on an exact path, such as a stream of Server-Sent Events (RT-01, ADR 0059). It goes through the stages of the pipeline, sends its headers when the handler opens it, reports a client that leaves, and is ended by `stop()` so that a shutdown does not wait for it. Nothing changes for a project that does not use it.

- 0383e04: `bieberkit check` has a `privacy` rule that lists every `pii` field with its entity, key, whether it is encrypted and its retention rule (PDP-01): one line for each field in the text, and `data.reports.privacy` in `--json`. A rule of `check` can now give a report next to its violations. `@bieberkit/http` writes one `<entity>.pii.read` audit entry for each request and entity whose answer holds a value of a `pii` field, with the field names, the count and the ids and never a value (PDP-05). A project with entities that have `pii` fields gets one more audit row for each list or get that returns such a value.

### Patch Changes

- 3e3f8d5: A person who opened the admin and moved between screens could meet `429 Too Many Requests` on a page, because every script and style of the admin counted against 600 requests a minute. They now count for the address only (1200 a minute).

- 219af6a: `hub.close()` waits for a subscription that is still being made and then stops it. A server that is stopped while Valkey cannot be reached no longer keeps its connection, and so no longer fails to exit (RT-05).

- 2484d8e: The realtime stream of a project with one tenant is of the default tenant, as its events are. A stream that named none matched no event, so nobody was told anything in such a project (RT-01).

- 6a20dae: Every request of a project is now limited per address (1200 a minute) and per person or API key (600 a minute), on the counters of the auth limiter, whether or not the project has a site. Before, only a project with `SITE_URL` had the limit per address, and the limit per person was never on (section 13.4, SEC-10). The service principal of the site is not limited as a person.

  `bieberkit doctor` warns in production when `TRUST_PROXY` is off: behind a load balancer every visitor would share one address and one limit. A project behind a proxy must set `TRUST_PROXY` to the number of proxies before it takes this release.

- Updated dependencies [0e54351]
- Updated dependencies [f3c55fb]
- Updated dependencies [601a1ad]
- Updated dependencies [156fd37]
- Updated dependencies [1477a26]
- Updated dependencies [e93728e]
- Updated dependencies [97dc105]
- Updated dependencies [56df728]
- Updated dependencies [ea9e5b5]
  - @bieberkit/core@0.7.0
  - @bieberkit/data@0.7.0
  - @bieberkit/queue@0.7.0

## 0.6.1

### Patch Changes

- @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1
  - @bieberkit/queue@0.6.1

## 0.6.0

### Minor Changes

- 6bf1a53: Scaffold localized contact, newsletter and lead capture forms with honeypot checks, shared rate limits and protected storage. Custom HTTP handlers can read the resolved visitor address through `ctx.ip`. Existing sites can copy the generated forms module and site routes, regenerate their client, and create a migration for the submissions table.

- f1811d7: Authenticate site-to-API requests with `SITE_SERVICE_TOKEN` on internal connections. Use the verified visitor IP for API rate limits and forward the visitor session without granting permissions to the service token.

  Existing deployments should share the token between web and site and apply the generated proxy header rules and trusted proxy configuration. Set `SITE_URL` and `SITE_REVALIDATE_SECRET` in the web environment as shown in the production example.

- a9ecbb2: Add generated XML sitemaps. A module can supply published URLs through a sitemap fragment, which the worker rebuilds after publish and before the CDN purge.

### Patch Changes

- b27ba2d: Enforce the Zod schema of custom fields on create, update, inline writes, bulk updates and import preparation. Invalid values return the standard validation error.

- d69343e: Accept localized Unicode slugs through composition and encode canonical and alternate URLs in the generated site.

- 9ee9a18: Pass the resolved visitor IP to route and handler authorizers for authenticated site requests, using the same address as authentication and rate limiting.

- 8b309a4: Accept the full project locale tag grammar on the site composition endpoints.

- Updated dependencies [4958f26]
- Updated dependencies [594f5db]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
  - @bieberkit/core@0.6.0
  - @bieberkit/data@0.6.0
  - @bieberkit/queue@0.6.0

## 0.5.0

### Minor Changes

- e391d7e: `entityWriter(schema, { db, schemas })` gives the create and update of an entity's routes as steps of a transaction of the caller, with the checks that the server makes before a handler runs, for what writes records without a request, such as an import (IO-01). A route and the writer refuse the same. `describeError` is exported: the problem that a client gets of any thrown value. Nothing in a project has to change.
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

- 5de2dd2: Lists and the page of a record say who a person is, and not their id.

  - A contribution of the `fields` slot of an admin part may give `names`, a `NameResolver` that is asked once for the values of a page. It may give names with no control. One with neither stops the build (`field-without-use`). Code of your own that reads `load` of a field contribution must allow for it to be missing.
  - The `users` plugin names the widget `person`: write `.admin({ widget: 'person' })` on a field that holds the id of a user. `GET /api/v1/users/users` takes `ids`, at most 100, within what the caller may see (`users.read`, the tenant and the groups of a manager).
  - `_meta` keeps the widget that an entity declares as `declaredWidget`, also for a person who may only read the field.
  - "Sent notifications" shows the name of the recipient.

  For a project that exists: run `bieberkit generate`, as the API has a new parameter.

- 91403f2: Security: a relation shows and changes no more than a direct call does (ADR 0047). Before this release `?include=` answered any related record, whatever the caller was allowed to read, inline lines were answered without their permissions, and a masked field of a line could be written by anyone who could save the record.

  For a project that exists, **check your roles**:

  - A role that uses `?include=<relation>` needs the read permission of the target entity. Without it the request is now 403 `AUTHZ_DENIED`. A row outside its scoped permission is `null`, and masked fields are left out.
  - A role that reads or edits inline lines needs the read permission of the line entity. Without it an answer has no key for the collection, and a write can only add lines.
  - A write of a masked line field without its `update` permission is 403 `AUTHZ_FIELD_FORBIDDEN`. A client that sends back a whole line it has read must leave such a field out. `linesBody` of `@bieberkit/admin-core` does.
  - `_meta` marks a relation that the caller may not read with `target.readable: false`. The admin does not ask to include it, and shows a dash.

  The `admin` role has every permission and sees no change. A route of your own that answers a related entity must check the same things itself.

- 5f16191: Site composition (API-10, COMP-01 to COMP-03, SEO-07).

  - A module contributes `fragments` made with `defineFragment`; the server then answers `GET /api/v1/site/pages/:slug` and `GET /api/v1/site/layout`, each fragment cached under its tags.
  - `purgeSite(em, tags)` writes an outbox event; after commit the cached fragments are dropped and the CDN is told.
  - `@bieberkit/cache` has the `PurgeDriver` contract and the drivers `@bieberkit/cache/purge-webhook` and `@bieberkit/cache/purge-cloudflare`, chosen with `CDN_PURGE`.
  - `@bieberkit/server` now depends on `zod` (the version the other packages already use), for the input of the purge job.

- b92dab3: Exports of data with the rules of the API (IO-01, IO-04, IO-05, ADR 0045). Every entity with `api.list`, and the people of the `users` plugin, can be exported to CSV or XLSX: `POST /api/v1/transfers/exports` takes the query of a list, a job of the worker makes the file as the person who asked, with the rights that they have then, and the state and a signed link of 5 minutes are read at `/api/v1/transfers/:id`. A transfer is its owner's alone, the audit log records it without any value, and the file is removed after `TRANSFER_RETENTION_HOURS` (24). `TRANSFER_MAX_ROWS` (50,000) limits one export. A module declares another kind of data with `defineTransfer` and `transfers`. XLSX is written and read by `createXlsx` of `@bieberkit/transfer/xlsx`, on a thread with its own memory; reading needs the package `read-excel-file`, an optional peer. `@bieberkit/http` exports `permissionOf`.

  **A project that exists** gets the table `bk_transfers` from the migrate role at its next deploy.

- 1c99ae7: A slow upload is no longer cut after 30 seconds. The limit of Node.js is one for the whole server, so the server now keeps the time of each request: a call of the API still has `requestTimeoutMs` (30 s) to arrive, a mount that takes bytes has `bytes.timeoutMs` (10 minutes by default), and what was not read of a refused file has the time of a call. A request that is too slow is `408 HTTP_REQUEST_TIMEOUT`.

### Patch Changes

- 562c0e7: Why a row of an import failed is said in the language of the admin: English, Vietnamese or Chinese, in the list of problems and in the file of the failed rows, which also names the columns in that language. The admin sends its language with the check of a file (`POST /api/v1/transfers/imports/:id/check` takes `language`). The answers of the API are otherwise unchanged, and stay in English.

  - A transfer of your own says its refusals with `import.messages`, by language and by the code of the error. Without a sentence, a refusal keeps its own words.
  - `ValidationIssue` has `params`, the values of the rule that failed, and `ValidationFailed` keeps its `issues` on the server.

  Nothing to change in a project that exists. If a test of yours compares the issues of a validator exactly, they now have `params`.

- 3019c24: The Permissions-Policy header no longer names `interest-cohort`. No browser knows the feature, so it kept nothing out and wrote a warning in the console of every page.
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
  - @bieberkit/queue@0.5.0

## 0.4.1

### Patch Changes

- @bieberkit/core@0.4.1
  - @bieberkit/data@0.4.1
  - @bieberkit/queue@0.4.1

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

- Updated dependencies [e9e15e8]
  - @bieberkit/core@0.4.0
  - @bieberkit/data@0.4.0
  - @bieberkit/queue@0.4.0

## 0.3.0

### Minor Changes

- 34f5f66: Operations for an enterprise (OPS-01 to OPS-06). The mail and delete routes of the base plugins honor `Idempotency-Key`; a `DELETE` route may now be `idempotent`, and a 204 is replayed. Invitations and the audit export are limited per person (`limitActor`, `AUTH_ACTION_LIMITED`). `GET /api/v1/settings/export` and `POST /api/v1/settings/import?dryRun=true` carry settings between environments, with secrets left out. `MEDIA_AUDIT_DOWNLOADS=true` audits the reading of private files. New indexes keep the lists of users and of the audit log off full scans (data step 0.5.0, auth migration 0.7.0), and `@bieberkit/testing` exports `planOf`, `fullScans` and `analyze` for tests of a query plan. The lists of users, media and the audit log are tested at 100 000 rows on the three dialects.

- 20908d4: Security policies (POL-01 to POL-05). `@bieberkit/auth` declares the `security.*` settings and reads them on every request through a `PolicyReader` port that `@bieberkit/server` fills from the settings service (ADR 0031). The authenticator enforces an idle and an absolute session limit (`AUTH_SESSION_EXPIRED`), a second factor for everyone with a grace period (`AUTH_MFA_ENROL_REQUIRED`, `mfaEnrolBy` in `GET /users/me`) and a network allowlist for roles flagged `ipRestricted` (`AUTH_NETWORK_DENIED`, audited, fail closed). Sign in revokes the oldest sessions beyond `security.session.max-concurrent` and mails a notice for a new device.

  Auth migration 0.7.0 adds `bk_auth_roles.ip_restricted` and the table `bk_auth_known_devices`. The roles routes take and return `ipRestricted`. `defineSetting` accepts a `guard`, and the settings service refuses a change that locks the person out with `SETTINGS_SELF_LOCKOUT`. `Principal` gains `mfaEnrolBy`.

  Setting keys are kebab-case, so `security.session.idle-minutes` and not `idleMinutes`.

  Managed identities and delegated administration (IDN-02, IDN-03, ROL-09). A user whose `source` is not `local` cannot be renamed, re-mailed, disabled or enabled through the users routes (`USERS_MANAGED_EXTERNALLY`) without the new permission `users.override-external`. The user service gives provider plugins `upsertExternalUser` and `setExternalDisabled`. A role can be assigned for one group only (`groupId`), users have groups (`PUT /users/:id/groups`), and a manager whose roles are limited to groups reaches the users of those groups only (`USERS_OUT_OF_SCOPE`). The users detail has `groups`. Auth migration 0.7.0 also adds `bk_auth_user_roles.scope_group` and `bk_auth_user_groups`.

- 16b7239: Entity extensions (PLG-06). A module or plugin adds fields to an entity of another module with `extends: { 'crm.Account': defineExtension({ table, fields, permissions? }) }`. The fields live in a table of the extending plugin (one row for each row of the target, deleted with it), never in the table of the target, and they appear in the create, update, list and detail routes, the field masks, `_meta`, OpenAPI and the generated types of the target. A change of only extension fields moves the `version` of the record. A filter or a sort by an extension field is not supported yet. `@bieberkit/data` exports `defineExtension`, `resolveExtensions`, `extensionsOfSchema` and the read and write helpers, `@bieberkit/server` exports `entitiesOf` and `extensionRefsOf`, `compileEntities` takes `extensions`, and the manifest `tables` of a plugin lists its extension tables, so `bieberkit remove` lists and drops them. Boot errors: `DATA_EXTENSION_TARGET_UNKNOWN`, `DATA_EXTENSION_FIELD_CLASH`, `DATA_EXTENSION_TABLE_CLASH`, `DATA_EXTENSION_INVALID`.

- 7c9da65: The web role keeps the hashed files of the previous release of the admin for 24 hours after a deploy, in `ADMIN_ASSETS_DIR` (`data/admin-assets` by default), and serves a hashed file that its build lacks from there, so a tab that was open at a rolling deploy still finds its chunks. `serveStatic` takes a `retained` folder.

- 301f5ab: A field may say when it is shown and when it is required: `f.string(...).optional().admin({ visibleWhen: { field: 'active', eq: false }, requiredWhen: { field: 'active', eq: false } })`. A condition is data (`eq`, `ne`, `in`, `set`, `all`, `any`, `not`). The routes of an entity drop a hidden field and refuse a required one at the field, on create, update and bulk update. `_meta` carries the conditions and the form follows them as the person types. `defineEntity` refuses a condition that names an unknown field.

- 28782a9: `f.file()` and `f.image()` make a field that holds the id of a media record. A write is refused at the field unless the file exists, is uploaded and is of a type that the field takes, `_meta` draws the field as a file, and the admin sends the file to the storage with a signed URL. The policy of the admin names the origin of the bucket in `connect-src` and `img-src` when the disk is S3. A disk that cannot sign (the local one) cannot take files from the browser.

- 3bdd7f9: `f.hasMany(() => Line).inline()` is now part of the record in the API: the body of a create and an update takes `lines: [{ id?, ... }]`, the answer gives them, they are saved in the transaction of the record with the permissions of the line entity, and a change of them moves the version of the record. `_meta` describes the collection and the admin edits it as a table inside the form. A save of a row now drops the cached row, which showed old values when the row was opened again.

- a0c784c: A row of a list shows the moves of its state field as buttons, and a move that asks for something opens a form made from the JSON Schema of its input, which `/api/v1/_meta` now sends for each transition. Selected rows can take one move or one value for a field in a single bulk call. A move shows in the list before the server answers and is taken back when it is refused. A form refuses a value that the schema of its field would refuse. `admin.list` and `admin.title` may name a relation by its field name, and `_meta` gives the key that the API sends (`owner` is `ownerId`).

- 1aa0d82: A plugin can add to the admin with the `admin` key of `definePlugin`: pages (with a menu entry), widgets for the dashboard and for the detail of an entity, controls for the fields that name them with `admin.widget`, and screens that replace the list or the form of an entity. Each is a `.js` file in the folder `admin` of the package, which the web role serves under the admin; the admin gives it React, Ant Design and its client. A contribution that is not valid, or a file that is missing, stops the boot with all the problems. `_meta` carries `extensions` and fills `menu`.

- 0089e52: `.searchable()` on a string or an email folds it (`ci_ai` unless it says `ci`) and a list of an entity with a searchable, indexed field takes `q`: the rows where one of the fields starts with the text, whatever the case and the diacritics. `_meta` lists the searchable fields and the field that names a row of a relation. The admin picks a relation by typing, and a list names the related row. `include` together with `fields` gives the included row whole; it was a `500`.

### Patch Changes

- Updated dependencies [b7300dc]
- Updated dependencies [88a425e]
- Updated dependencies [c90bf7e]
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
  - @bieberkit/queue@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [480c563]
  - @bieberkit/queue@0.2.0
  - @bieberkit/core@0.2.0
  - @bieberkit/data@0.2.0
