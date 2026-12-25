<!--
  BieberKit

  @file        packages/admin-core/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/admin-core.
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

# @bieberkit/admin-core

## 1.2.0

### Minor Changes

- 1efa345: A change of more than 100 rows, which runs in the background, says how it ended (API-14). The list asks for the result of the job, tells how many rows changed and how many did not, with the reasons, and is read again. Before, it said only that the change had started. `@bieberkit/admin-core` exports `readBulkJob`, and each row that failed in `bulkSummary` has its `code`.
- 7235f5f: "Keep my changes on top of theirs" keeps the lines that another person added, changed or removed (UI-18, MOD-09). Before, the form sent only the lines that it had, so the line of the other person was deleted. The box of the conflict names the collections that differ and what both sides changed in a line. `@bieberkit/admin-core` exports `reapplyLines(inline, base, mine, theirs)`, the merge behind it.
- 5d4fafa: A restored draft of the generic form keeps what others saved since (UI-17). The draft holds what the form started from, so only what the person typed is put on top of the record as it is now, and a field that both changed is named. Before, a draft put every old value back over the newer ones. The lines of the form are in the draft too, except those of a collection with a personal or encrypted field. In `@bieberkit/admin-core`, `saveDraft` takes this as an optional last argument (`DraftRecord`), and `loadDraftRecord` reads it.
- 9785c73: A conflict and a refusal speak the language of the person (UI-05, UI-18). The refusals that a person meets have a text in English, Vietnamese and Chinese: a value that is used already, a thing that is not allowed, values that are not valid, a record that someone else changed, and a problem of the server. Another code keeps the text of the server. The box of a conflict shows no id of a user, and its time is in the zone of the browser and not in UTC. A filter that is refused says why in the language of the person, with the name of the field.

  `@bieberkit/admin-core` exports `errorText`, `codeText` and `filterFault`, which gives a key of the messages where `filterProblem` gives an English sentence. The sentences of `filterProblem` are new ones.

- e352e8c: The generic list keeps its place (UI-03, UI-12, UI-19). The page and its size are in the address, so Back from a record and a save return to the same page with the same filters. A filter can be undone with Back. Rows can be chosen on more than one page. A delete of the last row of a page shows the page before. A list that cannot be read again keeps its rows, with the error above them. The pager offers no page that the API refuses, and says to filter when there are more than 10,000 rows. The list draws its rows with `DataList`, as the other screens do; on a phone it can be sorted by the columns that it shows.

  `SavedView` takes `page` and `pageSize`, `@bieberkit/admin-core` exports `lastPage` and `MAX_DEPTH`, and `DataList` takes `errorTitle`. The message `list.selectRow` is deprecated: `table.chooseRow` takes its place.

- f6eb111: The generic list has one bar to search and filter it, the `FilterBar` of the other screens (UI-03, UI-11). An entity with `searchable` fields has a search box, which `/` takes the focus to. The fields that offer a choice stand in the bar, and every other condition is under "More filters": a date is taken from a picker, "is one of" picks its choices and its records by name, a tag names the record that a relation points at, a condition takes the place of the one with the same field and operator, and a day of a date and time is the whole day of the person. The saved views are one button.

  `SavedView` takes `q`. `@bieberkit/admin-core` exports `withFilters`, `dayFilters` and `MAX_SEARCH`. A choice of `FilterBar` takes `control`, its search takes `maxLength` and `inputRef`, and the bar takes `filtered` and `onClear`. The messages `list.views`, `list.viewName`, `list.viewSave`, `list.viewDelete` and `list.viewSaved` are deprecated: the texts of `table.view…` take their place.

### Patch Changes

- 53399cd: A required text refuses a value of white space only (SCH-09). Before, `{"name": "   "}` was stored for `f.string({ min: 1 })`. The routes, the imports and the forms of the admin now answer `required` at the field, also for a field that its `requiredWhen` asks for, a required custom field and the name of a person. Nothing is trimmed, an empty text is still for `min` to judge, and an optional field takes what it took. **A client that sends spaces to pass a required field now gets 400.** Stored rows stay as they are; an update that sends such a value again is refused. The OpenAPI document has a `pattern` for these fields.

## 1.1.0

No changes in this release.

## 1.0.0

No changes in this release.

## 0.7.2

### Patch Changes

