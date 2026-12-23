---
name: bieberkit-add-module
description: Add a module to a BieberKit project and wire it into the application: where each file goes, what defineModule can declare, how modules talk to each other. Use when asked to add a feature area, a bounded context, a new folder of business code, or when check reports BK_LAYOUT_MISPLACED or BK_BOUNDARY_MODULE.
---

<!--
  BieberKit

  @file        skills/bieberkit-add-module/SKILL.md
  @description Skill that adds a module to a generated project and says what a module can declare.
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

# Add a module

A module is one folder of one area of the business: its entities, services, routes, jobs, events, workflows and settings. The application finds it by convention (`apps/server/src/modules/<name>/module.ts`), so it is listed nowhere.

## Steps

1. Pick the name: lower case letters, digits and dashes (`crm`, `order-desk`). It prefixes the module's events, permissions and tables. Check that no first-party plugin already does the job ([the plugins](../bieberkit-plugins/SKILL.md)).
2. `bieberkit make:module <name>` writes `apps/server/src/modules/<name>/module.ts`, with three marker comments (`// bieberkit:imports`, `// bieberkit:entities`, `// bieberkit:jobs`) that `make:entity` and `make:job` insert above. Keep the markers.
3. Add what the module needs, each with its recipe: an entity (`bieberkit-add-entity`), a service (`bieberkit-services-and-events`), a route (`bieberkit-api-and-client`), a job or a schedule (`bieberkit-add-job`), a workflow (`bieberkit-add-workflow`), a setting (`bieberkit-settings-and-config`), a scoped permission (`bieberkit-permissions`). Each is a key of `defineModule` ([the keys](references/contributions.md)).
4. Put each file in the folder of its kind. Make a folder only when it has a file. A test lies next to what it tests; a test of the whole module lies at the root.

   | Folder       | Holds                                                |
   | ------------ | ---------------------------------------------------- |
   | `module.ts`  | What it declares and publishes. No logic             |
   | `entities/`  | One file per `defineEntity`                          |
   | `services/`  | Business logic and transactions                      |
   | `routes/`    | Custom routes; `routes/index.ts` lists them in order |
   | `actions/`   | Actions and transition handlers                      |
   | `jobs/`      | `defineJob` files                                    |
   | `events/`    | Event names, payload schemas, subscriptions          |
   | `workflows/` | `defineWorkflow` files                               |
   | `settings/`  | `defineSetting` files                                |

5. Say what other modules may use in an `index.ts` at the root of the module: types and service interfaces, never entities' tables ([talking to other modules](references/contributions.md)).
6. Run `bieberkit check` (boundaries, layout, transactions, SQL, migrations) and `bieberkit routes` to see what the module added. After a new entity: `bieberkit migrate:make <name>` (`bieberkit-migrations`).

## Rules

- Routes, actions, jobs and subscribers call services. A service never calls them.
- Modules never import each other's files: use the `index` the other module publishes, or an event. `BK_BOUNDARY_MODULE` fails the check otherwise.
- Nothing external inside a transaction (HTTP, mail, queue, cache): write an outbox event and let a job do it after the commit.
- Throw an error with a stable code, never a string.
- A module of the project is project code. A reusable one is a plugin: `bieberkit make:plugin bieberkit-plugin-<name>` (`bieberkit-plugins`).
- Do not add `@mikro-orm/*`, `kysely`, `bullmq` or another driver import to project code: use the contract (`@bieberkit/data`, `@bieberkit/queue`, ...).

## Common errors

| Code                            | Fix                                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------------------- |
| `BK_BOUNDARY_MODULE`            | A file of one module imports a file of another. Import its `index`, or react to its event |
| `BK_LAYOUT_MISPLACED` (warning) | A file is outside the folder of its kind. Move it                                         |
| `MOD_NAME_INVALID`              | The module name is not lower case letters, digits and dashes                              |
| `BK_TX_EXTERNAL_CALL`           | An external call inside a transaction: use the outbox                                     |

## References

- [What a module declares](references/contributions.md): every key of `defineModule`, which package adds it, a compiled module with its public `index`, and how modules talk.

Docs: `node_modules/@bieberkit/core/docs/core.md` (`defineModule`, the container), `node_modules/@bieberkit/core/docs/file-layout.md` (the whole layout rule).
