---
name: bieberkit-add-entity
description: Add or change an entity in a BieberKit project: its fields, permissions, API, migration and tests. Use when asked to add a model, a table, a resource, a field, a status flow or a CRUD API.
---

<!--
  BieberKit

  @file        skills/bieberkit-add-entity/SKILL.md
  @description Skill that adds an entity to a module of a generated project: fields, permissions, API, migration and tests.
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

One `defineEntity` gives the table, the validation, the REST API, the permission checks, the admin list and form, the OpenAPI document and the typed client. Nothing is written twice.

## Steps

1. Pick the module (`apps/server/src/modules/<name>/`). Make it with `bieberkit make:module <name>` if it does not exist (`bieberkit-add-module`).
2. `bieberkit make:entity <module>.<Name>`, with `--tenant` when each tenant owns its rows. It writes `entities/<name>.ts` and lists the entity in `module.ts`.
3. Edit the fields with `f` ([the fields](references/fields.md)). The id, `version`, `createdAt`, `updatedAt`, `createdBy` and `updatedBy` exist already. Use `f.oneOf([...])`, never a TypeScript `enum`. Money is `f.money`, never a float.
4. Name the permissions: `permissions: { read, create, update, delete }`, each `'<module>.<entity>.<action>'`. A field that only some roles see goes in `permissions.fields` ([the options](references/entity-options.md), `bieberkit-permissions`).
5. Turn on the routes you need in `api: { list, get, create, update, delete }`. Anything else is a custom route (`bieberkit-api-and-client`). A status that follows rules is `f.state`, which makes a route per transition.
6. Keep the type on the exported constant, `EntityDef<'module.Name'>`: the project builds with `isolatedDeclarations`.
7. Make the migration: `bieberkit migrate:make <name>`, read the file, then `bieberkit dev` or `bieberkit migrate` applies it (`bieberkit-migrations`).
8. `bieberkit generate` for the types and the client, then `bieberkit routes` to see the permission of each route.
9. Write the tests first or at least now (`bieberkit-write-tests`): `describeEntityContracts` and `describeEntityPermissions` give the validation, pagination and permission tests with no code.
10. `bieberkit check` before you finish.

## Rules

- Business logic is in `services/`, and only a service opens a transaction (`bieberkit-services-and-events`).
- No `@mikro-orm/*` or `kysely` import in an entity file (`BK_ORM_IN_ENTITY`). The `orm: {...}` override is an escape hatch that `check` warns about.
- Never use these names for a field: `tenantId`, `version`, `createdBy`, `updatedBy`, `deletedAt`, `deletedToken`.
- A state is changed only by a transition; writing it directly is `DATA_STATE_DIRECT_WRITE`.
- A relation `owner: f.belongsTo(() => User)` appears in the API as `ownerId`.
- A file marked `@generated` is never edited.

## Common errors

| Code                       | Fix                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| `DATA_FIELD_INVALID`       | A builder or a modifier was refused: the message names it. See [the fields](references/fields.md) |
| `DATA_STATE_DIRECT_WRITE`  | Change a state with a transition, not an update                                                   |
| `BK_ROUTE_NO_PERMISSION`   | A route has no permission and is not `public`: add `permissions`                                  |
| `BK_DEV_MIGRATION_PENDING` | `bieberkit migrate:make <name>`                                                                   |

## References

- [The fields](references/fields.md): every `f.*` builder, every modifier, the API shape of each and the combinations that are refused.
- [The options of an entity](references/entity-options.md): tenant, soft delete, permissions, API, admin, features, state machines, sequences, retention, encryption.
- [Examples](references/examples.md): four complete entities that compile.

Docs: `node_modules/@bieberkit/data/docs/data.md` (the field DSL, the schema compilers, state machines, features), `node_modules/@bieberkit/http/docs/http.md` (the routes an entity gets).