- 1db2b02: An administrator sets more of the look of the admin from the settings screen. Besides the name, logo, colour, language and appearance, the group "Appearance" now has a logo for the dark palette (`settings.site.logo-dark`), a favicon (`settings.site.favicon`) and the sentence of the sign in by language (`settings.site.tagline`, at most 120 characters for each of `en`, `vi` and `zh`). A picture is chosen from the computer and kept in the setting as a `data:` address of a PNG, JPEG, WebP or SVG file of about 43 KB at most, so it needs no storage; a path of the server or an `https:` address works too. `settings.site.logo` takes the same rule, which refuses a value that the admin could not draw. The look at `GET /api/v1/settings/look` carries the new values; a picture in a setting is answered as `/api/v1/settings/look/<logo|logo-dark|favicon>?v=<version>`, which a new public route serves with a cache for ever, and `GET /api/v1/settings/public` answers the same address for these keys (before, 0.7.1 answered the `data:` value in the list), and `Look` of `@bieberkit/admin-core` gets `logoDark`, `favicon` and `tagline`. A language without a sentence takes the one of `admin.brand.tagline`, then the one of BieberKit. The stored value of a setting may be up to 65,535 characters, with no migration.

## 0.7.1

No changes in this release.

## 0.7.0

### Minor Changes

- 62533dc: `openSignals`, `openSignalsFor` and `keysOf` read the stream of `/api/v1/events` over `EventSource` and say which queries a signal makes stale (RT-02, RT-03). `Meta` has `realtime?: boolean`. A stream that the server refuses is not opened again, so the polls stay on.

- 2f93757: The editor of a publication saves a valid change about two and a half seconds after the last key, says whether the work is saved, and has a switch for it that the browser keeps. A block of an image has a button that opens the media library, with a search and thumbnails of the public pictures, and puts the address of the one chosen in the block. `ContentEditor` takes an optional `imagePicker`; the pages plugin gives it to a person who may read the media library.

- 1ef5ddd: The editor of a page or article has the writing on the left, and publish, language, address and summary on the right. Its toolbar uses one set of icons, stays in view, and a count of words and characters sits under it. `LanguageInput` and `languageName` name a language in the language of the person. Menu entries have icons and show their whole name as a title. The roles screen names every area and wraps its tags, and the settings screen names the groups of documents and privacy.

- f3c55fb: `@bieberkit/documents` renders printable documents to PDF in the worker as the person who asked (MOD-14, DOC-01 to DOC-08, ADR 0065): `defineDocument` with the entity, the permission and a template file; `POST /api/v1/documents/:name/:id` makes a render, a job on the queue `reports` asks the permission and the record again, and the PDF is private, given by a link of 5 minutes and removed after `documents.retention-hours`. `@bieberkit/documents/react-pdf` renders with `@react-pdf/renderer` on a thread of the worker pool and bundles Noto Sans for English and Vietnamese; Chinese needs a font of the project. A module contributes `documents`; the server registers the jobs `documents.render` and `documents.prune` and a migration makes the table `bk_document_renders`. A project that declares no document registers no job. Core reads `DOCUMENTS_RETENTION_HOURS` (1 to 168, 24 by default). The admin has a Print button on the form screen of an entity with a document, and `@bieberkit/testing` takes `documents: { renderer }` in `createTestApp`.

### Patch Changes

- 04b74cc: An editor with nothing written shows "Start writing, or choose a block to insert." in its first line, in the language of the admin, and the words go as soon as something is written. It is a decoration of the editor itself, with no new package.

- 455bfe0: The blocks of a document (image, gallery, video, call to action) are drawn in a frame with a bar that names them and an Edit button, in place of a small `edit` under them. The dialogs of the blocks put a label over each field with room between them, say what the alternative text is for, and show the picture of an address. The paragraphs, quotes and blocks share one left edge. The preview is an icon that keeps its place at the end of the first line of the toolbar. The list of the blocks to insert is as wide as its names. The frame of the writing surface turns to the colour of the brand and keeps its rounded corners. The line at the switch of the automatic save does not repeat what the bar at the bottom or the message of the save says. The dialog that chooses a picture explains what it lists, and shows no paging when there is one page.

- 0bdd68e: An address that no screen has shows a page in the language of the admin, with a way back to the start. A long name in the menu wraps to a second line and is not cut. The menu of a narrow screen no longer stretches the page. The language of the content in the search metadata is chosen from the list that names each language, as in the menus. The link under the recent changes has room, the English text says colour as the rest does, and the filter of the date a person was added is worded better in Vietnamese.

## 0.6.1

### Patch Changes

- e108e37: Improve the content editor with responsive editing and preview, format indicators, undo and redo, and predictable dialog focus. Add optional read-only and validity handling, and let forms disable Save while keeping Discard available.

  Expose the configured block definitions through `useContentBlocks()` for consistent draft recovery. Let forms name their save action and opt out of its global shortcut without losing the leave guard.

