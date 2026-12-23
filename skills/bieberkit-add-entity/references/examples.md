<!--
  BieberKit

  @file        skills/bieberkit-add-entity/references/examples.md
  @description Four complete entities of a module, each compiled by the tests of the repository.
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

# Examples of entities

The blocks with a `title` are files of one example project, and `tools/shipped-skills-examples.test.ts` compiles them with the options of a generated project. They follow `bieberkit make:entity`.

## A plain entity, with a relation

```ts title="apps/server/src/modules/crm/entities/customer.ts"
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';

export const Customer: EntityDef<'crm.Customer'> = defineEntity({
  name: 'crm.Customer',
  table: 'crm_customers',
  tenant: true,
  fields: {
    id: f.id(),
    code: f.sequence({ pattern: 'CUS-{seq:5}' }),
    name: f.string({ min: 1, max: 200 }).index().searchable(),
    email: f.email().unique().pii(),
    tier: f.oneOf(['basic', 'gold', 'vip']).default('basic').index(),
    active: f.boolean().default(true),
    note: f.text({ max: 2000 }).optional(),
  },
  permissions: {
    read: 'crm.customer.read',
    create: 'crm.customer.create',
    update: 'crm.customer.update',
    delete: 'crm.customer.delete',
    fields: { email: { read: 'crm.customer.read-pii' } },
  },
  api: { list: true, get: true, create: true, update: true, delete: true },
  admin: { title: 'name', list: ['code', 'name', 'tier', 'active'], icon: 'users' },
  label: { en: 'Customer', vi: 'Khách hàng' },
});
```

```ts title="apps/server/src/modules/crm/entities/contact.ts"
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';
import { Customer } from './customer.ts';

export const Contact: EntityDef<'crm.Contact'> = defineEntity({
  name: 'crm.Contact',
  table: 'crm_contacts',
  tenant: true,
  softDelete: true,
  fields: {
    id: f.id(),
    customer: f.belongsTo(() => Customer).index(),
    name: f.string({ min: 1, max: 200 }),
    phone: f.string({ max: 30 }).optional().encrypted().pii(),
    createdAt: f.createdAt(),
  },
  permissions: {
    read: 'crm.contact.read',
    create: 'crm.contact.create',
    update: 'crm.contact.update',
    delete: 'crm.contact.delete',
  },
  api: { list: true, get: true, create: true, update: true, delete: true },
});
```

In the API a contact has `customerId`. A list can be filtered with `filter[customerId][eq]=<uuid>` because the relation is indexed, and `include=customer` loads the customer.

## Money, a document number and a status flow

```ts title="apps/server/src/modules/sales/entities/invoice.ts"
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';

export const Invoice: EntityDef<'sales.Invoice'> = defineEntity({
  name: 'sales.Invoice',
  table: 'sales_invoices',
  tenant: true,
  features: ['comments', 'timeline'],
  fields: {
    id: f.id(),
    number: f.sequence({ pattern: 'INV-{yyyy}-{seq:5}', resetEvery: 'year' }),
    customerName: f.string({ min: 1, max: 200 }).searchable(),
    total: f.money({ currency: 'VND' }),
    issuedOn: f.date().optional(),
    status: f.state({
      initial: 'draft',
      transitions: {
        issue: { from: ['draft'], to: 'issued', permission: 'sales.invoice.issue' },
        pay: { from: ['issued'], to: 'paid', permission: 'sales.invoice.pay' },
        cancel: { from: ['draft', 'issued'], to: 'cancelled' },
      },
    }),
  },
  permissions: {
    read: 'sales.invoice.read',
    create: 'sales.invoice.create',
    update: 'sales.invoice.update',
    delete: 'sales.invoice.delete',
  },
  api: { list: true, get: true, create: true, update: true },
  admin: { title: 'number', list: ['number', 'customerName', 'total', 'status'] },
});
```

The generated routes are `POST /api/v1/sales/invoices/:id/actions/issue`, `.../pay` and `.../cancel`, each with `If-Match`. `cancel` asks for `sales.invoice.update`, because it names no permission. The events are `sales.invoice.issue`, `sales.invoice.pay` and `sales.invoice.cancel`.

## A module that lists them

```ts title="apps/server/src/modules/crm/module.ts"
import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { Contact } from './entities/contact.ts';
import { Customer } from './entities/customer.ts';

const definition: ModuleDef = defineModule({
  name: 'crm',
  entities: [Customer, Contact],
});

export default definition;
```

`make:module` writes `// bieberkit:imports`, `// bieberkit:entities` and `// bieberkit:jobs` marker lines, and `make:entity` and `make:job` insert above them. Keep the markers while you use the recipes.

## Checking an entity before the migration

```text
bieberkit generate     # a bad definition stops here with DATA_ENTITY_INVALID or DATA_FIELD_INVALID
bieberkit routes       # the routes it made, with the permission of each
bieberkit migrate:make add-customers
```
