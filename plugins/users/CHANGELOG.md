<!--
  BieberKit

  @file        plugins/users/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/plugin-users.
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

# @bieberkit/plugin-users

## 1.2.0

### Patch Changes

- 38c2462: A list that is sorted by a long text goes on to its next page: a cursor may be 8,192 characters (`MAX_CURSOR_LENGTH`) in the place of 1,024 (DATA-11). Before, some 250 letters with Vietnamese marks were enough for a 500. A text that is longer still is a 400 `DATA_CURSOR_INVALID` that says to sort by a shorter field, and a page that is asked for by its number works.
- 53399cd: A required text refuses a value of white space only (SCH-09). Before, `{"name": "   "}` was stored for `f.string({ min: 1 })`. The routes, the imports and the forms of the admin now answer `required` at the field, also for a field that its `requiredWhen` asks for, a required custom field and the name of a person. Nothing is trimmed, an empty text is still for `min` to judge, and an optional field takes what it took. **A client that sends spaces to pass a required field now gets 400.** Stored rows stay as they are; an update that sends such a value again is refused. The OpenAPI document has a `pattern` for these fields.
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
  - @bieberkit/transfer@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7b105c0]
- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/admin-antd@1.1.0
  - @bieberkit/data@1.1.0
  - @bieberkit/auth@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/queue@1.1.0
  - @bieberkit/transfer@1.1.0
  - @bieberkit/admin-core@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/admin-antd@1.0.0
  - @bieberkit/admin-core@1.0.0
  - @bieberkit/auth@1.0.0
  - @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/http@1.0.0
  - @bieberkit/queue@1.0.0
  - @bieberkit/transfer@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [ae3fc60]
- Updated dependencies [f727da9]
- Updated dependencies [1db2b02]
  - @bieberkit/auth@0.7.2
  - @bieberkit/core@0.7.2
  - @bieberkit/admin-core@0.7.2
  - @bieberkit/admin-antd@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/http@0.7.2
  - @bieberkit/queue@0.7.2
  - @bieberkit/transfer@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [99006d9]
  - @bieberkit/http@0.7.1
  - @bieberkit/auth@0.7.1
  - @bieberkit/transfer@0.7.1
  - @bieberkit/admin-antd@0.7.1
  - @bieberkit/admin-core@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/queue@0.7.1

## 0.7.0

### Patch Changes

- 0bdd68e: An address that no screen has shows a page in the language of the admin, with a way back to the start. A long name in the menu wraps to a second line and is not cut. The menu of a narrow screen no longer stretches the page. The language of the content in the search metadata is chosen from the list that names each language, as in the menus. The link under the recent changes has room, the English text says colour as the rest does, and the filter of the date a person was added is worded better in Vietnamese.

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
  - @bieberkit/transfer@0.7.0
  - @bieberkit/http@0.7.0

## 0.6.1

### Patch Changes

- Updated dependencies [cee6dab]
- Updated dependencies [e108e37]
  - @bieberkit/admin-antd@0.6.1
  - @bieberkit/admin-core@0.6.1
  - @bieberkit/auth@0.6.1
  - @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1
  - @bieberkit/http@0.6.1
  - @bieberkit/queue@0.6.1
  - @bieberkit/transfer@0.6.1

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
  - @bieberkit/transfer@0.6.0
  - @bieberkit/data@0.6.0
  - @bieberkit/queue@0.6.0

## 0.5.0

### Minor Changes

- 35c535e: The screens of the base plugins (UI-27 to UI-32): each plugin ships its own, through its export `./admin`. A project gets them by upgrading and building its admin again.

  - `@bieberkit/admin-antd` and `@bieberkit/admin-core` give what the screens share: `<DataList>`, `useCursorList()` with `<Pager>`, `useAction()`, `<Refusal>`, `useAdminSearch()`, `listOf()` and `queryOf()`.
  - `roles`, `settings` and `notifications` gain the export `./admin`, with React, Ant Design and the admin packages as optional peers.
  - `media` has one new route, `GET /api/v1/media/limits` (`media.upload`), and `MediaService` has `limits()`.
  - Fixed: the file and image fields called `/api/v1/media` instead of `/api/v1/media/media`, so an upload from the admin was always `404`.