## 0.6.0

### Minor Changes

- 2b2bd1c: Add a lazy Tiptap editor to the Ant Design admin. Use `f.custom(contentFieldOptions())` for versioned block JSON in an entity. The admin preview uses the shared public content renderer.

## 0.5.0

### Minor Changes

- c5a70a5: A person chooses Light, Dark or System in the menu of the account, and the browser keeps the choice. The language moved from the header into that menu. On a phone the header is one row, with the box that goes to a page and the account in it. The entries of the inbox and of sending have icons of their own, and the list of the entity of notifications is named "Sent notification", so that it is not read as a second inbox.
- 422b1d1: The name, logo and language of the settings now change the admin: before, nothing read them. Two settings are added, the main color and light or dark, and the five are in the group `appearance`. Only a stored value changes anything, so a project keeps the look of its config until an administrator sets one; a language is used for a person who has chosen none. A part of the admin may say how it looks with the new slot `look`, `useRefreshLook()` asks again, and `themeWith` of `@bieberkit/tokens` puts a color and a mode into a theme. `initialLocale` takes the language that the admin is set to.

  For a project that exists: if you stored a value in `settings.site.name`, `.logo` or `.locale`, the admin shows it from now on.

- f7c6a73: New shared parts for the pages of a plugin: `PageHeader` (it takes the place of the title of the shell, so a page has one heading), `EmptyState`, `StatusBadge`, `PersonCell`, `FilterBar`, `FormSection`, `SaveBar` (with the warning before leaving and the keys of save), `Technical`, `When` and `useConfirm`. `DataList` takes `rowActions`, `rowLabel`, `error` and `onRetry`; while it loads it has the shape of a list, a text as `empty` is drawn as an empty state, and a card of a phone leaves out a field that holds nothing. All are additions: a part that exists keeps building.
- 0a932e6: An advanced table for the pages of a plugin, all additions. `DataList` takes `layout`, `sort` with `onSort` (a column says what the API sorts it by in `sortKey`; on a phone the sort is a select), and `selection`; its header stays in view, and a column can be `hidden` until a person shows it. Beside it: `TableSettings` and `useTableLayout` (show, hide and move columns, two densities, kept for each person), `SavedViews`, `useSelection` (a choice of rows across pages), `SelectionBar`, `runForEach` with `BulkResult`, and `useExport` with `ExportButton` (CSV of the matching or the chosen rows, escaped against formulas and readable by a spreadsheet in every language). `Pager` takes `pageSize` and `onPageSize`.
- 35c535e: The screens of the base plugins (UI-27 to UI-32): each plugin ships its own, through its export `./admin`. A project gets them by upgrading and building its admin again.

  - `@bieberkit/admin-antd` and `@bieberkit/admin-core` give what the screens share: `<DataList>`, `useCursorList()` with `<Pager>`, `useAction()`, `<Refusal>`, `useAdminSearch()`, `listOf()` and `queryOf()`.
  - `roles`, `settings` and `notifications` gain the export `./admin`, with React, Ant Design and the admin packages as optional peers.
  - `media` has one new route, `GET /api/v1/media/limits` (`media.upload`), and `MediaService` has `limits()`.
  - Fixed: the file and image fields called `/api/v1/media` instead of `/api/v1/media/media`, so an upload from the admin was always `404`.

- 916ea9f: Codes have names that a person reads. `useCodeLabel` gives the name of a permission, a group, an audit action, an entity or a value of a choice: the one that a plugin writes in its messages as `<plugin>.codes.<kind>.<code>`, or one made from the label of the entity and the verb, or the code as words. The six base plugins write a name for each of their permissions in en, vi and zh.
- 692b8de: The export of the admin is made by the server (IO-01, IO-05, UI-40). **Export** on the people and on every generic list opens a box: the chosen rows or all that match the filters, Excel or CSV. The worker makes the file and the browser saves it; the box says why when there is none, and closing it cancels an export that waits. The file holds every column that the person may read, with headers in the language of the admin, so `POST /api/v1/transfers/exports` takes `language`. The CSV that the browser made from the pages of a list, at most 10,000 rows and with no entry in the audit log, is gone. `@bieberkit/admin-core` adds `askExport`, `readExport`, `cancelExport`, `exportProblem`, `pollDelay` and `MOST_CHOSEN`; a plugin screen shows `<ExportButton definition="…" query={…} chosen={…} />` of `@bieberkit/admin-antd`. The messages `list.export`, `list.exportTruncated` and `list.exportError` are gone.

  **A project that exists** needs a running worker for an export, as it does for its other jobs.

