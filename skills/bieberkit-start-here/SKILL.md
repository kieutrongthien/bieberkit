---
name: bieberkit-start-here
description: Orient yourself in a BieberKit project: what the framework gives, where code goes, which command and which skill fits a task. Use when starting any task in a project made with BieberKit, or when you do not know which skill to read.
---

<!--
  BieberKit

  @file        skills/bieberkit-start-here/SKILL.md
  @description Skill that tells an agent what BieberKit is, where things are in a project and which skill to read for a task.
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

# Start here

BieberKit is a TypeScript framework for management apps and APIs. You declare things (`defineEntity`, `defineModule`, `defineRoute`, `defineJob`, `defineWorkflow`, `definePlugin`) and the framework gives the table, the validation, the API, the permission checks, the admin screens and the typed client. Read what is declared before you write code that does it again.

## The loop for any task

1. Find the skill below that fits the task, and read its `SKILL.md`. Open a `references/` file only when the task needs it.
2. Write the test first (`bieberkit-write-tests`), then the smallest change that passes it.
3. After a change of an entity, run `bieberkit migrate:make <name>` (`bieberkit-migrations`). After a change of a route or an entity, run `bieberkit generate`.
4. Before you say it is done: `bieberkit check`, `bieberkit test`, and `pnpm build` when types or the admin changed. A failure of `check` prints a code and the fix; follow it (`bieberkit-debug`).

## Which skill

| The task                                                     | Skill                           |
| ------------------------------------------------------------ | ------------------------------- |
| A table, a model, a CRUD API                                 | `bieberkit-add-entity`          |
| A new area of the app                                        | `bieberkit-add-module`          |
| Who may do what, roles, rows a user may see                  | `bieberkit-permissions`         |
| Business logic, transactions, events, the outbox             | `bieberkit-services-and-events` |
| Background work, a schedule, an event that starts work       | `bieberkit-add-job`             |
| Work of many steps with undo, timers, waits                  | `bieberkit-add-workflow`        |
| The database does not match the entities                     | `bieberkit-migrations`          |
| A custom route, the OpenAPI document, the typed client       | `bieberkit-api-and-client`      |
| Install, write or remove a plugin, add a screen to the admin | `bieberkit-plugins`             |
| Environment variables, settings an administrator sets        | `bieberkit-settings-and-config` |
| Tests                                                        | `bieberkit-write-tests`         |
| An error code, a failing check, a blank screen               | `bieberkit-debug`               |
| Move to a newer release                                      | `bieberkit-upgrade`             |

## Rules that hold everywhere

- Use `pnpm`. Never `npm`, `yarn` or `bun`.
- A file marked `@generated` is never edited: change its source and run `bieberkit generate`.
- Read the environment only through the validated config of `@bieberkit/core`, never `process.env`.
- Only a service opens a transaction. Nothing external (HTTP, mail, queue, cache) runs inside one: write an outbox event.
- Throw an error with a stable code (`BkError`, `HttpError`), never a string.
- A plugin is a dependency, never copied into the project. Registry blocks (`bieberkit add <app>/<name>`) are copied and are yours.
- Do not relax `minimumReleaseAge` or add to `allowBuilds` to make an install pass: report it.

## References

- [The commands](references/commands.md): every `bieberkit` command, with its flags and when to run it.
- [The project](references/project.md): the folders, the process roles, the layers and the names (module, entity, plugin, tenant, outbox).
- [The docs](references/docs.md): which bundled doc answers which question, and how to search `llms.txt`.

The docs of the installed version: `node_modules/@bieberkit/core/docs/llms.txt` lists every file, for example `node_modules/@bieberkit/core/docs/core.md`.
