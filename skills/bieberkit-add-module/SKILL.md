---
name: bieberkit-add-module
description: Add a module to a BieberKit project and wire it into the application. Use when asked to add a feature area, a bounded context or a new folder of business code.
---

<!--
  BieberKit

  @file        skills/bieberkit-add-module/SKILL.md
  @description Skill that adds a module to a generated project.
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

A module groups entities, services, routes, jobs and subscriptions of one area. Modules never import each other's files: they use the `index` that the other module publishes, or an event.

## Steps

1. Run `bieberkit make:module <name>` (lower case, letters and digits). It writes `apps/server/src/modules/<name>/module.ts`.
2. Put each file where its kind goes: `entities/`, `services/`, `routes/`, `actions/`, `jobs/`, `events/`, `workflows/`, `settings/`. Make a folder only when it has a file. A test sits next to what it tests.
3. `module.ts` declares and publishes. It holds no logic. Entities and jobs are listed between the markers that `make:entity` and `make:job` write to.
4. A job: `bieberkit make:job <module>.<name>`. Its handler runs at least once, so it must give the same result twice.
5. Routes, actions, jobs and subscriptions call services. A service never calls them.
6. Run `bieberkit check` (boundaries, layout, transactions, SQL) and `bieberkit routes` to see what the module added.

## Rules

- Nothing external inside a transaction: no HTTP call, queue push, mail or cache write. Write an outbox record and let the worker do it after the commit.
- Throw an error with a stable code, never a string.
- A module of the project is code of the project. A reusable one is a plugin: `bieberkit make:plugin bieberkit-plugin-<name>`.
