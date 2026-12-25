<!--
  BieberKit

  @file        plugins/audit-log/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/plugin-audit-log.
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

# @bieberkit/plugin-audit-log

## 1.2.0

### Patch Changes

- 38c2462: A list that is sorted by a long text goes on to its next page: a cursor may be 8,192 characters (`MAX_CURSOR_LENGTH`) in the place of 1,024 (DATA-11). Before, some 250 letters with Vietnamese marks were enough for a 500. A text that is longer still is a 400 `DATA_CURSOR_INVALID` that says to sort by a shorter field, and a page that is asked for by its number works.
- Updated dependencies [a1fb2bb]
- Updated dependencies [1efa345]
- Updated dependencies [ff40d94]
- Updated dependencies [a8d429d]
- Updated dependencies [17f5b46]
- Updated dependencies [7235f5f]
- Updated dependencies [3176dd9]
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
- Updated dependencies [6e592e4]
- Updated dependencies [21fdcd2]
- Updated dependencies [6266928]
- Updated dependencies [bb75a3a]
  - @bieberkit/http@1.2.0
  - @bieberkit/admin-core@1.2.0
  - @bieberkit/admin-antd@1.2.0
  - @bieberkit/auth@1.2.0
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0
  - @bieberkit/queue@1.2.0
  - @bieberkit/cache@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7b105c0]
- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/admin-antd@1.1.0
  - @bieberkit/data@1.1.0
  - @bieberkit/auth@1.1.0
  - @bieberkit/cache@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/queue@1.1.0
  - @bieberkit/admin-core@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/admin-antd@1.0.0
  - @bieberkit/admin-core@1.0.0
  - @bieberkit/auth@1.0.0
  - @bieberkit/cache@1.0.0
  - @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/http@1.0.0
  - @bieberkit/queue@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [ae3fc60]
- Updated dependencies [c5efc0f]
- Updated dependencies [f727da9]
- Updated dependencies [1db2b02]
  - @bieberkit/auth@0.7.2
  - @bieberkit/cache@0.7.2
  - @bieberkit/core@0.7.2
  - @bieberkit/admin-core@0.7.2
  - @bieberkit/admin-antd@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/http@0.7.2
  - @bieberkit/queue@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [99006d9]
  - @bieberkit/http@0.7.1
  - @bieberkit/auth@0.7.1
  - @bieberkit/cache@0.7.1
  - @bieberkit/admin-antd@0.7.1
  - @bieberkit/admin-core@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/queue@0.7.1

## 0.7.0

### Patch Changes

- 0bdd68e: An address that no screen has shows a page in the language of the admin, with a way back to the start. A long name in the menu wraps to a second line and is not cut. The menu of a narrow screen no longer stretches the page. The language of the content in the search metadata is chosen from the list that names each language, as in the menus. The link under the recent changes has room, the English text says colour as the rest does, and the filter of the date a person was added is worded better in Vietnamese.

- 601a1ad: Move MikroORM from 7.2.9 to 7.2.13, with `kysely` 0.29.9 and `better-sqlite3` 13.2.0 that it depends on. A project that pins `@mikro-orm/*`, `kysely` or `better-sqlite3` itself must use the same versions, so that there is one copy of each.

  Add the rule `shadow-writes` to `bieberkit check`: a native write (`nativeUpdate`, `nativeInsert`, `insert`, `insertMany`) that sets a compared field and leaves its shadow column out is `BK_DATA_SHADOW_NATIVE_WRITE`, an error (DATA-21). Use `bulkInsert` and `bulkUpdate`, or a `bieberkit-ignore` comment with the reason. A project whose code has such a call now fails `bieberkit check` until it is fixed.

  Run the server image of a new project on `dhi.io/node:26`, pinned by digest, as user 1000 and with no shell (SEC-18). The folders of the volumes are now made in the build stage and copied with their owner, and the Dockerfile no longer fails on a project that has no `migrations/` folder yet. The SQLite `compose.prod.yaml` mounts its data volume at `/app/data` again: it was read as one volume at `/app/storage - data`. A project that exists must copy the new `Dockerfile` and fix the `volumes` of `x-app` in its `compose.prod.yaml`, as `create-bieberkit` writes them now.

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
- Updated dependencies [97dc105]
- Updated dependencies [56df728]
- Updated dependencies [ea9e5b5]
- Updated dependencies [6a20dae]
  - @bieberkit/admin-antd@0.7.0
  - @bieberkit/admin-core@0.7.0
  - @bieberkit/core@0.7.0
  - @bieberkit/data@0.7.0
  - @bieberkit/auth@0.7.0
  - @bieberkit/queue@0.7.0
  - @bieberkit/http@0.7.0
  - @bieberkit/cache@0.7.0

