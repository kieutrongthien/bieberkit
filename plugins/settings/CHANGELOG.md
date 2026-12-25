<!--
  BieberKit

  @file        plugins/settings/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/plugin-settings.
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

# @bieberkit/plugin-settings

## 1.2.0

### Patch Changes

- b0e8364: Dead jobs and the log of webhook deliveries are deleted after 30 days (Q-04, WH-05). Before, they stayed for ever. Each has a setting, `queue.dead-retention-days` and `webhooks.retention-days`, which starts from `QUEUE_DEAD_RETENTION_DAYS` and `WEBHOOKS_RETENTION_DAYS`. **The first run after the upgrade deletes what is older than 30 days**: set a longer time before you upgrade if you need older ones. `queue.purge` takes `deadOlderThanMs`; without it dead jobs stay, as before.
- 38c2462: A list that is sorted by a long text goes on to its next page: a cursor may be 8,192 characters (`MAX_CURSOR_LENGTH`) in the place of 1,024 (DATA-11). Before, some 250 letters with Vietnamese marks were enough for a 500. A text that is longer still is a 400 `DATA_CURSOR_INVALID` that says to sort by a shorter field, and a page that is asked for by its number works.
- Updated dependencies [a1fb2bb]
- Updated dependencies [1efa345]
- Updated dependencies [ff40d94]
- Updated dependencies [a8d429d]
- Updated dependencies [17f5b46]
- Updated dependencies [7235f5f]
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
- Updated dependencies [21fdcd2]
- Updated dependencies [6266928]
- Updated dependencies [bb75a3a]
  - @bieberkit/http@1.2.0
  - @bieberkit/admin-core@1.2.0
  - @bieberkit/admin-antd@1.2.0
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0
  - @bieberkit/cache@1.2.0
  - @bieberkit/tokens@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7b105c0]
- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/admin-antd@1.1.0
  - @bieberkit/data@1.1.0
  - @bieberkit/cache@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/admin-core@1.1.0
  - @bieberkit/core@1.1.0
  - @bieberkit/tokens@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/admin-antd@1.0.0
  - @bieberkit/admin-core@1.0.0
  - @bieberkit/cache@1.0.0
  - @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/http@1.0.0
  - @bieberkit/tokens@1.0.0

## 0.7.2

### Patch Changes

- 1db2b02: An administrator sets more of the look of the admin from the settings screen. Besides the name, logo, colour, language and appearance, the group "Appearance" now has a logo for the dark palette (`settings.site.logo-dark`), a favicon (`settings.site.favicon`) and the sentence of the sign in by language (`settings.site.tagline`, at most 120 characters for each of `en`, `vi` and `zh`). A picture is chosen from the computer and kept in the setting as a `data:` address of a PNG, JPEG, WebP or SVG file of about 43 KB at most, so it needs no storage; a path of the server or an `https:` address works too. `settings.site.logo` takes the same rule, which refuses a value that the admin could not draw. The look at `GET /api/v1/settings/look` carries the new values; a picture in a setting is answered as `/api/v1/settings/look/<logo|logo-dark|favicon>?v=<version>`, which a new public route serves with a cache for ever, and `GET /api/v1/settings/public` answers the same address for these keys (before, 0.7.1 answered the `data:` value in the list), and `Look` of `@bieberkit/admin-core` gets `logoDark`, `favicon` and `tagline`. A language without a sentence takes the one of `admin.brand.tagline`, then the one of BieberKit. The stored value of a setting may be up to 65,535 characters, with no migration.
- Updated dependencies [c5efc0f]
- Updated dependencies [f727da9]
- Updated dependencies [1db2b02]
  - @bieberkit/cache@0.7.2
  - @bieberkit/core@0.7.2
  - @bieberkit/admin-core@0.7.2
  - @bieberkit/admin-antd@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/http@0.7.2
  - @bieberkit/tokens@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [99006d9]
  - @bieberkit/http@0.7.1
  - @bieberkit/cache@0.7.1
  - @bieberkit/admin-antd@0.7.1
  - @bieberkit/admin-core@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/tokens@0.7.1

