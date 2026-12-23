---
name: bieberkit-plugins
description: Install, remove or write a BieberKit plugin, and add a screen to the admin. Use when asked to add a feature that exists as a plugin (users, roles, media, notifications, webhooks, custom fields, privacy, pages, seo), to make a reusable package, or to add a page, a tab, a menu entry or a field control to the admin.
---

<!--
  BieberKit

  @file        skills/bieberkit-plugins/SKILL.md
  @description Skill that installs, writes and removes plugins and adds screens to the admin of a generated project.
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

# Plugins and the admin

A plugin is a package with two sides: a backend (entities, routes, jobs, permissions, settings, env keys, a seed) and an optional admin part (screens). It is a dependency of the project and is never copied into it. A **registry block** (`bieberkit add <app>/<name>`) is the opposite: source copied into the project, which then owns it.

## Use a plugin that exists

1. Look first ([the first-party plugins](references/first-party.md)): `bieberkit plugins` lists what is installed, in boot order, with what each requires.
2. `bieberkit add @bieberkit/plugin-webhooks`. It installs in `apps/server` and `apps/admin`, lists the plugin in `bieberkit.config.ts` and adds its environment keys.
3. Fill the keys it added in `.env` (`bieberkit env:check` says which), then `bieberkit migrate:make add-webhooks` and apply it (`bieberkit-migrations`). Its `bk_*` tables come from its own steps; its entity tables come from your migration.
4. Give roles the plugin's permissions in the admin (`bieberkit-permissions`). `bieberkit db:seed` runs its seed (idempotent).
5. Remove it with `bieberkit remove <plugin>`: it lists the data it owns, and writes the migration that drops its tables. That migration is destructive (`bieberkit-migrations`).
6. A plugin that you did not write is not edited in `node_modules`. A bug goes to its maintainer with the steps that show it.

## Write a plugin

1. `bieberkit make:plugin bieberkit-plugin-<name>` (or `@scope/bieberkit-plugin-<name>`). It writes `plugins/<name>/` with an entity, a test and, when the project has an admin, one admin page, and wires the workspace, `apps/server`, `apps/admin` and the config, then runs `pnpm install`.
2. Edit `src/index.ts`: `definePlugin({ name, version, core, dialects, permissions, entities, routes, jobs, subscriptions, schedules, settings, env, services, seed, requires })` ([the backend](references/write-plugin.md)). Everything is also a module contribution: `bieberkit-add-module`, `bieberkit-add-entity`, `bieberkit-add-job` apply as they are.
3. Prefix everything with the short name of the plugin: permissions `notes.read`, settings `notes.title`, env keys `NOTES_*`, events `notes.item.created`, tables `notes_*`.
4. Add screens to the admin with `src/admin/index.ts` and `defineAdminPlugin` ([the admin part](references/admin-part.md)).
5. `pnpm build` in the plugin builds the backend, the screens and the static manifest in `package.json`; `bieberkit build --check` verifies it.
6. Reach another plugin only through what its package exports, never its files or its tables (`BK_BOUNDARY_PLUGIN`).

## Rules

- A plugin never edits a table of another plugin. It adds fields to an entity of another plugin only through `extends`, which stores them in a table of its own.
- A plugin states what it needs: `requires: { users: '^1' }`, `conflicts`, `dialects`, and the range of `core`. The graph is resolved before anything is written (`PLG_*`).
- The admin part imports no screen at the top: each screen is loaded with `import()`. Permissions hide, the server decides.
- Every text key starts with the short name and a dot; English is the reference, and every language that the admin has needs the same keys.

## Common errors

| Code                                                | Fix                                                                                                                       |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `BK_PLUGIN_NOT_INSTALLED`, `BK_PLUGIN_NOT_EXPORTED` | The config names a plugin that is not installed, or whose entry is not a `definePlugin`                                   |
| `PLG_*` at boot or add                              | The graph does not resolve: a missing `requires`, a conflict, a dialect or a core range. All problems are listed together |
| `BK_PLUGIN_OPTIONS`                                 | The options given in the config do not fit the plugin's `options` parser                                                  |
| `BK_BOUNDARY_PLUGIN`                                | An import reached into a plugin's files: use its exports                                                                  |
| `BK_ADMIN_PART_INVALID`                             | A mistake in an admin part: a key that is no slot, a taken path, a missing text                                           |
| `BK_ADMIN_TWO_COPIES`                               | Two copies of React or antd: match the versions of the plugin and `apps/admin`                                            |
| `PLG_MANIFEST_STALE`                                | Run `pnpm build` in the plugin to rewrite its manifest                                                                    |

## References

- [First-party plugins](references/first-party.md): what each one gives, its permissions and what it needs.
- [Write the backend of a plugin](references/write-plugin.md): the definition, the folders, a compiled example, services between plugins and tests.
- [The admin part](references/admin-part.md): the slots, the hooks a screen uses, texts, and a compiled `admin/index.ts`.

Docs: `node_modules/@bieberkit/core/docs/writing-a-plugin.md` (the whole guide), `node_modules/@bieberkit/core/docs/core.md` (`definePlugin`), `node_modules/@bieberkit/core/docs/plugin-hardening.md`, `node_modules/@bieberkit/admin-core/docs/admin.md`.