- 916ea9f: Codes have names that a person reads. `useCodeLabel` gives the name of a permission, a group, an audit action, an entity or a value of a choice: the one that a plugin writes in its messages as `<plugin>.codes.<kind>.<code>`, or one made from the label of the entity and the verb, or the code as words. The six base plugins write a name for each of their permissions in en, vi and zh.
- 692b8de: The export of the admin is made by the server (IO-01, IO-05, UI-40). **Export** on the people and on every generic list opens a box: the chosen rows or all that match the filters, Excel or CSV. The worker makes the file and the browser saves it; the box says why when there is none, and closing it cancels an export that waits. The file holds every column that the person may read, with headers in the language of the admin, so `POST /api/v1/transfers/exports` takes `language`. The CSV that the browser made from the pages of a list, at most 10,000 rows and with no entry in the audit log, is gone. `@bieberkit/admin-core` adds `askExport`, `readExport`, `cancelExport`, `exportProblem`, `pollDelay` and `MOST_CHOSEN`; a plugin screen shows `<ExportButton definition="…" query={…} chosen={…} />` of `@bieberkit/admin-antd`. The messages `list.export`, `list.exportTruncated` and `list.exportError` are gone.

  **A project that exists** needs a running worker for an export, as it does for its other jobs.

- ff0f5c2: The generic list and form use the page frame of the admin: fields, choices and moves are said by name, a value is written as a person reads it, a delete names the record, and a change of a form is saved from a bar. The home page greets the person, offers to add what they may add, and shows blocks of the `users`, `audit-log` and `media` plugins in place of tiles of the menu. A new password says whether each rule is met as it is typed, a wrong current password is said at its field, and "My account" is in sections. The list of `notifications.Notification` is "Sent notifications". `SaveBar` takes `bare`.

  For a project that exists:

  - Columns and labels of your entities read as the words of their keys ("Created at", "Account" for `accountId`). Write `<your-plugin>.codes.field.<module.Entity>.<key>` and `<your-plugin>.codes.value.<choice>` to say them in your own words and languages.
  - Tests of your own that find fields, choices or moves by their keys with an exact match need the new names. A search that is not exact still finds most of them.
  - An edit form has no Save button until something changes; the bar has it. The way back is the link above the title.

- 0dd5262: **Import** on the people and on every generic list whose rows a person may create (IO-02, IO-03, UI-40). A window in four steps: the file (CSV or Excel, with an empty one to fill), the columns with a suggested mapping and what happens to a record that exists, the dry run with the rows that would fail and why, and the run with its progress. Closing it keeps the import on the server, and opening it again goes on. `@bieberkit/admin-core` adds `readImportRights`, `sendImport`, `checkImport`, `runImport`, `readImport`, `openImport`, `removeImport`, `importStep`, `missingColumns`, `importFileProblem`, `importProblem` and `templateAddress`; a plugin screen shows `<ImportButton definition="…" name="…" onImported={…} />` of `@bieberkit/admin-antd`.

  Nothing in a project has to change.

- 5de2dd2: Lists and the page of a record say who a person is, and not their id.

  - A contribution of the `fields` slot of an admin part may give `names`, a `NameResolver` that is asked once for the values of a page. It may give names with no control. One with neither stops the build (`field-without-use`). Code of your own that reads `load` of a field contribution must allow for it to be missing.
  - The `users` plugin names the widget `person`: write `.admin({ widget: 'person' })` on a field that holds the id of a user. `GET /api/v1/users/users` takes `ids`, at most 100, within what the caller may see (`users.read`, the tenant and the groups of a manager).
  - `_meta` keeps the widget that an entity declares as `declaredWidget`, also for a person who may only read the field.
  - "Sent notifications" shows the name of the recipient.

  For a project that exists: run `bieberkit generate`, as the API has a new parameter.

- 4b9d54e: More options are settings that an administrator can set: how long an invitation lasts and how many invitations of an import are sent each minute (group `users`), the most entries of one export of the audit log (group `audit-log`), and how long read notifications are kept and whether notifications may go by email at all (group `notifications`). The variables that set them before hold until a value is stored, so a project that exists changes nothing. The window that sends a notification says when mail is turned off.
- b92dab3: Exports of data with the rules of the API (IO-01, IO-04, IO-05, ADR 0045). Every entity with `api.list`, and the people of the `users` plugin, can be exported to CSV or XLSX: `POST /api/v1/transfers/exports` takes the query of a list, a job of the worker makes the file as the person who asked, with the rights that they have then, and the state and a signed link of 5 minutes are read at `/api/v1/transfers/:id`. A transfer is its owner's alone, the audit log records it without any value, and the file is removed after `TRANSFER_RETENTION_HOURS` (24). `TRANSFER_MAX_ROWS` (50,000) limits one export. A module declares another kind of data with `defineTransfer` and `transfers`. XLSX is written and read by `createXlsx` of `@bieberkit/transfer/xlsx`, on a thread with its own memory; reading needs the package `read-excel-file`, an optional peer. `@bieberkit/http` exports `permissionOf`.

  **A project that exists** gets the table `bk_transfers` from the migrate role at its next deploy.

