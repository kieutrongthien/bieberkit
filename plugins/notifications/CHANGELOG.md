<!--
  BieberKit

  @file        plugins/notifications/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/plugin-notifications.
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

# @bieberkit/plugin-notifications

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
  - @bieberkit/mail@1.2.0

## 1.1.0

### Patch Changes

- a8b4016: A notification is refused with `NOTIFICATIONS_RECIPIENT_UNKNOWN` (422) when a recipient is not a user that exists, instead of being written for nobody and answered as sent. The send dialog refuses a typed name that is not the id of a user. The job that expands a large role skips a holder whose account is gone.
- Updated dependencies [7b105c0]
- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/admin-antd@1.1.0
  - @bieberkit/data@1.1.0
  - @bieberkit/auth@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/queue@1.1.0
  - @bieberkit/mail@1.1.0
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
  - @bieberkit/mail@1.0.0
  - @bieberkit/queue@1.0.0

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
  - @bieberkit/mail@0.7.2
  - @bieberkit/queue@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [99006d9]
  - @bieberkit/http@0.7.1
  - @bieberkit/auth@0.7.1
  - @bieberkit/admin-antd@0.7.1
  - @bieberkit/admin-core@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/mail@0.7.1
  - @bieberkit/queue@0.7.1

## 0.7.0

### Minor Changes

- ca978c5: A created notification now tells its recipient, and only them, over the realtime stream (`realtime.toUser`, RT-01), and the unread count of the bell stops polling while the stream is open and is read again when a `notifications.created` signal comes (RT-03). Without a stream it is read each minute, as before (RT-02).

### Patch Changes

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
- Updated dependencies [f36d2fb]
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
  - @bieberkit/mail@0.7.0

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
  - @bieberkit/mail@0.6.1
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
  - @bieberkit/data@0.6.0
  - @bieberkit/mail@0.6.0
  - @bieberkit/queue@0.6.0

## 0.5.0

### Minor Changes

- 35c535e: The screens of the base plugins (UI-27 to UI-32): each plugin ships its own, through its export `./admin`. A project gets them by upgrading and building its admin again.

  - `@bieberkit/admin-antd` and `@bieberkit/admin-core` give what the screens share: `<DataList>`, `useCursorList()` with `<Pager>`, `useAction()`, `<Refusal>`, `useAdminSearch()`, `listOf()` and `queryOf()`.
  - `roles`, `settings` and `notifications` gain the export `./admin`, with React, Ant Design and the admin packages as optional peers.
  - `media` has one new route, `GET /api/v1/media/limits` (`media.upload`), and `MediaService` has `limits()`.
  - Fixed: the file and image fields called `/api/v1/media` instead of `/api/v1/media/media`, so an upload from the admin was always `404`.

- 916ea9f: Codes have names that a person reads. `useCodeLabel` gives the name of a permission, a group, an audit action, an entity or a value of a choice: the one that a plugin writes in its messages as `<plugin>.codes.<kind>.<code>`, or one made from the label of the entity and the verb, or the code as words. The six base plugins write a name for each of their permissions in en, vi and zh.
- ec293f7: The screens of notifications are rebuilt: the inbox shows the level, what is new and when it came, with a real empty state, and a delete asks first. The bell of the header shows the last five and leads to the inbox. Sending is in parts, with a preview of what the people get, and the category and the link under "More". Preferences are a table of switches, with each category said as a name.

  For a project that exists: the bell opens a menu instead of going to the inbox at once. A category of your own is said as the words of its code; write `<your-plugin>.codes.value.<category>` to name it.

- 4b9d54e: More options are settings that an administrator can set: how long an invitation lasts and how many invitations of an import are sent each minute (group `users`), the most entries of one export of the audit log (group `audit-log`), and how long read notifications are kept and whether notifications may go by email at all (group `notifications`). The variables that set them before hold until a value is stored, so a project that exists changes nothing. The window that sends a notification says when mail is turned off.
- d6a4437: Sending a notification is a window that a button of "Sent notifications" opens. The page `/send-notification` and its entry in the menu are gone. A person who may send and may not read that list has the button in the inbox.

  The admin has an eleventh slot, `listActions`: buttons at the top of the generic list of an entity, or of every list with `*`. A button is given `entity` and `changed()`, which reads the list again (`ListActionProps`).

  For a project that exists: take `/send-notification` out of `admin.menu` if you named it, and out of links of your own.

### Patch Changes