## 0.7.0

### Patch Changes

- 1ef5ddd: The editor of a page or article has the writing on the left, and publish, language, address and summary on the right. Its toolbar uses one set of icons, stays in view, and a count of words and characters sits under it. `LanguageInput` and `languageName` name a language in the language of the person. Menu entries have icons and show their whole name as a title. The roles screen names every area and wraps its tags, and the settings screen names the groups of documents and privacy.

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
- Updated dependencies [6a20dae]
  - @bieberkit/admin-antd@0.7.0
  - @bieberkit/admin-core@0.7.0
  - @bieberkit/core@0.7.0
  - @bieberkit/data@0.7.0
  - @bieberkit/http@0.7.0
  - @bieberkit/cache@0.7.0
  - @bieberkit/tokens@0.7.0

## 0.6.1

### Patch Changes

- Updated dependencies [cee6dab]
- Updated dependencies [e108e37]
  - @bieberkit/admin-antd@0.6.1
  - @bieberkit/admin-core@0.6.1
  - @bieberkit/cache@0.6.1
  - @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1
  - @bieberkit/http@0.6.1
  - @bieberkit/tokens@0.6.1

## 0.6.0

### Minor Changes

- 1e8e117: Add admin-editable localized public-site error and maintenance settings with a dedicated site-policy endpoint.

### Patch Changes

- edb4e4c: Use consistent Vietnamese spelling for deletion and the standard audit log name in media settings and the settings reset message.

- 9b6af1f: Serve tagged published HTML with shared cache headers after a successful site policy read. Setting changes invalidate the policy tag through the outbox. Generated tests exercise the Start route with a visitor cookie, and the public proxy sends private cache headers on API responses.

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
  - @bieberkit/cache@0.6.0
  - @bieberkit/data@0.6.0
  - @bieberkit/tokens@0.6.0

## 0.5.0

### Minor Changes

- 422b1d1: The name, logo and language of the settings now change the admin: before, nothing read them. Two settings are added, the main color and light or dark, and the five are in the group `appearance`. Only a stored value changes anything, so a project keeps the look of its config until an administrator sets one; a language is used for a person who has chosen none. A part of the admin may say how it looks with the new slot `look`, `useRefreshLook()` asks again, and `themeWith` of `@bieberkit/tokens` puts a color and a mode into a theme. `initialLocale` takes the language that the admin is set to.

  For a project that exists: if you stored a value in `settings.site.name`, `.logo` or `.locale`, the admin shows it from now on.

- 35c535e: The screens of the base plugins (UI-27 to UI-32): each plugin ships its own, through its export `./admin`. A project gets them by upgrading and building its admin again.

  - `@bieberkit/admin-antd` and `@bieberkit/admin-core` give what the screens share: `<DataList>`, `useCursorList()` with `<Pager>`, `useAction()`, `<Refusal>`, `useAdminSearch()`, `listOf()` and `queryOf()`.
  - `roles`, `settings` and `notifications` gain the export `./admin`, with React, Ant Design and the admin packages as optional peers.
  - `media` has one new route, `GET /api/v1/media/limits` (`media.upload`), and `MediaService` has `limits()`.
  - Fixed: the file and image fields called `/api/v1/media` instead of `/api/v1/media/media`, so an upload from the admin was always `404`.

- 916ea9f: Codes have names that a person reads. `useCodeLabel` gives the name of a permission, a group, an audit action, an entity or a value of a choice: the one that a plugin writes in its messages as `<plugin>.codes.<kind>.<code>`, or one made from the label of the entity and the verb, or the code as words. The six base plugins write a name for each of their permissions in en, vi and zh.
- 851a72a: The screens of Roles and Settings are rebuilt on the page frame of the admin.

  - Roles: the list shows the areas that each role opens and how many hold it. Permissions are shown by name, with a search and "all of this module". A built-in role reads as text. A change is saved from a bar that shows while there is one.
  - Settings: every group is on one page, with one save for all changes. A setting that is refused keeps its reason and what was typed, and the others are saved. Reset shows only for a changed value. Keys are in "Technical details". The import takes a dropped file and names each setting.

  For a project that exists: tests of its own that find things on these two screens by a text may need the new texts. `?tab=<group>` of the settings page now scrolls to the group.