- 02b9621: The people can be imported (IO-06): name, email, roles by their names and groups, with the rules of the user screens and no password. A new person waits for their invitation, which the job `users.send-invitations` sends at most `USERS_IMPORT_INVITES_PER_MINUTE` (30) a minute. `UserService` gains `findByEmail`, `merge` (a change that only adds), `sendPendingInvitations` and `NewUser.inviteLater` with `within`.

  **A project that exists** gets the table `bk_auth_pending_invitations` from the migrate role at its next deploy, and needs a running scheduler for the invitations of an import to leave.

- 8dc516e: The screens of the people are new. The list shows each person with initials, name and email, a colored state, and a menu of the actions on the account; it is searched as one types. The page of a person has one head with their state and the usual action; the profile is saved or discarded with a bar, the actions that cannot be taken back are apart and ask first with the name, and identifiers are in the technical details. Permissions are read by area, in words. A test of a project that finds things by a text of these screens can need new texts: for example the name of a person is now the first heading of their page.
- 37c3650: The list of people has the advanced table: sorted by its headers (name, email, added), columns that a person shows, hides and moves, saved views, filters by verified email and by when added, a choice of people across pages who are disabled, enabled, invited again, given a role or deleted together with the answer for each, and an export to CSV of the matching or the chosen people. The select of the order is gone: the headers sort, and on a phone a select above the cards.

### Patch Changes

- 562c0e7: Why a row of an import failed is said in the language of the admin: English, Vietnamese or Chinese, in the list of problems and in the file of the failed rows, which also names the columns in that language. The admin sends its language with the check of a file (`POST /api/v1/transfers/imports/:id/check` takes `language`). The answers of the API are otherwise unchanged, and stay in English.

  - A transfer of your own says its refusals with `import.messages`, by language and by the code of the error. Without a sentence, a refusal keeps its own words.
  - `ValidationIssue` has `params`, the values of the rule that failed, and `ValidationFailed` keeps its `issues` on the server.

  Nothing to change in a project that exists. If a test of yours compares the issues of a validator exactly, they now have `params`.

- 76fa4e7: Security, for `shared-schema` projects: a request that names a tenant now reaches only what is of that tenant (DATA-19, ADR 0042). A project with one tenant that sends no `X-Tenant` is not affected.

  - `roles`: `PATCH /api/v1/roles/roles/:id` looks for the role in the tenant. Before, a role of another tenant, or of none, could be renamed and its rules changed.
  - `users`: an account is changed only when all of its roles are of the tenant (`403 USERS_SHARED_ACCOUNT`); the groups route checks the tenant; a new person needs a role of the tenant (`422 USERS_ROLE_REQUIRED`, before it answered 404 after making the account).
  - `notifications`: recipients named by id must be of the tenant (`422 NOTIFICATIONS_RECIPIENT_UNKNOWN`); the support list, get, delete and bulk delete reach no row from a tenant.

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
- Updated dependencies [a8208cf]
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
- Updated dependencies [9920490]
- Updated dependencies [1c99ae7]
- Updated dependencies [02b9621]
  - @bieberkit/admin-antd@0.5.0
  - @bieberkit/admin-core@0.5.0
  - @bieberkit/data@0.5.0
  - @bieberkit/core@0.5.0
  - @bieberkit/http@0.5.0
  - @bieberkit/transfer@0.5.0
  - @bieberkit/auth@0.5.0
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
  - @bieberkit/core@0.4.1
  - @bieberkit/data@0.4.1
  - @bieberkit/http@0.4.1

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