## 0.6.1

### Patch Changes

- Updated dependencies [cee6dab]
- Updated dependencies [e108e37]
  - @bieberkit/admin-antd@0.6.1
  - @bieberkit/admin-core@0.6.1
  - @bieberkit/auth@0.6.1
  - @bieberkit/cache@0.6.1
  - @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1
  - @bieberkit/http@0.6.1
  - @bieberkit/queue@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [b87af44]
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
  - @bieberkit/admin-antd@0.6.0
  - @bieberkit/admin-core@0.6.0
  - @bieberkit/http@0.6.0
  - @bieberkit/core@0.6.0
  - @bieberkit/auth@0.6.0
  - @bieberkit/cache@0.6.0
  - @bieberkit/data@0.6.0
  - @bieberkit/queue@0.6.0

## 0.5.0

### Minor Changes

- 3058dcc: The audit log reads as sentences, under the day that each entry happened. It is asked about by person, kind of action, kind of record and period; ids are under "More filters". The detail shows what changed, with codes and raw data in "Technical details". There is one export with a choice of format, holds are said in words, and the history tab of a record reads the same way. Each plugin names the actions that it records, in English, Vietnamese and Chinese.

  For a project that exists: an action of your own reads as a sentence made from its code. Write `<your-plugin>.codes.audit.<action>` in your messages to say it in your own words. Tests of your own that find things on these screens by a text may need the new texts.

- 35c535e: The screens of the base plugins (UI-27 to UI-32): each plugin ships its own, through its export `./admin`. A project gets them by upgrading and building its admin again.

  - `@bieberkit/admin-antd` and `@bieberkit/admin-core` give what the screens share: `<DataList>`, `useCursorList()` with `<Pager>`, `useAction()`, `<Refusal>`, `useAdminSearch()`, `listOf()` and `queryOf()`.
  - `roles`, `settings` and `notifications` gain the export `./admin`, with React, Ant Design and the admin packages as optional peers.
  - `media` has one new route, `GET /api/v1/media/limits` (`media.upload`), and `MediaService` has `limits()`.
  - Fixed: the file and image fields called `/api/v1/media` instead of `/api/v1/media/media`, so an upload from the admin was always `404`.

- 916ea9f: Codes have names that a person reads. `useCodeLabel` gives the name of a permission, a group, an audit action, an entity or a value of a choice: the one that a plugin writes in its messages as `<plugin>.codes.<kind>.<code>`, or one made from the label of the entity and the verb, or the code as words. The six base plugins write a name for each of their permissions in en, vi and zh.
- 4b9d54e: More options are settings that an administrator can set: how long an invitation lasts and how many invitations of an import are sent each minute (group `users`), the most entries of one export of the audit log (group `audit-log`), and how long read notifications are kept and whether notifications may go by email at all (group `notifications`). The variables that set them before hold until a value is stored, so a project that exists changes nothing. The window that sends a notification says when mail is turned off.

### Patch Changes

