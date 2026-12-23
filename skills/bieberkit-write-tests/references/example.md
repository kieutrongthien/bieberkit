<!--
  BieberKit

  @file        skills/bieberkit-write-tests/references/example.md
  @description A complete module and its test file, compiled and run by the tests of the repository.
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

# A complete test file

An entity, a module, and a test file that uses the generated suites and writes the tests of its own behavior. The blocks are compiled and **run** by `tools/shipped-skills-examples.test.ts`.

```ts title="apps/server/src/modules/crm/entities/customer.ts"
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';

export const Customer: EntityDef<'crm.Customer'> = defineEntity({
  name: 'crm.Customer',
  table: 'crm_customers',
  tenant: true,
  fields: {
    id: f.id(),
    name: f.string({ min: 1, max: 100 }).index(),
    email: f.email().unique(),
    tier: f.oneOf(['basic', 'gold']).default('basic'),
    note: f.text({ max: 500 }).optional(),
  },
  permissions: {
    read: 'crm.customer.read',
    create: 'crm.customer.create',
    update: 'crm.customer.update',
    delete: 'crm.customer.delete',
  },
  api: { list: true, get: true, create: true, update: true, delete: true },
});
```

```ts title="apps/server/src/modules/crm/module.ts"
import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { Customer } from './entities/customer.ts';

const definition: ModuleDef = defineModule({ name: 'crm', entities: [Customer] });

export default definition;
```

```ts title="apps/server/src/modules/crm/crm.test.ts"
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, describeEntityContracts, describeEntityPermissions } from '@bieberkit/testing';
import type { TestApp } from '@bieberkit/testing';
import { Customer } from './entities/customer.ts';
import crm from './module.ts';

// One line each: validation and pagination for every field, and the permission and tenant matrix.
describeEntityContracts({ modules: [crm] });
describeEntityPermissions({ modules: [crm] });

describe('customers', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await createTestApp({
      modules: [crm],
      roles: { sales: ['crm.customer.read', 'crm.customer.create', 'crm.customer.update'] },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('a salesperson creates a customer and reads it back, with the tier it defaults to', async () => {
    const sales = await app.actingAs(app.newUser(), ['sales']);
    const created = await sales.post('/api/v1/crm/customers', { name: 'Ada', email: 'ada@example.com' });
    expect(created.status).toBe(201);
    const row = Object(Reflect.get(Object(created.body), 'data'));
    expect(row.tier).toBe('basic');
    const read = await sales.get(`/api/v1/crm/customers/${String(row.id)}`);
    expect(read.status).toBe(200);
  });

  it('a salesperson cannot delete: the role does not hold the permission', async () => {
    const sales = await app.actingAs(app.newUser(), ['sales']);
    const customer = await app.factory(Customer).create();
    const refused = await sales.delete(`/api/v1/crm/customers/${String(customer['id'])}`, Number(customer['version']));
    expect(refused.status).toBe(403);
  });

  it('anonymous callers are refused with 401', async () => {
    const answer = await app.anonymous().get('/api/v1/crm/customers');
    expect(answer.status).toBe(401);
  });

  it('an update with a stale version is refused with 412', async () => {
    const admin = await app.actingAs(app.newUser(), ['admin']);
    const customer = await app.factory(Customer).create();
    const version = Number(customer['version']);
    expect(
      (await admin.patch(`/api/v1/crm/customers/${String(customer['id'])}`, { tier: 'gold' }, version)).status,
    ).toBe(200);
    const stale = await admin.patch(`/api/v1/crm/customers/${String(customer['id'])}`, { tier: 'basic' }, version);
    expect(stale.status).toBe(412);
  });

  it('a customer of one tenant is invisible in another: 404, never 403', async () => {
    const customer = await app.factory(Customer).create();
    const other = app.withTenant('11111111-1111-4111-8111-111111111111');
    const stranger = await other.actingAs(other.newUser(), ['admin']);
    const answer = await stranger.get(`/api/v1/crm/customers/${String(customer['id'])}`);
    expect(answer.status).toBe(404);
  });
});
```

## What to copy from it

- `describeEntityContracts` and `describeEntityPermissions` are called at the top level of the file, outside any `describe`: they register their own tests.
- The app is made once and closed once. Each test makes its own rows with the factory, so tests do not depend on order.
- A refusal is asserted by status. To assert the stable code of the problem, read `body.code` (`Reflect.get(Object(answer.body), 'code')`).
- `version` is the number in the row, and it is what `patch` and `delete` take as the last argument (it becomes `If-Match`).
