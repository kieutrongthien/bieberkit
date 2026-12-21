---
title: Getting started
description: Make a project, run it, add an entity, and know where the rest of the docs are.
---

<!--
  BieberKit

  @file        docs-site/src/content/docs/getting-started.md
  @description The first page of the documentation: a new project, the commands, and where to read next.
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

Make a project with Node.js 24.12 or later and pnpm:

```sh
pnpm create bieberkit@latest my-app
cd my-app
pnpm dev
```

`create-bieberkit` asks for the template (`blank` or `cms`), the database and the license, and writes the project with its `AGENTS.md`, its Agent Skills in `.agents/skills/` and its `.env`. `pnpm dev` starts the server and the admin in watch mode.

## The commands that you use every day

| Command                                                 | What it does                                                                           |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `bieberkit make:module <name>`                          | Starts a module in `apps/server/src/modules/`                                          |
| `bieberkit make:entity <module>.<Name>`                 | Starts an entity: one definition for the table, the API, the permissions and the admin |
| `bieberkit migrate:make <name>` and `bieberkit migrate` | Make and run a migration                                                               |
| `bieberkit check`                                       | The rules of the framework: headers, boundaries, SQL, transactions, migrations         |
| `bieberkit add <plugin>` or `<app>/<name>`              | Install a plugin, or copy a block of the registry into the project                     |
| `bieberkit upgrade`                                     | Move every `@bieberkit/*` package to one version and run the codemods                  |
| `bieberkit mcp`                                         | Serve the definitions of the project to an AI agent, on your machine only              |

## Where to read next

- [Writing a plugin](/guides/writing-a-plugin/) takes a plugin from `make:plugin` to a published package.
- The [reference](/reference/core/) has one page for each package: its API, its rules and its errors.
- The [specification](/reference/specification/) says what the framework does, with a number for each requirement.
- The [decisions](/decisions/0001-record-architecture-decisions/) say why, one choice for each page.

## For AI agents

Each installed package carries its docs in `node_modules/@bieberkit/<package>/docs/`, indexed by `node_modules/@bieberkit/core/docs/llms.txt`, at the version that is installed. This site has an `llms.txt` too.
