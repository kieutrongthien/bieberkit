<!--
  BieberKit

  @file        docs/adr/0041-single-is-one-tenant.md
  @description Decision record: a `single` project is a multi-tenant project with exactly one default tenant, so that turning on more tenants later changes no schema.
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

# 0041. A `single` project is a project with one default tenant

- Status: Accepted
- Date: 2026-11-28
- Deciders: Bieber Kieu
- Requirements: CFG-11, DATA-09, DATA-18, DATA-19, S-04, C-02

## Context

CFG-11 said that `single` has no `tenant_id` columns. The server never passed the mode to `compileEntities`, so every project was compiled with the columns and the tenant filter. In a `single` project no request has a tenant, so an entity with `tenant: true` answered `DATA_TENANT_REQUIRED`. Among the first-party plugins that is `media`: its library and every file field did not work in a new project. The maintainer wants a project to be able to serve more tenants later without much work.

## Options

| Option                                                 | For                                                                                   | Against                                                                                                                                                                        |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A. Pass the mode, so `single` has no columns           | The text of CFG-11 stays                                                              | A project that has the columns needs a migration to drop them, and another one to add them back when it takes more tenants. Storage paths, which hold the tenant, have to move |
| B. Keep the columns; `single` uses one default tenant  | No migration for any project. More tenants later change no schema, no row and no file | CFG-11 changes. `single` keeps a column that it does not need                                                                                                                  |
| C. As B, with the nil tenant                           | No new constant                                                                       | The nil tenant already means "every tenant" for settings and "no tenant" for roles; the data of the first tenant would be mixed with that                                      |
| D. As B, and the default tenant is that of the request | One idea of tenant                                                                    | Roles are loaded of the tenant of the request only, and today's roles are of the nil tenant: every person would lose every permission                                          |

## Decision

B. Every mode compiles tenant entities with `tenant_id`. In `single`, `DEFAULT_TENANT` (`01900000-0000-7000-8000-000000000001`) is the tenant wherever none is set, for the web, worker, scheduler and seed processes.

It is applied in one place, `currentTenantId()`, which only the data layer (the tenant filter, flush, `bulkInsert`), `storage.tenant` and `cache.tenant` read. It is not written into the request context: roles, settings, the audit log and the outbox read that, and see no tenant, as before.

## Evidence

- `packages/server/src/tenancy.test.ts`: a tenant entity works in `single` with no header, the seed writes into the default tenant, the rows are read as that tenant after the project turns to `shared-schema`, and `shared-schema` still refuses a request without a tenant.
- `e2e/base-screens.spec.ts` (UI-31): the media library of a project made with `create` works against the real server.

## Consequences

- Easier: more tenants later is a change of the mode and a copy of roles. The default tenant is the first tenant.
- Harder: nothing for a `single` project.
- Still needed before a project can serve more than one tenant: a store and screens of tenants; the admin sending `X-Tenant`; invitations of a tenant; a step that copies the roles and assignments of the nil tenant to the first tenant, since a request of a tenant loads the roles of that tenant only; and the tenant check of `PATCH /api/v1/roles/roles/:id`, which it lacks.
- A request of a `single` project that names another tenant with `X-Tenant`, with a role there, still works in that tenant, as before.
- The `tenancy` option of `compileEntities` is used by no part of the server. Removing it is a later change of the public API of `@bieberkit/data`.

## Spec changes

- CFG-11: `single` keeps the columns and has one default tenant.

## Follow-ups

The list under "Still needed" belongs with the `saas` template (Phase 2).
