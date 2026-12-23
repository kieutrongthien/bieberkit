---
name: bieberkit-permissions
description: Declare who may do what in a BieberKit project: permission strings, roles, rows a user may see, fields hidden from some roles, tenant isolation, and the tests that prove them. Use when asked about permissions, roles, access control, "only my own records" or a 403.
---

<!--
  BieberKit

  @file        skills/bieberkit-permissions/SKILL.md
  @description Skill that declares permissions, roles and row level scopes in a project.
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

# Permissions and roles

Access is default deny. A caller needs a permission string that a role grants. The tenant filter is added by the data layer and no permission can remove it.

## Steps

1. **Name the permission** as `<module>.<entity>.<action>` in lower case: `crm.deal.read`. An entity names them in `permissions` (`bieberkit-add-entity`). A custom route names one in `permission: '...'`, or is `public: true`: one of the two is required (`BK_ROUTE_NO_PERMISSION`).
2. **Hide a field** from some roles with `permissions.fields: { salary: { read: 'hr.person.read-pay' } }`. Without the permission the field is left out of answers and a write of it is `AUTHZ_FIELD_FORBIDDEN`.
3. **Limit the rows** a permission reaches with a scoped permission in the module: `scopedPermissions: { 'crm.deal.read-own': { subject: 'crm.Deal', action: 'read', when: (user) => ({ assigneeId: user.id }) } }` ([the language of conditions](references/scopes.md)). A caller who holds `crm.deal.read-own` and not `crm.deal.read` sees only those rows; a row outside the scope is a 404, not a 403.
4. **Give roles their permissions.** Roles are data in the database, per tenant. The plugin `roles` has the screens and the routes; the role `admin` holds every permission of the project and grows with it, and `staff` holds every `*.read`. To make roles in code (a seed, a test) use `createRole`, `assignRole` of `@bieberkit/auth` ([roles in code](references/roles.md)).
5. **Check** with `bieberkit routes` (the permission of every route), `bieberkit check` (`routes`, `scoped-permissions`), and the generated matrix: `describeEntityPermissions({ modules: [crm] })` (`bieberkit-write-tests`).
6. In a service, ask the question the route cannot: `ctx.can('crm.deal.approve')` in a route handler, or `ctx.access('crm.Deal', 'read')` for the scope.

## Rules

- The project knows its permissions from its definitions (entities, routes, plugins), and the role `admin` gets all of them. A string that nothing declares grants nothing.
- A route permission passes when the caller holds it, or holds a scoped permission of the same subject and action.
- A condition may use `eq`, `ne`, `in`, `nin`, `gt`, `gte`, `lt`, `lte` on properties of the entity. No `$or`, no dotted path: anything else fails closed (`AUTHZ_UNSUPPORTED_CONDITION`).
- A system role (`admin`) cannot be renamed or deleted (`AUTH_ROLE_SYSTEM`).
- Authentication, authorization and tenant isolation are areas the maintainer designs: do not change `@bieberkit/auth` behavior, report it.

## Common errors

| Code                                       | Meaning and fix                                                                  |
| ------------------------------------------ | -------------------------------------------------------------------------------- |
| `AUTHZ_DENIED` (403)                       | The caller lacks the permission. Give the role the permission, or fix the string |
| `AUTHZ_FIELD_FORBIDDEN` (403)              | Remove the field from the body, or grant its `update` permission                 |
| `AUTHZ_UNSUPPORTED_CONDITION`              | Rewrite the condition with the operators above                                   |
| `AUTHZ_PERMISSION_CONFLICT`                | A scoped permission names another subject or action than the entity does         |
| `AUTH_ROLE_EXISTS` / `AUTH_ROLE_NOT_FOUND` | A role name is taken in the tenant, or the role is not in this tenant            |

## References

- [Scopes](references/scopes.md): scoped permissions, the condition language, masks, and what a route does with them.
- [Roles in code](references/roles.md): `createRole`, `assignRole`, seeding roles, tests that act as a role.

Docs: `node_modules/@bieberkit/auth/docs/auth.md` (sections "Rules" and "The service of roles").