- b221f35: A setting can name a variable of the server (`env`). The variable holds while nobody has stored a value, so a project that sets it keeps what it has, and a reset in the admin goes back to it. A number can declare `min` and `max`. `readSetting(services, def)` reads a setting with or without the settings plugin. The views of the settings say `env`, `fromServer`, `min` and `max`.
- b4708fc: The settings are shown one group at a time, with a list of the groups, a search over every setting, and for each value where it comes from: stored by an administrator, a variable of the server, or the default. A number says its bounds, the allowed types of files are chosen by name, and the main color has a swatch. `SaveBar` takes `keepsQuery`, for a screen that keeps what is typed while only the query of its address changes. The description of `MEDIA_AUDIT_DOWNLOADS` is in plain words.

  For a project that exists: browser tests of your own that drive the settings page need to open the group first.

- e7372de: A person with the new permission `settings.system` sees what the server runs on: its version and address, whether the database, cache, storage and mail answer, the installed plugins with their permissions, and every variable with its description. A secret is never sent: the report says only whether it is set. A button sends a test mail to the person who asks, five times in ten minutes at most. The report is not given inside a tenant. The server registers the framework service `system`; `createTestApp` takes `system` to stand for it.

  For a project that exists: the built-in role `admin` has the permission already. Give it to another role if that role should see the page.

### Patch Changes

- 3058dcc: The audit log reads as sentences, under the day that each entry happened. It is asked about by person, kind of action, kind of record and period; ids are under "More filters". The detail shows what changed, with codes and raw data in "Technical details". There is one export with a choice of format, holds are said in words, and the history tab of a record reads the same way. Each plugin names the actions that it records, in English, Vietnamese and Chinese.

  For a project that exists: an action of your own reads as a sentence made from its code. Write `<your-plugin>.codes.audit.<action>` in your messages to say it in your own words. Tests of your own that find things on these screens by a text may need the new texts.

- 7d59930: The settings of security and of the site have their names and help in English, Vietnamese and Chinese. The help of the allowed networks no longer names a field of the code.
- 971c871: A setting that is read while the caller holds a transaction is read in that transaction. Before, the read asked for another connection and, on SQLite, never answered. Nothing of a project changes.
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
- Updated dependencies [d350873]
- Updated dependencies [5f3bda3]
- Updated dependencies [a7b0273]
- Updated dependencies [e391d7e]
- Updated dependencies [692b8de]
- Updated dependencies [ff0f5c2]
- Updated dependencies [ecc1d57]
- Updated dependencies [e7a90a8]
- Updated dependencies [ce133b2]
- Updated dependencies [562c0e7]
- Updated dependencies [0dd5262]
- Updated dependencies [a6338b7]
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
- Updated dependencies [b221f35]
- Updated dependencies [b4708fc]
- Updated dependencies [3e2d50f]
- Updated dependencies [5f16191]
- Updated dependencies [ca146f4]
- Updated dependencies [f3bc2e0]
- Updated dependencies [49616c9]
- Updated dependencies [e7372de]
- Updated dependencies [976a2e8]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
- Updated dependencies [1c99ae7]
  - @bieberkit/admin-antd@0.5.0
  - @bieberkit/admin-core@0.5.0
  - @bieberkit/tokens@0.5.0
  - @bieberkit/data@0.5.0
  - @bieberkit/core@0.5.0
  - @bieberkit/http@0.5.0
  - @bieberkit/cache@0.5.0

## 0.4.1

### Patch Changes

- 4b6de6f: Every file of a module and of a plugin is now in the folder of its kind (`entities/`, `services/`, `routes/`, `jobs/`, `events/`, and in `admin/` the folders `pages/`, `tabs/`, `fields/`, `components/`, `lib/`, `messages/`). The base plugins and the shell of the admin were reorganized with no change of their public API.

  - `bieberkit check layout` warns about a file of a module or a plugin that is out of place. It does not fail the check.
  - `make:plugin` writes the new layout, and the `AGENTS.md` of a new project says it.

