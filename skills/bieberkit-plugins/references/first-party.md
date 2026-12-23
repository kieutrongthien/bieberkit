<!--
  BieberKit

  @file        skills/bieberkit-plugins/references/first-party.md
  @description Catalog of the first-party plugins: what each gives and when to use it.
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

# First-party plugins

Installed with `bieberkit add <name>`, or chosen when the project is made (`--plugins`). All support PostgreSQL, MySQL and SQLite. Ask `bieberkit plugins` for what is installed and `node_modules/<name>/docs/*.md` for the exact contract (the README of a plugin without a module spec).

| Plugin                                                                                      | Gives                                                                                                                                                                                                                                                            | Use it for                                                                     |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `@bieberkit/plugin-users`                                                                   | Users, invitations by password, the sign in and "My account" screens, the administrator of the seed (`USERS_ADMIN_EMAIL`, `USERS_ADMIN_PASSWORD`, `USERS_INVITE_TTL_DAYS`). Permissions `users.read`, `users.manage`, `users.revoke-sessions`, `users.reset-mfa` | Every app that has people sign in. Requires `roles`                            |
| `@bieberkit/plugin-roles`                                                                   | Roles and permissions: list, catalogue, create, change, assign, duplicate. The base roles `admin` (every permission, grows with the project) and `staff` (every `*.read`). Permissions `roles.read`, `roles.manage`                                              | Access control screens                                                         |
| `@bieberkit/plugin-settings`                                                                | The values of the settings that modules declare, read and changed through the API and the admin                                                                                                                                                                  | `bieberkit-settings-and-config`                                                |
| `@bieberkit/plugin-audit-log`                                                               | Read access to the audit log with filters of an investigation                                                                                                                                                                                                    | Who did what, when                                                             |
| `@bieberkit/plugin-notifications`                                                           | Notifications for users: in-app and mail, preferences, send to a user, a list or a role (`services.notifier.send(...)`), prune job. Permissions `notifications.read`, `.manage`, `.send`; each user reads their own                                              | Messages to people from a service. A recipient must be an existing active user |
| `@bieberkit/plugin-media`                                                                   | Media records for files in the storage: upload by signed URL, confirm, folders, variants, quota. Needed by `f.file()` and `f.image()`                                                                                                                            | Files and images                                                               |
| `@bieberkit/plugin-custom-fields`                                                           | Fields that an administrator adds to an entity without code (text, number, date, boolean, select), kept in one JSON column and checked on every write                                                                                                            | Per customer extra fields. An entity opts in; see its doc                      |
| `@bieberkit/plugin-privacy`                                                                 | Consent records, the data inventory, retention, anonymizing, data subject requests (`retention`, `subjectField`, `.pii()`)                                                                                                                                       | GDPR style duties                                                              |
| `@bieberkit/plugin-webhooks`                                                                | Outbound: delivers selected events to URLs that admins register, signed, retried with backoff, logged per attempt. It does not receive webhooks                                                                                                                  | Telling other systems what happened                                            |
| `@bieberkit/plugin-workflows`                                                               | The admin view of workflow runs with history, retry and cancel                                                                                                                                                                                                   | `bieberkit-add-workflow`                                                       |
| `@bieberkit/plugin-pages`, `-menus`, `-categories`, `-tags`, `-seo`, `-redirects`, `-theme` | The CMS: localized block content with publication, navigation, editorial categories, tags, search metadata, redirects, the default site layout                                                                                                                   | A content site (`--template cms`)                                              |

## Bundled docs

| Plugin        | Doc                                                                                       |
| ------------- | ----------------------------------------------------------------------------------------- |
| custom-fields | `node_modules/@bieberkit/plugin-custom-fields/docs/custom-fields.md`                      |
| privacy       | `node_modules/@bieberkit/plugin-privacy/docs/privacy.md`                                  |
| webhooks      | `node_modules/@bieberkit/plugin-webhooks/docs/webhooks.md`                                |
| the others    | `node_modules/@bieberkit/plugin-<name>/docs/plugin-<name>.md` (the README of the package) |

## Choosing

- Do not rebuild users, roles, settings, notifications, media or the audit log: add the plugin and extend it through its exports and through `extends`.
- A plugin's service is in `ctx.services` like any other (`ctx.services.notifier`). Call it from your service, in your transaction when it says so (`notifier.send` works in the transaction of the caller).
- When nothing fits, write your own module (`bieberkit-add-module`) first. Make it a plugin only when a second project will use it.