- ff0f5c2: The generic list and form use the page frame of the admin: fields, choices and moves are said by name, a value is written as a person reads it, a delete names the record, and a change of a form is saved from a bar. The home page greets the person, offers to add what they may add, and shows blocks of the `users`, `audit-log` and `media` plugins in place of tiles of the menu. A new password says whether each rule is met as it is typed, a wrong current password is said at its field, and "My account" is in sections. The list of `notifications.Notification` is "Sent notifications". `SaveBar` takes `bare`.

  For a project that exists:

  - Columns and labels of your entities read as the words of their keys ("Created at", "Account" for `accountId`). Write `<your-plugin>.codes.field.<module.Entity>.<key>` and `<your-plugin>.codes.value.<choice>` to say them in your own words and languages.
  - Tests of your own that find fields, choices or moves by their keys with an exact match need the new names. A search that is not exact still finds most of them.
  - An edit form has no Save button until something changes; the bar has it. The way back is the link above the title.

- 976a2e8: A pass over every screen in the three languages:

  - Chinese buttons of two characters have no space inside, so a screen reader says the text that is seen.
  - Vietnamese texts put the tone mark in one place ("Xóa", "Khóa", "Hủy", "Tùy"). The delete button of a list was written one way and named the other way.
  - The columns, fields and levels of "Sent notifications" are said in each language.
  - The audit log is "Nhật ký kiểm toán" everywhere in Vietnamese, and the second factor is "两步验证" everywhere in Chinese.
  - The size of a file is written as the language writes a number ("25,0 MB" in Vietnamese).
  - The second factor tab of "My account" has the layout of the other tabs.

  For a project that exists: tests of your own that find these Vietnamese or Chinese texts need the new ones.

- Updated dependencies [340461b]
- Updated dependencies [c5a70a5]
- Updated dependencies [422b1d1]
- Updated dependencies [f7c6a73]
- Updated dependencies [0a932e6]
- Updated dependencies [32db6fb]
- Updated dependencies [35c535e]
- Updated dependencies [916ea9f]
- Updated dependencies [d20625f]
- Updated dependencies [a7b0273]
- Updated dependencies [e391d7e]
- Updated dependencies [692b8de]
- Updated dependencies [ff0f5c2]
- Updated dependencies [ecc1d57]
- Updated dependencies [ce133b2]
- Updated dependencies [562c0e7]
- Updated dependencies [0dd5262]
- Updated dependencies [cc8a46d]
- Updated dependencies [71e990a]
- Updated dependencies [b050e70]
- Updated dependencies [2eec295]
- Updated dependencies [5a299cc]
- Updated dependencies [ec293f7]
- Updated dependencies [cf14a97]
- Updated dependencies [3019c24]
- Updated dependencies [5de2dd2]
- Updated dependencies [91403f2]
- Updated dependencies [4659de4]
- Updated dependencies [6e4bb6f]
- Updated dependencies [022b0ea]
- Updated dependencies [d6a4437]
- Updated dependencies [7d59930]
- Updated dependencies [b221f35]
- Updated dependencies [b4708fc]
- Updated dependencies [3e2d50f]
- Updated dependencies [5f16191]
- Updated dependencies [ca146f4]
- Updated dependencies [f3bc2e0]
- Updated dependencies [e7372de]
- Updated dependencies [976a2e8]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
- Updated dependencies [1c99ae7]
- Updated dependencies [02b9621]
  - @bieberkit/admin-antd@0.5.0
  - @bieberkit/admin-core@0.5.0
  - @bieberkit/data@0.5.0
  - @bieberkit/core@0.5.0
  - @bieberkit/http@0.5.0
  - @bieberkit/auth@0.5.0
  - @bieberkit/cache@0.5.0
  - @bieberkit/queue@0.5.0

## 0.4.1

### Patch Changes

- 4b6de6f: Every file of a module and of a plugin is now in the folder of its kind (`entities/`, `services/`, `routes/`, `jobs/`, `events/`, and in `admin/` the folders `pages/`, `tabs/`, `fields/`, `components/`, `lib/`, `messages/`). The base plugins and the shell of the admin were reorganized with no change of their public API.

  - `bieberkit check layout` warns about a file of a module or a plugin that is out of place. It does not fail the check.
  - `make:plugin` writes the new layout, and the `AGENTS.md` of a new project says it.

