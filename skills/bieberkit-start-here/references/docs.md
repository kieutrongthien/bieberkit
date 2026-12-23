<!--
  BieberKit

  @file        skills/bieberkit-start-here/references/docs.md
  @description Reference that maps a question to the bundled doc of the installed version that answers it.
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

# The docs that ship with the packages

Each package carries its docs at the version that is installed, in `node_modules/<package>/docs/`. They are module specs: exact and complete, long, and written for the maintainers. Read a skill first, then the section of the doc that the skill points to. Do not read a doc whole.

`node_modules/@bieberkit/core/docs/llms.txt` lists every doc with its path and a one line description. Search it for the word of your task before you open a file. To read one section, search the doc for a heading (`grep -n '^## ' <file>`) and read from there.

## Which doc answers which question

| Question                                                                                           | Doc                                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What does the container, the lifecycle, the event bus, the env schema or `defineModule` do         | `node_modules/@bieberkit/core/docs/core.md`                                                                                                                                                                                               |
| Where does a file go in a module or a plugin                                                       | `node_modules/@bieberkit/core/docs/file-layout.md`                                                                                                                                                                                        |
| How to write and publish a plugin, with its admin part                                             | `node_modules/@bieberkit/core/docs/writing-a-plugin.md`                                                                                                                                                                                   |
| How to deploy: images, roles, environment                                                          | `node_modules/@bieberkit/core/docs/deploy.md`                                                                                                                                                                                             |
| Fields, entities, queries, migrations, the outbox, state machines, sequences, features, encryption | `node_modules/@bieberkit/data/docs/data.md`                                                                                                                                                                                               |
| Realtime signals to the admin                                                                      | `node_modules/@bieberkit/data/docs/realtime.md`                                                                                                                                                                                           |
| Routes, the API of an entity, OpenAPI, errors as problem+json, idempotency, CSRF                   | `node_modules/@bieberkit/http/docs/http.md`                                                                                                                                                                                               |
| Sign in, sessions, MFA, API keys, roles, scoped permissions                                        | `node_modules/@bieberkit/auth/docs/auth.md`                                                                                                                                                                                               |
| Jobs, schedules, subscriptions, dead letters                                                       | `node_modules/@bieberkit/queue/docs/queue.md`                                                                                                                                                                                             |
| Workflows                                                                                          | `node_modules/@bieberkit/workflows/docs/workflows.md`                                                                                                                                                                                     |
| Tests                                                                                              | `node_modules/@bieberkit/testing/docs/testing.md`                                                                                                                                                                                         |
| Cache, storage, mail, search, logs                                                                 | `node_modules/@bieberkit/cache/docs/cache.md`, `node_modules/@bieberkit/storage/docs/storage.md`, `node_modules/@bieberkit/mail/docs/mail.md`, `node_modules/@bieberkit/search/docs/search.md`, `node_modules/@bieberkit/log/docs/log.md` |
| Import and export of files                                                                         | `node_modules/@bieberkit/transfer/docs/transfer.md`                                                                                                                                                                                       |
| PDF documents                                                                                      | `node_modules/@bieberkit/documents/docs/documents.md`                                                                                                                                                                                     |
| Content blocks                                                                                     | `node_modules/@bieberkit/content/docs/content.md`                                                                                                                                                                                         |
| How the server boots each role                                                                     | `node_modules/@bieberkit/server/docs/server.md`                                                                                                                                                                                           |
| Every CLI command                                                                                  | `node_modules/bieberkit/docs/cli.md`                                                                                                                                                                                                      |
| The registry of blocks                                                                             | `node_modules/bieberkit/docs/registry.md`                                                                                                                                                                                                 |
| The admin and its slots                                                                            | `node_modules/@bieberkit/admin-core/docs/admin.md`                                                                                                                                                                                        |
| Custom fields, privacy, webhooks plugins                                                           | `node_modules/@bieberkit/plugin-custom-fields/docs/custom-fields.md`, `node_modules/@bieberkit/plugin-privacy/docs/privacy.md`, `node_modules/@bieberkit/plugin-webhooks/docs/webhooks.md`                                                |
| The MCP server for agents                                                                          | `node_modules/@bieberkit/mcp/docs/mcp.md`                                                                                                                                                                                                 |

## Requirement IDs

The docs cite requirement IDs such as `MOD-16` (only services open transactions), `API-02` (a route has a permission or is public) and `DATA-08` (a destructive migration is expand, migrate, contract). An error message and a check violation carry a stable code (`DATA_*`, `BK_*`, `AUTH_*`): search the docs for the code to find the rule and its fix.

## The MCP server

`bieberkit mcp` lets an agent ask the running project instead of reading files: `list_modules`, `list_entities`, `describe_entity`, `list_permissions`, `list_routes`, `list_workflows`, `recent_logs`, `validate_entity` and `run_check`. It binds to this machine only and refuses to start in production.
