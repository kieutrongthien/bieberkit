<!--
  BieberKit

  @file        skills/bieberkit-permissions/references/scopes.md
  @description Reference of scoped permissions, the condition language and field masks, with a compiled example.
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

# Scoped permissions and masks

A plain permission (`crm.deal.read`) opens every row of the tenant. A scoped permission opens the rows that a condition selects. Both are strings that a role grants.

## A module with a scoped permission

```ts title="apps/server/src/modules/crm/entities/deal.ts"
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';

export const Deal: EntityDef<'crm.Deal'> = defineEntity({
  name: 'crm.Deal',
  table: 'crm_deals',
  tenant: true,
  fields: {
    id: f.id(),
    title: f.string({ min: 1, max: 200 }).index(),
    assigneeId: f.string({ min: 36, max: 36 }).index(),
    amount: f.money({ currency: 'USD' }),
    margin: f.decimal({ precision: 6, scale: 2 }).optional(),
  },
  permissions: {
    read: 'crm.deal.read',
    create: 'crm.deal.create',
    update: 'crm.deal.update',
    delete: 'crm.deal.delete',
    fields: { margin: { read: 'crm.deal.read-margin', update: 'crm.deal.set-margin' } },
  },
  api: { list: true, get: true, create: true, update: true, delete: true },
});
```

```ts title="apps/server/src/modules/crm/module.ts"
import type { ScopedPermission } from '@bieberkit/auth';
import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { Deal } from './entities/deal.ts';

/** A salesperson who holds `crm.deal.read-own` and `crm.deal.update-own` reaches only the deals assigned to them. */
export const scopedPermissions: Readonly<Record<string, ScopedPermission>> = {
  'crm.deal.read-own': {
    subject: 'crm.Deal',
    action: 'read',
    when: (user) => ({ assigneeId: user.id }),
  },
  'crm.deal.update-own': {
    subject: 'crm.Deal',
    action: 'update',
    when: (user) => ({ assigneeId: user.id }),
  },
};

const definition: ModuleDef = defineModule({
  name: 'crm',
  entities: [Deal],
  scopedPermissions,
});

export default definition;
```

`subject` is the entity name and `action` is `read`, `create`, `update`, `delete` or `transition:<name>`. They must match what the entity declares for that string, else `AUTHZ_PERMISSION_CONFLICT` when the ability is built.

## What a route does with the answer

- **list, aggregate, bulk**: the scope is added to the query. The caller sees fewer rows and the totals count only those.
- **get, update, delete, transition**: a row outside the scope is a 404, as if it did not exist.
- **create, and the new state of an update**: the data written must pass the condition, else 403 `AUTHZ_DENIED`. A salesperson with only `crm.deal.update-own` cannot reassign a deal to someone else.
- **fields**: a response has the readable fields and the standard keys (`id`, `version`, dates). A caller who may update and not read gets `id` and `version` back and nothing else.

## The condition language

`when(user)` returns an object whose keys are properties of the entity and whose values are a plain value (equality) or one operator: `{ $eq }`, `{ $ne }`, `{ $in }`, `{ $nin }`, `{ $gt }`, `{ $gte }`, `{ $lt }`, `{ $lte }`. `user` has `id` and, in a tenant, `tenantId`. Not allowed: `$or`, `$and`, `$not`, a dotted path through a relation, an unknown property, an empty object. The answer is then `AUTHZ_UNSUPPORTED_CONDITION` and no query runs. To let a caller reach two sets of rows, give them two scoped permissions: the sets are combined.

## In a handler

```text
const answer = await ctx.access('crm.Deal', 'read');    // { allowed, scope?, readable? }
const may = await ctx.can('crm.deal.approve');          // a permission that depends on the request
const ok = await ctx.allows('crm.Deal', 'update', row); // a row in memory, for the new state of a write
```

A route that only lists with the right scope needs none of these: the generated routes do it. Use them in a custom route that reads an entity (`bieberkit-api-and-client`).

## Tenants

`tenant: true` entities are filtered by the tenant of the request. A role is per tenant; a user holds roles in a tenant. A request with no tenant uses the roles of the nil tenant (the whole system). Never write `where: { tenantId }` by hand and never switch the filter off except in `db.asSystem('reason', fn)`, which writes an audit entry. Raw SQL does not pass the filter (`bieberkit check tenant-sql`).