- Updated dependencies [4b6de6f]
  - @bieberkit/admin-antd@0.4.1
  - @bieberkit/admin-core@0.4.1
  - @bieberkit/auth@0.4.1
  - @bieberkit/cache@0.4.1
  - @bieberkit/core@0.4.1
  - @bieberkit/data@0.4.1
  - @bieberkit/http@0.4.1
  - @bieberkit/queue@0.4.1

## 0.4.0

### Minor Changes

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
  - @bieberkit/admin-antd@0.4.0
  - @bieberkit/core@0.4.0
  - @bieberkit/cache@0.4.0
  - @bieberkit/data@0.4.0
  - @bieberkit/queue@0.4.0

## 0.3.0

### Minor Changes

- b7300dc: Audit for an enterprise (AUD-07 to AUD-09). `AUDIT_LOG_MIRROR=true` copies every audit entry to the log after commit as one line with `audit: true`, through the outbox and a worker job. The entries list and the export take `after=<id>` to read oldest first, each entry once, with `meta.nextAfter` to resume. Legal holds (`POST`, `GET` and `DELETE /api/v1/audit-log/holds`, new permission `audit-log.hold`) keep entries from `bieberkit audit:prune`, which now says how many it kept. Data migration step 0.5.0 adds the table `bk_audit_holds` (ADR 0032). `pruneAuditLog` returns `kept`, and `createDatabase` takes `auditMirror`.

- 88a425e: The audit log is complete on the API side (AUD-01 to AUD-06). The entries list filters by time, action (exact or `prefix*`), entity, record, actor and request. Reads stay inside the tenant of the request. `GET .../entries/:id` returns one entry, and every entry carries its `actor`. `GET .../export?format=csv|ndjson` streams up to `AUDIT_LOG_EXPORT_MAX_ROWS` entries, escapes formula cells, sets `X-Export-Truncated` when it cuts, and is audited itself (new permission `audit-log.export`). `GET .../actions` lists the distinct actions.

  Retention: `bieberkit audit:prune --before <date>` counts first and, with `--yes`, deletes on `MIGRATE_DATABASE_URL` and writes `audit.pruned`. It runs `pruneAuditLog` from `@bieberkit/data/orm` through `pruneAudit` from `@bieberkit/server`.

  Fix: a project loaded a plugin whose short name has a dash (`audit-log`) with the env prefix `AUDIT-LOG_`, while `definePlugin` checks `AUDIT_LOG_`, so such a plugin with env keys could not boot. `@bieberkit/server` now uses `envPrefixOf`, which `@bieberkit/core` exports.

  Breaking for clients of the thin slice: the entries list takes `pageSize` in place of `limit` and answers `meta.nextCursor` in place of `nextCursor`. In a tenant it now shows that tenant's entries only.

- 34f5f66: Operations for an enterprise (OPS-01 to OPS-06). The mail and delete routes of the base plugins honor `Idempotency-Key`; a `DELETE` route may now be `idempotent`, and a 204 is replayed. Invitations and the audit export are limited per person (`limitActor`, `AUTH_ACTION_LIMITED`). `GET /api/v1/settings/export` and `POST /api/v1/settings/import?dryRun=true` carry settings between environments, with secrets left out. `MEDIA_AUDIT_DOWNLOADS=true` audits the reading of private files. New indexes keep the lists of users and of the audit log off full scans (data step 0.5.0, auth migration 0.7.0), and `@bieberkit/testing` exports `planOf`, `fullScans` and `analyze` for tests of a query plan. The lists of users, media and the audit log are tested at 100 000 rows on the three dialects.

### Patch Changes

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
  - @bieberkit/http@0.3.0
  - @bieberkit/auth@0.3.0
  - @bieberkit/cache@0.3.0

## 0.2.0

### Patch Changes

- @bieberkit/http@0.2.0
  - @bieberkit/core@0.2.0
  - @bieberkit/data@0.2.0