- Updated dependencies [a62b594]
- Updated dependencies [f651cd1]
- Updated dependencies [e9e15e8]
- Updated dependencies [3d9182a]
  - @bieberkit/auth@0.4.0
  - @bieberkit/http@0.4.0
  - @bieberkit/admin-core@0.4.0
  - @bieberkit/admin-antd@0.4.0
  - @bieberkit/core@0.4.0
  - @bieberkit/data@0.4.0

## 0.3.0

### Minor Changes

- 34f5f66: Operations for an enterprise (OPS-01 to OPS-06). The mail and delete routes of the base plugins honor `Idempotency-Key`; a `DELETE` route may now be `idempotent`, and a 204 is replayed. Invitations and the audit export are limited per person (`limitActor`, `AUTH_ACTION_LIMITED`). `GET /api/v1/settings/export` and `POST /api/v1/settings/import?dryRun=true` carry settings between environments, with secrets left out. `MEDIA_AUDIT_DOWNLOADS=true` audits the reading of private files. New indexes keep the lists of users and of the audit log off full scans (data step 0.5.0, auth migration 0.7.0), and `@bieberkit/testing` exports `planOf`, `fullScans` and `analyze` for tests of a query plan. The lists of users, media and the audit log are tested at 100 000 rows on the three dialects.

- 20908d4: Security policies (POL-01 to POL-05). `@bieberkit/auth` declares the `security.*` settings and reads them on every request through a `PolicyReader` port that `@bieberkit/server` fills from the settings service (ADR 0031). The authenticator enforces an idle and an absolute session limit (`AUTH_SESSION_EXPIRED`), a second factor for everyone with a grace period (`AUTH_MFA_ENROL_REQUIRED`, `mfaEnrolBy` in `GET /users/me`) and a network allowlist for roles flagged `ipRestricted` (`AUTH_NETWORK_DENIED`, audited, fail closed). Sign in revokes the oldest sessions beyond `security.session.max-concurrent` and mails a notice for a new device.

  Auth migration 0.7.0 adds `bk_auth_roles.ip_restricted` and the table `bk_auth_known_devices`. The roles routes take and return `ipRestricted`. `defineSetting` accepts a `guard`, and the settings service refuses a change that locks the person out with `SETTINGS_SELF_LOCKOUT`. `Principal` gains `mfaEnrolBy`.

  Setting keys are kebab-case, so `security.session.idle-minutes` and not `idleMinutes`.

  Managed identities and delegated administration (IDN-02, IDN-03, ROL-09). A user whose `source` is not `local` cannot be renamed, re-mailed, disabled or enabled through the users routes (`USERS_MANAGED_EXTERNALLY`) without the new permission `users.override-external`. The user service gives provider plugins `upsertExternalUser` and `setExternalDisabled`. A role can be assigned for one group only (`groupId`), users have groups (`PUT /users/:id/groups`), and a manager whose roles are limited to groups reaches the users of those groups only (`USERS_OUT_OF_SCOPE`). The users detail has `groups`. Auth migration 0.7.0 also adds `bk_auth_user_roles.scope_group` and `bk_auth_user_groups`.

- 210b082: Users and roles are complete on the API side (USR-01 to USR-12, ROL-01 to ROL-08). `@bieberkit/auth` gains `createUserService` (list with filters and cursors, detail, create with roles or by invitation, change, disable, delete by anonymizing, sessions, reset and MFA-reset mail) and a role service with batches, duplicate, delete with `reassignTo`, member pages, effective permissions, an MFA warning and an escalation guard. Nobody acts on themselves, and the last active administrator keeps the role. Auth migration 0.6.0 adds `last_sign_in_at`, `deleted_at` and an index on `lower(name)`. `createAuth({ mail })` takes `sendInvite` and `sendMfaReset`.

  Breaking for clients of the thin slice: the users list answers `{ data, meta }` and takes `pageSize` instead of `limit`; `POST /api/v1/roles/roles/:id/assign` and `.../revoke` take `userIds` and answer `results`; `GET /api/v1/roles/permissions` answers objects; deleting a role with members needs `reassignTo`. A role can only be created, changed or given by someone who holds its permissions.

### Patch Changes

- Updated dependencies [b7300dc]
- Updated dependencies [88a425e]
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
  - @bieberkit/http@0.3.0
  - @bieberkit/auth@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [7e00afe]
  - @bieberkit/auth@0.2.0
  - @bieberkit/http@0.2.0
  - @bieberkit/core@0.2.0
  - @bieberkit/data@0.2.0