- 0dd5262: **Import** on the people and on every generic list whose rows a person may create (IO-02, IO-03, UI-40). A window in four steps: the file (CSV or Excel, with an empty one to fill), the columns with a suggested mapping and what happens to a record that exists, the dry run with the rows that would fail and why, and the run with its progress. Closing it keeps the import on the server, and opening it again goes on. `@bieberkit/admin-core` adds `readImportRights`, `sendImport`, `checkImport`, `runImport`, `readImport`, `openImport`, `removeImport`, `importStep`, `missingColumns`, `importFileProblem`, `importProblem` and `templateAddress`; a plugin screen shows `<ImportButton definition="…" name="…" onImported={…} />` of `@bieberkit/admin-antd`.

  Nothing in a project has to change.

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

- 4659de4: The page of a record that has no route that changes it, such as a sent notification, was a form to edit it for a person who held the permission: nothing in it could be saved. It now shows the values as text under the name of the record. `viewedOnly` of `@bieberkit/admin-core` is the entity as such a page shows it.
- d6a4437: Sending a notification is a window that a button of "Sent notifications" opens. The page `/send-notification` and its entry in the menu are gone. A person who may send and may not read that list has the button in the inbox.

  The admin has an eleventh slot, `listActions`: buttons at the top of the generic list of an entity, or of every list with `*`. A button is given `entity` and `changed()`, which reads the list again (`ListActionProps`).

  For a project that exists: take `/send-notification` out of `admin.menu` if you named it, and out of links of your own.

### Patch Changes

- ff0f5c2: The generic list and form use the page frame of the admin: fields, choices and moves are said by name, a value is written as a person reads it, a delete names the record, and a change of a form is saved from a bar. The home page greets the person, offers to add what they may add, and shows blocks of the `users`, `audit-log` and `media` plugins in place of tiles of the menu. A new password says whether each rule is met as it is typed, a wrong current password is said at its field, and "My account" is in sections. The list of `notifications.Notification` is "Sent notifications". `SaveBar` takes `bare`.

  For a project that exists:

  - Columns and labels of your entities read as the words of their keys ("Created at", "Account" for `accountId`). Write `<your-plugin>.codes.field.<module.Entity>.<key>` and `<your-plugin>.codes.value.<choice>` to say them in your own words and languages.
  - Tests of your own that find fields, choices or moves by their keys with an exact match need the new names. A search that is not exact still finds most of them.
  - An edit form has no Save button until something changes; the bar has it. The way back is the link above the title.

- 562c0e7: Why a row of an import failed is said in the language of the admin: English, Vietnamese or Chinese, in the list of problems and in the file of the failed rows, which also names the columns in that language. The admin sends its language with the check of a file (`POST /api/v1/transfers/imports/:id/check` takes `language`). The answers of the API are otherwise unchanged, and stay in English.

  - A transfer of your own says its refusals with `import.messages`, by language and by the code of the error. Without a sentence, a refusal keeps its own words.
  - `ValidationIssue` has `params`, the values of the rule that failed, and `ValidationFailed` keeps its `issues` on the server.

  Nothing to change in a project that exists. If a test of yours compares the issues of a validator exactly, they now have `params`.

- 976a2e8: A pass over every screen in the three languages:

  - Chinese buttons of two characters have no space inside, so a screen reader says the text that is seen.
  - Vietnamese texts put the tone mark in one place ("Xóa", "Khóa", "Hủy", "Tùy"). The delete button of a list was written one way and named the other way.
  - The columns, fields and levels of "Sent notifications" are said in each language.
  - The audit log is "Nhật ký kiểm toán" everywhere in Vietnamese, and the second factor is "两步验证" everywhere in Chinese.
  - The size of a file is written as the language writes a number ("25,0 MB" in Vietnamese).
  - The second factor tab of "My account" has the layout of the other tabs.

  For a project that exists: tests of your own that find these Vietnamese or Chinese texts need the new ones.

## 0.4.1

No changes in this release.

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

## 0.3.0

### Minor Changes

- 301f5ab: A field may say when it is shown and when it is required: `f.string(...).optional().admin({ visibleWhen: { field: 'active', eq: false }, requiredWhen: { field: 'active', eq: false } })`. A condition is data (`eq`, `ne`, `in`, `set`, `all`, `any`, `not`). The routes of an entity drop a hidden field and refuse a required one at the field, on create, update and bulk update. `_meta` carries the conditions and the form follows them as the person types. `defineEntity` refuses a condition that names an unknown field.