- c5a70a5: A person chooses Light, Dark or System in the menu of the account, and the browser keeps the choice. The language moved from the header into that menu. On a phone the header is one row, with the box that goes to a page and the account in it. The entries of the inbox and of sending have icons of their own, and the list of the entity of notifications is named "Sent notification", so that it is not read as a second inbox.
- 3058dcc: The audit log reads as sentences, under the day that each entry happened. It is asked about by person, kind of action, kind of record and period; ids are under "More filters". The detail shows what changed, with codes and raw data in "Technical details". There is one export with a choice of format, holds are said in words, and the history tab of a record reads the same way. Each plugin names the actions that it records, in English, Vietnamese and Chinese.

  For a project that exists: an action of your own reads as a sentence made from its code. Write `<your-plugin>.codes.audit.<action>` in your messages to say it in your own words. Tests of your own that find things on these screens by a text may need the new texts.

- ff0f5c2: The generic list and form use the page frame of the admin: fields, choices and moves are said by name, a value is written as a person reads it, a delete names the record, and a change of a form is saved from a bar. The home page greets the person, offers to add what they may add, and shows blocks of the `users`, `audit-log` and `media` plugins in place of tiles of the menu. A new password says whether each rule is met as it is typed, a wrong current password is said at its field, and "My account" is in sections. The list of `notifications.Notification` is "Sent notifications". `SaveBar` takes `bare`.

  For a project that exists:

  - Columns and labels of your entities read as the words of their keys ("Created at", "Account" for `accountId`). Write `<your-plugin>.codes.field.<module.Entity>.<key>` and `<your-plugin>.codes.value.<choice>` to say them in your own words and languages.
  - Tests of your own that find fields, choices or moves by their keys with an exact match need the new names. A search that is not exact still finds most of them.
  - An edit form has no Save button until something changes; the bar has it. The way back is the link above the title.

- 5de2dd2: Lists and the page of a record say who a person is, and not their id.

  - A contribution of the `fields` slot of an admin part may give `names`, a `NameResolver` that is asked once for the values of a page. It may give names with no control. One with neither stops the build (`field-without-use`). Code of your own that reads `load` of a field contribution must allow for it to be missing.
  - The `users` plugin names the widget `person`: write `.admin({ widget: 'person' })` on a field that holds the id of a user. `GET /api/v1/users/users` takes `ids`, at most 100, within what the caller may see (`users.read`, the tenant and the groups of a manager).
  - `_meta` keeps the widget that an entity declares as `declaredWidget`, also for a person who may only read the field.
  - "Sent notifications" shows the name of the recipient.

  For a project that exists: run `bieberkit generate`, as the API has a new parameter.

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
  - @bieberkit/queue@0.5.0
  - @bieberkit/mail@0.5.0

## 0.4.1

### Patch Changes

- 4b6de6f: Every file of a module and of a plugin is now in the folder of its kind (`entities/`, `services/`, `routes/`, `jobs/`, `events/`, and in `admin/` the folders `pages/`, `tabs/`, `fields/`, `components/`, `lib/`, `messages/`). The base plugins and the shell of the admin were reorganized with no change of their public API.

  - `bieberkit check layout` warns about a file of a module or a plugin that is out of place. It does not fail the check.
  - `make:plugin` writes the new layout, and the `AGENTS.md` of a new project says it.

- @bieberkit/auth@0.4.1
  - @bieberkit/core@0.4.1
  - @bieberkit/data@0.4.1
  - @bieberkit/http@0.4.1
  - @bieberkit/mail@0.4.1
  - @bieberkit/queue@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies [a62b594]
- Updated dependencies [e9e15e8]
- Updated dependencies [3d9182a]
  - @bieberkit/auth@0.4.0
  - @bieberkit/http@0.4.0
  - @bieberkit/core@0.4.0
  - @bieberkit/data@0.4.0
  - @bieberkit/mail@0.4.0
  - @bieberkit/queue@0.4.0

## 0.3.0

### Minor Changes

- c90bf7e: Notifications are complete on the API side (NTF-01 to NTF-07). The `notifier` service sends to a user, a list or a role inside the caller's transaction, with levels, categories, links, data, dedupe keys, expiry, preferences per category and channel, mail through the outbox, and a `notifications.created` event. The signed-in person lists, counts, reads, reads all, deletes and sets preferences under `/api/v1/notifications/me`. A daily job prunes old and expired notifications (`NOTIFICATIONS_RETENTION_DAYS`).

  Platform: `@bieberkit/queue` types the `schedules` contribution and gives `schedulesOf`, which the scheduler role now runs. The sync driver runs a job from the outbox after the dispatcher's transaction, and `queue.settle()` waits for such jobs. `Mail` gains `prepare(message)` for an outbox intent.

  Breaking for clients of the thin slice: the entity routes of notifications keep only list, get and delete. Creating is `POST /api/v1/notifications/send` with the new permission `notifications.send`. A caller of the sync queue that read a job's effect right after `publish` now awaits `queue.settle()`.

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
  - @bieberkit/mail@0.3.0
  - @bieberkit/http@0.3.0
  - @bieberkit/auth@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [7e00afe]
  - @bieberkit/auth@0.2.0
  - @bieberkit/core@0.2.0
  - @bieberkit/data@0.2.0
