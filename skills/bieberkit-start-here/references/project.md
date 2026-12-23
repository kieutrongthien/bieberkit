<!--
  BieberKit

  @file        skills/bieberkit-start-here/references/project.md
  @description Reference of the folders of a BieberKit project, its process roles and its layers.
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

# The project

What a project made by `create-bieberkit` holds, and the words that the docs use. The authoritative text is `node_modules/@bieberkit/core/docs/core.md` and `node_modules/@bieberkit/core/docs/file-layout.md`.

## The folders

```text
my-project/
├── apps/
│   ├── server/src/modules/<name>/   the modules of the project (one folder per area)
│   ├── server/src/main.ts           the entry: it selects the process role
│   ├── server/src/seed.ts           the starter data of the project, when the template has one
│   ├── admin/                       the admin (React, Vite); screens of the project go in apps/admin/src
│   └── site/                        the public site, when you chose one
├── plugins/<name>/                  plugins that you wrote (bieberkit make:plugin)
├── packages/client/                 the typed API client: generated, never edited
├── migrations/                      Migration<timestamp>_<name>.ts and .snapshot-<dialect>.json
├── .bieberkit/                      generated: types, JSON schemas, openapi.json, vitest config (not committed)
├── bieberkit.config.ts              project metadata and the list of plugins
├── .env  .env.example               the environment (never commit .env)
└── AGENTS.md  CLAUDE.md  .agents/skills/  .claude/skills/
```

## A module

```text
apps/server/src/modules/crm/
├── module.ts      declares and publishes, and holds no logic
├── entities/      one file for each defineEntity
├── services/      business logic and transactions
├── routes/        custom routes (routes/index.ts lists them)
├── actions/       actions and transition handlers of an entity
├── jobs/          defineJob files
├── events/        event names, payload schemas and subscriptions
├── workflows/     defineWorkflow files
└── settings/      defineSetting files
```

Make a folder only when it has a file. A test lies next to what it tests (`*.test.ts`). `bieberkit check layout` warns with `BK_LAYOUT_MISPLACED` for a file out of place. A module is visible to others only through the `index` it publishes: a file of `modules/a` importing a file of `modules/b` is `BK_BOUNDARY_MODULE`.

## Process roles

One codebase, one role at a time: `web` (HTTP), `worker` (jobs and the outbox dispatcher), `scheduler` (cron schedules), `migrate` (migrations). `bieberkit dev` runs web, worker and scheduler in one process. In production each role is its own process (`bieberkit start <role>`).

## Layers

Imports point down: tools (`bieberkit`, `@bieberkit/mcp`) → product (`admin-core`, `admin-antd`, `site-kit`, `content`, `testing`, `server`) → contracts (`http`, `data`, `auth`, `queue`, `cache`, `storage`, `mail`, `search`, `log`) → foundation (`core`). A project imports `@bieberkit/*` only. Driver libraries (BullMQ, BentoCache, FlyDrive) are never imported by project code: use the contract (`@bieberkit/queue`, `@bieberkit/cache`).

## Words

| Word       | Meaning                                                                                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Entity     | One `defineEntity`: table, validation, API, permissions and admin in one declaration. Named `<module>.<Name>`, such as `crm.Customer`                   |
| Module     | A folder of one area, declared with `defineModule({ name, entities, routes, jobs, ... })`. Its name prefixes its events and permissions                 |
| Plugin     | A module packaged for reuse (`definePlugin`), installed as a dependency. First party: users, roles, settings, audit-log, notifications, media, and more |
| Tenant     | A customer of a multi-tenant app. `tenant: true` on an entity adds `tenant_id` and a filter on every query                                              |
| Service    | Business logic in `services/`, registered in the container. The only place that opens a transaction                                                     |
| Outbox     | A table written in the same transaction as the data. A dispatcher then publishes each event, so nothing external runs inside a transaction              |
| Permission | A string such as `crm.customer.read`. A role holds permissions; a route or an action asks for one                                                       |
| Snapshot   | `migrations/.snapshot-<dialect>.json`: the entities as they were at the last `migrate:make`                                                             |
