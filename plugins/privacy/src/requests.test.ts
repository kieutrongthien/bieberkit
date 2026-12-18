/**
 * BieberKit
 *
 * @file        plugins/privacy/src/requests.test.ts
 * @description Tests of the data subject requests on the three dialects: the states and the due date, the access export and the deletion that keeps the audit (PDP-03).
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
import type { EntityDef } from '@bieberkit/data';
import { AuditHold, AuditLog, recordAudit, runAsTenant, runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import { createTestApp, describeDialects } from '@bieberkit/testing';
import type { Client, TestApp } from '@bieberkit/testing';
import privacy from './index.ts';

const REQUESTS = '/api/v1/privacy/requests';
const DAY = 86_400_000;
const OTHER_TENANT = '01900000-0000-7000-8000-0000000000bb';

const Customer = defineEntity({
  name: 'shop.Customer',
  table: 'shop_customers',
  tenant: true,
  fields: {
    id: f.id(),
    name: f.string({ max: 50 }),
    email: f.email().pii(),
    phone: f.string({ max: 20 }).optional().pii(),
  },
  subjectField: 'email',
  permissions: { fields: { phone: { read: 'shop.customer.read-phone' } } },
  api: { list: true, get: true, create: true },
});
const Order = defineEntity({
  name: 'shop.Order',
  table: 'shop_orders',
  tenant: true,
  fields: { id: f.id(), buyer: f.email().pii(), total: f.int() },
  api: { list: true, get: true, create: true },
});
const shop = defineModule({ name: 'shop', entities: [Customer, Order] });

const rowsOf = (app: TestApp, entity: EntityDef<string>): Promise<Record<string, unknown>[]> =>
  app.db.asSystem('test', async () => {
    const em = app.db.fork();
    const found = await em.find(em.getMetadata().getByClassName(entity.name).class, {}, { orderBy: { id: 'asc' } });
    return found.map((row) => ({ ...row }));
  });

const dataOf = (body: Readonly<Record<string, unknown>>): Record<string, unknown> => Object(body['data']);

const opened = async (client: Client, body: object = {}) => {
  const made = await client.post(REQUESTS, { kind: 'deletion', subject: 'ann@example.test', ...body });
  expect(made.status).toBe(201);
  return dataOf(made.body);
};

const act = async (client: Client, id: unknown, action: string, body: object = {}) => {
  const read = dataOf((await client.get(`${REQUESTS}/${String(id)}`)).body);
  return client.post(`${REQUESTS}/${String(id)}/actions/${action}`, body, { 'if-match': String(read['version']) });
};

const audits = (app: TestApp, action: string, tenant = app.tenant) =>
  app.db.fork().find(AuditLog, { action, tenant }, { orderBy: { id: 'asc' } });

describeDialects('PDP-03 data subject requests', ({ open }) => {
  async function boot() {
    const app = await createTestApp({
      modules: [privacy.module, shop],
      open,
      roles: {
        officer: ['privacy.requests.read', 'privacy.requests.manage', 'shop.customer.read', 'shop.order.read'],
        viewer: ['privacy.requests.read'],
      },
    });
    return {
      app,
      officer: await app.actingAs(app.newUser(), ['officer']),
      viewer: await app.actingAs(app.newUser(), ['viewer']),
    };
  }

  it('PDP-03 a new request is open and due 30 days after it was made', async () => {
    const { app, officer } = await boot();
    const before = Date.now();
    const made = await opened(officer);
    expect(made).toMatchObject({ kind: 'deletion', subject: 'ann@example.test', status: 'open' });
    const due = new Date(String(made['dueAt'])).getTime();
    expect(Math.abs(due - (before + 30 * DAY))).toBeLessThan(60_000);
    await app.close();
  });

  it('PDP-03 the number of days is the setting `privacy.request.due-days`', async () => {
    const app = await createTestApp({
      modules: [privacy.module, shop],
      open,
      roles: { officer: ['privacy.requests.manage', 'privacy.requests.read'] },
      settingValues: { 'privacy.request.due-days': 10 },
    });
    const officer = await app.actingAs(app.newUser(), ['officer']);
    const made = await opened(officer);
    expect(Math.abs(new Date(String(made['dueAt'])).getTime() - (Date.now() + 10 * DAY))).toBeLessThan(60_000);
    await app.close();
  });

  it('PDP-03 a person who may only read the requests reads them and cannot make or move one', async () => {
    const { app, officer, viewer } = await boot();
    const made = await opened(officer);
    expect((await viewer.get(REQUESTS)).status).toBe(200);
    expect((await viewer.post(REQUESTS, { kind: 'access', subject: 'a@b.test' })).status).toBe(403);
    expect((await act(viewer, made['id'], 'start')).status).toBe(403);
    await app.close();
  });

  it('PDP-03 a request moves open, in progress, then completed, and each step is written in the audit', async () => {
    const { app, officer } = await boot();
    const made = await opened(officer, { kind: 'correction' });
    expect((await act(officer, made['id'], 'start')).status).toBe(200);
    const done = await act(officer, made['id'], 'complete');
    expect(done.status).toBe(200);
    expect(dataOf(done.body)).toMatchObject({ status: 'completed' });
    expect(new Date(String(dataOf(done.body)['completedAt'])).getTime()).toBeGreaterThan(Date.now() - 60_000);
    expect(await audits(app, 'privacy.Request.complete')).toHaveLength(1);
    await app.close();
  });

  it('PDP-03 a request cannot skip a state or go back: PRIVACY_REQUEST_STATE with status 409', async () => {
    const { app, officer } = await boot();
    const made = await opened(officer, { kind: 'correction' });
    const skip = await act(officer, made['id'], 'complete');
    expect(skip.status).toBe(409);
    expect(skip.body['code']).toBe('PRIVACY_REQUEST_STATE');
    await act(officer, made['id'], 'start');
    await act(officer, made['id'], 'complete');
    const again = await act(officer, made['id'], 'start');
    expect([again.status, again.body['code']]).toEqual([409, 'PRIVACY_REQUEST_STATE']);
    await app.close();
  });

  it('PDP-03 a request is rejected with a reason, and a rejection with no reason is refused', async () => {
    const { app, officer } = await boot();
    const made = await opened(officer);
    expect((await act(officer, made['id'], 'reject', {})).status).toBe(400);
    const rejected = await act(officer, made['id'], 'reject', { note: 'The person could not be identified.' });
    expect(dataOf(rejected.body)).toMatchObject({ status: 'rejected', note: 'The person could not be identified.' });
    await app.close();
  });

  it('PDP-03 DATA-09 a request of another tenant is not found, and is not in the list', async () => {
    const { app, officer } = await boot();
    const other = app.withTenant(OTHER_TENANT);
    const theirs = await opened(await other.actingAs(other.newUser(), ['officer']));
    expect((await officer.get(`${REQUESTS}/${String(theirs['id'])}`)).status).toBe(404);
    expect(Object.values(Object((await officer.get(REQUESTS)).body)['data'])).toEqual([]);
    await app.close();
  });

  it('PDP-03 an access request writes a file with the rows of that person, and only the fields that the officer may read', async () => {
    const { app, officer } = await boot();
    await app.factory(Customer).createMany(1, { name: 'Ann', email: 'Ann@Example.test', phone: '0909 111 222' });
    await app.factory(Customer).createMany(1, { name: 'Bob', email: 'bob@example.test', phone: '0909 333 444' });
    await app.factory(Order).createMany(1, { buyer: 'ann@example.test', total: 5 });
    const other = app.withTenant(OTHER_TENANT);
    await other.factory(Customer).createMany(1, { name: 'Ann elsewhere', email: 'ann@example.test' });
    const made = await opened(officer, { kind: 'access', subject: 'ann@example.test' });
    await app.queue.settle();
    const done = dataOf((await officer.get(`${REQUESTS}/${String(made['id'])}`)).body);
    expect(done['status']).toBe('completed');
    expect(String(done['file'])).toMatch(/^(https?|memory):\/\//);
    const [key] = [...app.disk.files.keys()].filter((name) => name.includes('privacy'));
    const text = Buffer.from(app.disk.files.get(String(key))?.bytes ?? new Uint8Array()).toString('utf8');
    const lines: { entity: string; fields: Record<string, unknown> }[] = Object(JSON.parse(text)).records;
    expect(lines.map((line) => [line.entity, line.fields['name'] ?? null])).toEqual([['shop.Customer', 'Ann']]);
    expect(lines[0]?.fields['email']).toBe('Ann@Example.test');
    expect(text).not.toContain('0909');
    expect(text).not.toContain('Bob');
    expect(text).not.toContain('elsewhere');
    await app.close();
  });

  it('PDP-03 the answer of an access request lists the entities that have personal data and no subject field, so the gap is seen', async () => {
    const { app, officer } = await boot();
    const made = await opened(officer, { kind: 'access', subject: 'ann@example.test' });
    await app.queue.settle();
    const done = dataOf((await officer.get(`${REQUESTS}/${String(made['id'])}`)).body);
    expect(done['unmatched']).toEqual(['privacy.Consent', 'shop.Order']);
    await app.close();
  });

  it('PDP-03 a deletion request anonymizes the rows of that person when it is completed, and keeps the rows and the audit', async () => {
    const { app, officer } = await boot();
    const [ann, bob] = [
      ...(await app.factory(Customer).createMany(1, { email: 'ann@example.test', phone: '0909 111 222' })),
      ...(await app.factory(Customer).createMany(1, { email: 'bob@example.test', phone: '0909 333 444' })),
    ];
    await runAsTenant(app.tenant, () =>
      runInTransaction(app.db, async (em) => {
        recordAudit(em, {
          action: 'shop.Customer.update',
          entity: Customer.name,
          recordId: String(ann?.['id']),
          data: { email: 'ann@example.test' },
          piiOf: Customer,
        });
        await em.flush();
      }),
    );
    const earlier = (await audits(app, 'shop.Customer.update')).map((row) => String(row.data));
    const made = await opened(officer, { kind: 'deletion', subject: 'ann@example.test' });
    expect((await rowsOf(app, Customer)).map((row) => row['email'])).toContain('ann@example.test');
    await act(officer, made['id'], 'start');
    expect((await act(officer, made['id'], 'complete')).status).toBe(200);
    const rows = new Map((await rowsOf(app, Customer)).map((row) => [row['id'], row]));
    expect(rows.get(ann?.['id'])).toMatchObject({ phone: null, email: `removed+${String(ann?.['id'])}@invalid` });
    expect(rows.get(ann?.['id'])?.['name']).toBe(ann?.['name']);
    expect(rows.get(bob?.['id'])).toMatchObject({ email: 'bob@example.test', phone: '0909 333 444' });
    expect((await audits(app, 'shop.Customer.update')).map((row) => String(row.data))).toEqual(earlier);
    expect(await audits(app, 'shop.Customer.anonymized')).toHaveLength(1);
    await app.close();
  });

  it('PDP-03 a deletion request spares a record under a legal hold and says so in the request', async () => {
    const { app, officer } = await boot();
    const [ann] = await app.factory(Customer).createMany(1, { email: 'ann@example.test' });
    await runInUnitOfWork(app.db, async (em) => {
      em.create(AuditHold, {
        tenant: app.tenant,
        recordId: String(ann?.['id']),
        reason: 'litigation',
        createdAt: new Date(),
      });
      await em.flush();
    });
    const made = await opened(officer, { kind: 'deletion', subject: 'ann@example.test' });
    await act(officer, made['id'], 'start');
    const done = await act(officer, made['id'], 'complete');
    expect(dataOf(done.body)['held']).toEqual([String(ann?.['id'])]);
    expect((await rowsOf(app, Customer))[0]?.['email']).toBe('ann@example.test');
    await app.close();
  });

  it('PDP-03 a correction request changes no data: the request is the record of it', async () => {
    const { app, officer } = await boot();
    await app.factory(Customer).createMany(1, { email: 'ann@example.test' });
    const before = await rowsOf(app, Customer);
    const made = await opened(officer, { kind: 'correction', subject: 'ann@example.test' });
    await act(officer, made['id'], 'start');
    await act(officer, made['id'], 'complete');
    expect(await rowsOf(app, Customer)).toEqual(before);
    await app.close();
  });
});
