---
name: bieberkit-add-entity
description: Add an entity to a BieberKit project: its definition, its permissions, its API and its tests. Use when asked to add a model, a table, a resource or a CRUD API.
---

<!--
  BieberKit

  @file        skills/bieberkit-add-entity/SKILL.md
  @description Skill that adds an entity to a module of a generated project.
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

# Add an entity

An entity is one definition (`defineEntity`) that gives the table, the validation, the API, the permissions and the admin screens. Nothing is written twice.

## Steps

1. Pick the module. A module is a folder `apps/server/src/modules/<name>/`. `bieberkit make:module <name>` makes one.
2. Run `bieberkit make:entity <module>.<Name>` (add `--tenant` when each tenant has its own rows). It writes `entities/<name>.ts` and lists the entity in `module.ts`.
3. Edit the fields with `f`: `f.id()`, `f.string({ min, max })`, `f.email()`, `f.int()`, `f.boolean()`, `f.oneOf([...])`, `f.belongsTo(() => Other)`, `f.createdAt()`, `f.updatedAt()`. Chain `.optional()`, `.default(value)`, `.unique()`, `.index()` or `.searchable()`. Use `f.oneOf`, never a TypeScript `enum`.
4. Name the permissions: `permissions: { read: '<module>.<name>.read', create: ..., update: ..., delete: ... }`. A field that only some roles see goes in `permissions.fields`. `bieberkit routes` lists the permission of each route that `api` made.
5. Turn on the routes that you need in `api: { list, get, create, update, delete }`. Custom routes go in `routes/` and call a service.
6. Keep the type on the exported constant (`EntityDef<'module.Name'>`): the project builds with `isolatedDeclarations`.
7. Make the migration: `bieberkit migrate:make <name>`. Read it, then `bieberkit migrate`. A migration that drops or renames a column is refused unless you say `--allow-destructive`.
8. Run `bieberkit generate` for the types and the client, then `bieberkit check`.
9. Add the tests (skill `bieberkit-write-tests`).

## Rules

- Business logic is in `services/`, and only a service opens a transaction.
- Do not import `@mikro-orm/*` or `kysely` in an entity file.
- A file marked `@generated` is never edited by hand.
