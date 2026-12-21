/**
 * BieberKit
 *
 * @file        packages/testing/src/pii-audit.dialects.test.ts
 * @description Tests of the audit of reads of personal data on the three dialects: one row for each request and entity, with the fields and the ids and never a value (PDP-05).
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @copyright   Copyright (c) 2026 Bieber Kieu
 * @license     Apache-2.0
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { expect, it } from 'vitest';
import { defineModule } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';
import { AuditLog, runAsTenant } from '@bieberkit/data/orm';
import { createTestApp, describeDialects } from './index.ts';
import type { Client, TestApp } from './index.ts';

const Customer = defineEntity({
  name: 'shop.Customer',
  table: 'shop_customers',
  tenant: true,
  fields: {
    id: f.id(),
    name: f.string({ max: 50 }),
    email: f.email().pii(),
    phone: f.string({ max: 20 }).optional().pii(),
    note: f.text({ max: 100 }).optional(),
  },
  permissions: {
    fields: {
      email: { read: 'shop.customer.read-email' },
      phone: { read: 'shop.customer.read-phone' },
    },
  },
  api: { list: true, get: true, create: true },
});
const Product = defineEntity({
  name: 'shop.Product',
  table: 'shop_products',
  tenant: true,
  fields: { id: f.id(), title: f.string({ max: 50 }) },
  api: { list: true, get: true, create: true },
});
const shop = defineModule({ name: 'shop', entities: [Customer, Product] });

const CUSTOMERS = '/api/v1/shop/customers';
const OTHER_TENANT = '01900000-0000-7000-8000-0000000000bb';

const reads = (app: TestApp, entity: string) =>
  runAsTenant(app.tenant, () =>
    app.db.fork().find(AuditLog, { action: `${entity}.pii.read` }, { orderBy: { id: 'asc' } }),
  );

describeDialects('PDP-05 the audit of reads of personal data', ({ open }) => {
  async function boot(): Promise<{ app: TestApp; admin: Client; reader: Client; blind: Client }> {
    const app = await createTestApp({
      modules: [shop],
      open,
      roles: {
        reader: ['shop.customer.read', 'shop.customer.read-email'],
        blind: ['shop.customer.read', 'shop.product.read'],
      },
    });
    return {
      app,
      admin: await app.actingAs(app.newUser(), ['admin']),
      reader: await app.actingAs(app.newUser(), ['reader']),
      blind: await app.actingAs(app.newUser(), ['blind']),
    };
  }

  it('PDP-05 a list that returns personal data writes one row for the request, with the fields, the count and the ids and no value', async () => {
    const { app, admin } = await boot();
    const made = await app.factory(Customer).createMany(3, { phone: '0909 111 222' });
    const reply = await admin.get(CUSTOMERS);
    expect(reply.status).toBe(200);
    const rows = await reads(app, 'shop.Customer');
    expect(rows).toHaveLength(1);
    const data = Object(JSON.parse(String(rows[0]?.data)));
    expect(data.fields).toEqual(['email', 'phone']);
    expect(data.count).toBe(3);
    expect([...data.ids].toSorted((a, b) => a.localeCompare(b))).toEqual(
      made.map((row) => String(row['id'])).toSorted((a, b) => a.localeCompare(b)),
    );
    for (const row of made) {
      expect(String(rows[0]?.data)).not.toContain(String(row['email']));
      expect(String(rows[0]?.data)).not.toContain('0909');
    }
    expect(rows[0]).toMatchObject({ entity: 'shop.Customer' });
    expect(rows[0]?.actorId).toBeTruthy();
    await app.close();
  });

  it('PDP-05 a get writes one row that names the record', async () => {
    const { app, admin } = await boot();
    const [made] = await app.factory(Customer).createMany(2);
    const id = String(made?.['id']);
    await admin.get(`${CUSTOMERS}/${id}`);
    const rows = await reads(app, 'shop.Customer');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ recordId: id });
    expect(Object(JSON.parse(String(rows[0]?.data))).count).toBe(1);
    await app.close();
  });

  it('PDP-05 a person who may read only one of the fields has that field in the row, and the other one is not there', async () => {
    const { app, reader } = await boot();
    await app.factory(Customer).createMany(2, { phone: '0909 111 222' });
    await reader.get(CUSTOMERS);
    const rows = await reads(app, 'shop.Customer');
    expect(Object(JSON.parse(String(rows[0]?.data))).fields).toEqual(['email']);
    await app.close();
  });

  it('PDP-05 a person who may read none of the personal fields leaves no row', async () => {
    const { app, blind } = await boot();
    await app.factory(Customer).createMany(2);
    expect((await blind.get(CUSTOMERS)).status).toBe(200);
    expect(await reads(app, 'shop.Customer')).toEqual([]);
    await app.close();
  });

  it('PDP-05 a request for fields that hold no personal data leaves no row, and neither does an entity with none', async () => {
    const { app, admin } = await boot();
    await app.factory(Customer).createMany(2);
    await app.factory(Product).createMany(2);
    expect((await admin.get(`${CUSTOMERS}?fields=name`)).status).toBe(200);
    expect((await admin.get('/api/v1/shop/products')).status).toBe(200);
    expect(await reads(app, 'shop.Customer')).toEqual([]);
    expect(await reads(app, 'shop.Product')).toEqual([]);
    await app.close();
  });

  it('PDP-05 a field with no value in any row of the answer is not named', async () => {
    const { app, admin } = await boot();
    await app.factory(Customer).createMany(2);
    await admin.get(CUSTOMERS);
    const rows = await reads(app, 'shop.Customer');
    expect(Object(JSON.parse(String(rows[0]?.data))).fields).toEqual(['email']);
    await app.close();
  });

  it('PDP-05 the row is written in the tenant of the request, and a request of another tenant writes its own', async () => {
    const { app, admin } = await boot();
    await app.factory(Customer).createMany(1);
    await admin.get(CUSTOMERS);
    expect((await reads(app, 'shop.Customer')).map((row) => row.tenant)).toEqual([app.tenant]);
    const other = app.withTenant(OTHER_TENANT);
    await other.factory(Customer).createMany(1);
    await (await other.actingAs(other.newUser(), ['admin'])).get(CUSTOMERS);
    const all = await reads(app, 'shop.Customer');
    expect(all.map((row) => String(row.tenant)).toSorted((a, b) => a.localeCompare(b))).toEqual(
      [app.tenant, OTHER_TENANT].toSorted((a, b) => a.localeCompare(b)),
    );
    await app.close();
  });
});