- e7bea5b: A row that is opened has tabs: its form with the fields that the server fills and its moves, a child table for each entity that points at it (with a button for a new row that starts pointing at it), and its history from the audit log. `relatedOf`, `relatedFilter`, `prefillOf`, `readOnlyOf`, `historyOf` and `client.history` are in `@bieberkit/admin-core`.

- 28782a9: `f.file()` and `f.image()` make a field that holds the id of a media record. A write is refused at the field unless the file exists, is uploaded and is of a type that the field takes, `_meta` draws the field as a file, and the admin sends the file to the storage with a signed URL. The policy of the admin names the origin of the bucket in `connect-src` and `img-src` when the disk is S3. A disk that cannot sign (the local one) cannot take files from the browser.

- 3bdd7f9: `f.hasMany(() => Line).inline()` is now part of the record in the API: the body of a create and an update takes `lines: [{ id?, ... }]`, the answer gives them, they are saved in the transaction of the record with the permissions of the line entity, and a change of them moves the version of the record. `_meta` describes the collection and the admin edits it as a table inside the form. A save of a row now drops the cached row, which showed old values when the row was opened again.

- 241476e: The admin speaks English, Vietnamese and Chinese (UI-05). `@bieberkit/admin-core` exports the dictionaries, `translator`, `localeOf` and the formats of numbers, dates and money. `@bieberkit/admin-antd` has a language select in the header, keeps the choice in the browser, follows the language of the browser otherwise, and gives Ant Design its locale with the two Vietnamese texts that the library lacks.

- 207bf13: The generic list filters by the fields that the metadata marks `filterable`, with the operators that the API takes for each kind, and checks a filter before it sends it. Filters and sort live in the address, so a link opens the same list. A person keeps named views in the browser (per user and entity, at most 20). Rows can be selected and deleted in one bulk call (`client.bulk`, with the outcome of each row), and the list exports to CSV with formula escaping (IO-04), up to 10,000 rows.

- a0c784c: A row of a list shows the moves of its state field as buttons, and a move that asks for something opens a form made from the JSON Schema of its input, which `/api/v1/_meta` now sends for each transition. Selected rows can take one move or one value for a field in a single bulk call. A move shows in the list before the server answers and is taken back when it is refused. A form refuses a value that the schema of its field would refuse. `admin.list` and `admin.title` may name a relation by its field name, and `_meta` gives the key that the API sends (`owner` is `ownerId`).

- 580e729: Under 768 px the list is a stack of cards, and the frame folds its menu. `n` opens a new row and `/` goes to the filters. A person chooses 25, 50 or 100 rows a page. The dictionaries of Vietnamese and Chinese and the Ant Design locales of the two load when the language is chosen; `MESSAGES` is replaced by `loadMessages(locale)` and `ENGLISH`, and `translator` takes a dictionary.

- 1aa0d82: A plugin can add to the admin with the `admin` key of `definePlugin`: pages (with a menu entry), widgets for the dashboard and for the detail of an entity, controls for the fields that name them with `admin.widget`, and screens that replace the list or the form of an entity. Each is a `.js` file in the folder `admin` of the package, which the web role serves under the admin; the admin gives it React, Ant Design and its client. A contribution that is not valid, or a file that is missing, stops the boot with all the problems. `_meta` carries `extensions` and fills `menu`.

- a8b3cf2: The admin sends the errors that nothing caught, and the Core Web Vitals of a sample of the visits, to the new public route `POST /api/v1/_client-reports`. The server hands an error to the error reporter as a warning of the source `client` and counts a vital in the metrics. The report has no email, no long number and no id of a record.

- 4f88ebd: The admin keeps working when things go wrong. `@bieberkit/admin-core` exports the retry policy and backoff, the offline state, the detection of a missing chunk, dirty tracking, local drafts, the three-way merge of a conflict, the keyboard shortcuts and the builders of error and web-vital reports; `AdminApiError` carries the `current` row of a 412. `@bieberkit/admin-antd` loads each screen as its own chunk, has an error boundary for each route, an offline banner, an unsaved-change guard, a local draft of each form, Ctrl/Cmd+S, and a conflict view that shows who changed the row and which fields differ. `pnpm check:admin-size` measures the initial JavaScript against 400 kB.

- 0089e52: `.searchable()` on a string or an email folds it (`ci_ai` unless it says `ci`) and a list of an entity with a searchable, indexed field takes `q`: the rows where one of the fields starts with the text, whatever the case and the diacritics. `_meta` lists the searchable fields and the field that names a row of a relation. The admin picks a relation by typing, and a list names the related row. `include` together with `fields` gives the included row whole; it was a `500`.

## 0.2.0

No changes in this release.
