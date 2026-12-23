<!--
  BieberKit

  @file        skills/bieberkit-permissions/references/roles.md
  @description Reference of roles in code: creating and assigning roles in a seed, and acting as a role in a test.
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

# Roles in code

Roles are rows in the database, per tenant: `bk_auth_roles`, `bk_auth_role_permissions`, `bk_auth_user_roles`. People manage them in the admin through the `roles` and `users` plugins. Code makes them in a seed or a test.

## The service

```text
createRole(db, { tenantId?, name, permissions?, requireMfa?, system? }): Promise<string>   // the id
setRolePermissions(db, roleId, permissions): Promise<boolean>
updateRole(db, roleId, { name?, requireMfa? }): Promise<boolean>
deleteRole(db, roleId): Promise<void>
assignRole(db, { tenantId?, userId, roleId }): Promise<boolean>     // false when the user had it
revokeRole(db, { tenantId?, userId, roleId }): Promise<boolean>
```

All are in `@bieberkit/auth`. Each call is one transaction: the change, an audit entry (`auth.role.created`, `.assigned`, ...) and an outbox event are written together. A call that changes nothing leaves no entry. A tenant is given by `tenantId`; without it the nil tenant is used.

## A seed that makes a role

`apps/server/src/seed.ts` default-exports a function of the services. It must give the same result when it runs twice (`bieberkit db:seed` runs the seeders of the plugins in boot order, then this one).

```ts title="apps/server/src/seed.ts"
import { createRole } from '@bieberkit/auth';
import type { ServiceRegistry } from '@bieberkit/core';

export default async function seed(services: ServiceRegistry): Promise<void> {
  try {
    await createRole(services.database, {
      name: 'sales',
      permissions: ['crm.deal.read-own', 'crm.deal.update-own', 'crm.deal.create', 'crm.customer.read'],
    });
  } catch (error) {
    // A second run: the role exists. AUTH_ROLE_EXISTS is the stable code.
    if (!(error instanceof Error) || Reflect.get(error, 'code') !== 'AUTH_ROLE_EXISTS') throw error;
  }
}
```

## Acting as a role in a test

```text
const app = await createTestApp({ modules: [crm], roles: { sales: ['crm.deal.read-own', 'crm.deal.create'] } });
const ann = await app.actingAs(app.newUser(), ['sales']);        // holds the role sales
const bob = await app.actingWith(app.newUser(), ['crm.deal.read']); // holds exactly these permissions
const anon = app.anonymous();                                    // 401 where a permission is needed
const other = app.withTenant('11111111-1111-4111-8111-111111111111'); // the same app in another tenant
```

`admin` exists in every test app and holds every permission that the entities declare. A role that was not declared in `roles` is `TEST_ROLE_UNKNOWN`. See `bieberkit-write-tests`.

## Errors

| Code                  | Status | Fix                                                                  |
| --------------------- | ------ | -------------------------------------------------------------------- |
| `AUTH_ROLE_EXISTS`    | 409    | The tenant has a role of that name                                   |
| `AUTH_ROLE_NOT_FOUND` | 404    | The id is unknown or belongs to another tenant                       |
| `AUTH_ROLE_SYSTEM`    | 409    | A system role cannot be renamed, deleted or given other permissions  |
| `AUTH_ROLE_INVALID`   | 400    | A blank name or permission, a bad UUID, or more than 500 permissions |
