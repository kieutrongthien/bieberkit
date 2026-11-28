<!--
  BieberKit

  @file        docs/modules/admin-screens.md
  @description Module spec of the admin screens of the base plugins (UI-27 to UI-32): their pages, what each does, who sees it, and what they share.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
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

# Screens of the base plugins

- Spec sections: UI-25, UI-27 to UI-32, UI-34 to UI-36, UI-05, UI-07, UI-16
- Status: **Approved on 2026-11-28 by delegation of the maintainer** ("decide as a senior developer"). The test review of the items tagged [D] is delegated with it.

## Approach

Each plugin ships its screens in its admin part, drawn with Ant Design in the identity of UI-23. What two plugins need is a shared piece of `@bieberkit/admin-antd`, never a copy. No screen is built from the generic entity screens except where the API is already one (the notifications for support).

A page of a plugin has one segment (`/users`). What is opened on it is in the address as a query (`/users?user=<id>`), so a reload and the back button work.

## Shared pieces (`@bieberkit/admin-antd`)

| Piece                                  | What it does                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| `useAdminSearch()`                     | The query of the address, as texts                                                        |
| `<Refusal>`, `refusalOf()`             | A refusal of the server with its text and its fix (UI-25)                                 |
| `useAction()`                          | Runs a change: busy, the refusal, and a note when it went through                         |
| `<DataList>`                           | Rows as a table on a wide screen and as cards under 768 px, with the same actions (UI-16) |
| `useCursorList()`, `<Pager>`           | A list that is read page by page with the cursor of the API, with "previous" and "next"   |
| `listOf()`, `queryOf()` (`admin-core`) | The answer of a list route, and a query string without its empty parts                    |

Choosing people is not shared: a plugin that needs it asks `/api/v1/users/users` itself, since the shared packages know no first-party plugin (UI-34). Without `users.read` the ids are typed.

## Pages

Each menu entry and page needs the permission shown. Each action is drawn only with its permission; the server refuses anyway.

| Plugin        | Address              | Permission               | Does                                                                                                                                                                                                                                                                                                                                       |
| ------------- | -------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| users         | `/users`             | `users.read`             | List with a search, filters (state, role) and sort. Invite or create. A person: profile (change, disable with a reason, enable, delete, password link, new invitation, reset of the second factor), roles, groups, sessions (`users.revoke-sessions`), effective permissions. A person of a provider shows what cannot be changed (IDN-02) |
| roles         | `/roles`             | `roles.read`             | List. A role: name, flags, permissions by module; create, change, duplicate, delete with reassignment. Members, with giving and taking a role for several people and the answer for each                                                                                                                                                   |
| settings      | `/settings`          | `settings.read`          | A tab for each group of declared settings, a control for each type, the scope, reset to the default, secrets written and never shown, export, import with a dry run first. A refusal of a guard of a security policy shows its text                                                                                                        |
| notifications | `/inbox`             | `notifications.read-own` | Inbox with the unread count in the header, mark one or all as read, delete, preferences                                                                                                                                                                                                                                                    |
| notifications | `/send-notification` | `notifications.send`     | Send to people. The list for support is the generic list of the entity, which the metadata gives to `notifications.read`                                                                                                                                                                                                                   |
| media         | `/media`             | `media.read`             | Folders, upload, preview, filters, change of the description, move, download, delete, the limits and the state of each file                                                                                                                                                                                                                |
| audit-log     | `/audit-log`         | `audit-log.read`         | Entries with filters, an entry with its actor and changes, export (`audit-log.export`), holds: list, place and release (`audit-log.hold`)                                                                                                                                                                                                  |

## Backend

One addition: `GET /api/v1/media/limits` (`media.upload`) answers `maxBytes`, `allowedTypes`, `quotaBytes` and `usedBytes`, so that the screen says the limits before a file is refused. No other route, table or permission changes.

## Known gap: media in a `single` project

CFG-11 says that `tenancy.mode: 'single'` has no `tenant_id` columns. The server compiles entities without the mode of the project (`compileEntities` is called without `tenancy` in `server/src/{boot,migrations,seed}.ts` and `cli/src/app.ts`), so an entity with `tenant: true` still wants a tenant, and a request of a `single` project has none. Among the first-party plugins this is `media`: its routes answer `DATA_TENANT_REQUIRED` in a new project, so the library and the file fields do not work there.

The tests of the plugin run with a tenant and pass; the browser tests of the file field and of the library play the media API. The fix is in tenant isolation and changes the schema of existing projects, so it is the maintainer's to design. UI-31 stays open until then.

## Tests

| What                                                                       | Proof                                       |
| -------------------------------------------------------------------------- | ------------------------------------------- |
| The calls and rules of each plugin                                         | Unit tests in `src/admin/lib/`              |
| The shared pieces                                                          | Unit tests in `admin-antd` and `admin-core` |
| The screens, the permissions, three languages, 360 px, light and dark, axe | `e2e/base-screens.spec.ts`                  |

## Not in this work

Realtime updates of the inbox (RT-01 to RT-05, M2.5): the unread count is read again when a page opens and every minute. Retention of the audit log stays a command (AUD-06).