- @bieberkit/cache@0.4.1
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
  - @bieberkit/cache@0.4.0
  - @bieberkit/data@0.4.0

## 0.3.0

### Minor Changes

- 34f5f66: Operations for an enterprise (OPS-01 to OPS-06). The mail and delete routes of the base plugins honor `Idempotency-Key`; a `DELETE` route may now be `idempotent`, and a 204 is replayed. Invitations and the audit export are limited per person (`limitActor`, `AUTH_ACTION_LIMITED`). `GET /api/v1/settings/export` and `POST /api/v1/settings/import?dryRun=true` carry settings between environments, with secrets left out. `MEDIA_AUDIT_DOWNLOADS=true` audits the reading of private files. New indexes keep the lists of users and of the audit log off full scans (data step 0.5.0, auth migration 0.7.0), and `@bieberkit/testing` exports `planOf`, `fullScans` and `analyze` for tests of a query plan. The lists of users, media and the audit log are tested at 100 000 rows on the three dialects.

- 20908d4: Security policies (POL-01 to POL-05). `@bieberkit/auth` declares the `security.*` settings and reads them on every request through a `PolicyReader` port that `@bieberkit/server` fills from the settings service (ADR 0031). The authenticator enforces an idle and an absolute session limit (`AUTH_SESSION_EXPIRED`), a second factor for everyone with a grace period (`AUTH_MFA_ENROL_REQUIRED`, `mfaEnrolBy` in `GET /users/me`) and a network allowlist for roles flagged `ipRestricted` (`AUTH_NETWORK_DENIED`, audited, fail closed). Sign in revokes the oldest sessions beyond `security.session.max-concurrent` and mails a notice for a new device.

  Auth migration 0.7.0 adds `bk_auth_roles.ip_restricted` and the table `bk_auth_known_devices`. The roles routes take and return `ipRestricted`. `defineSetting` accepts a `guard`, and the settings service refuses a change that locks the person out with `SETTINGS_SELF_LOCKOUT`. `Principal` gains `mfaEnrolBy`.

  Setting keys are kebab-case, so `security.session.idle-minutes` and not `idleMinutes`.

  Managed identities and delegated administration (IDN-02, IDN-03, ROL-09). A user whose `source` is not `local` cannot be renamed, re-mailed, disabled or enabled through the users routes (`USERS_MANAGED_EXTERNALLY`) without the new permission `users.override-external`. The user service gives provider plugins `upsertExternalUser` and `setExternalDisabled`. A role can be assigned for one group only (`groupId`), users have groups (`PUT /users/:id/groups`), and a manager whose roles are limited to groups reaches the users of those groups only (`USERS_OUT_OF_SCOPE`). The users detail has `groups`. Auth migration 0.7.0 also adds `bk_auth_user_roles.scope_group` and `bk_auth_user_groups`.

- 288b6b4: Settings are declared (ADR 0030). `@bieberkit/core` exports `defineSetting` and `SettingDef`, and a plugin or module contributes `settings: [...]`; `definePlugin` checks the key prefix. The settings plugin serves the `settings` service (`get(def)` typed by the declaration, cached and flushed after commit, `set`, `reset`) and the routes `GET /api/v1/settings/settings`, `GET/PUT/DELETE .../:key` and `GET /api/v1/settings/public`. Secrets are encrypted with `APP_KEY` and never returned. Tenant values fall back to the global value, then to the default.

  Breaking for clients of the thin slice: the generated entity routes of `settings.Setting` are gone, and an undeclared key is `SETTINGS_UNKNOWN_KEY`. The `bk_settings` table gains `scope` and `secret_value`, and its key is unique for each scope, which a project picks up with `migrate:make`. Server and seed now give the database the key ring of `APP_KEY`, and the test client gains `put`.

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
  - @bieberkit/cache@0.3.0

## 0.2.0

### Patch Changes

- @bieberkit/core@0.2.0
  - @bieberkit/data@0.2.0
