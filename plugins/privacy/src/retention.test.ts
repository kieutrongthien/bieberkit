/**
 * BieberKit
 *
 * @file        plugins/privacy/src/retention.test.ts
 * @description Tests of the retention job on the three dialects: expired rows anonymized or deleted in each tenant, held rows spared, and a second run that changes nothing (PDP-04).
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
import { AuditHold, AuditLog, runInUnitOfWork } from '@bieberkit/data/orm';
import { createTestApp, describeDialects } from '@bieberkit/testing';
import type { TestApp } from '@bieberkit/testing';
import privacy, { retentionJob } from './index.ts';

const DAY = 86_400_000;
const OTHER_TENANT = '01900000-0000-7000-8000-0000000000bb';

const Customer = defineEntity({
  name: 'shop.Customer',
  table: 'shop_customers',
  tenant: true,
  fields: {
    id: f.id(),
    name: f.string({ max: 50 }),
    email: f.email().unique().pii(),
    phone: f.string({ max: 20 }).optional().pii(),
    updatedAt: f.updatedAt(),
  },
  retention: { after: '24 months', action: 'anonymize' },
});
const Ticket = defineEntity({
  name: 'shop.Ticket',
  table: 'shop_tickets',
  tenant: true,
  fields: { id: f.id(), subject: f.string({ max: 50 }), updatedAt: f.updatedAt() },
  retention: { after: '30 days', action: 'delete' },
});
const Plain = defineEntity({
  name: 'shop.Plain',
  table: 'shop_plain',
  tenant: true,
  fields: { id: f.id(), title: f.string({ max: 50 }), updatedAt: f.updatedAt() },
});
const shop = defineModule({ name: 'shop', entities: [Customer, Ticket, Plain] });

/** Moves the clock of a row back by `days`, which is what time does to `updatedAt`. */
const age = (app: TestApp, entity: EntityDef<string>, id: unknown, days: number): Promise<void> =>
  app.db.asSystem('test', () =>
    runInUnitOfWork(app.db, async (em) => {
      const cls = em.getMetadata().getByClassName(entity.name).class;
      await em.nativeUpdate(cls, { id: String(id) }, { updatedAt: new Date(Date.now() - days * DAY) });
    }),
  );

const rowsOf = (app: TestApp, entity: EntityDef<string>): Promise<Record<string, unknown>[]> =>
  app.db.asSystem('test', async () => {
    const em = app.db.fork();
    const found = await em.find(em.getMetadata().getByClassName(entity.name).class, {}, { orderBy: { id: 'asc' } });
    return found.map((row) => ({ ...row }));
  });

const audits = (app: TestApp, action: string, tenant = app.tenant) =>
  app.db.fork().find(AuditLog, { action, tenant }, { orderBy: { id: 'asc' } });

const run = async (app: TestApp): Promise<void> => {
  await app.queue.dispatch(retentionJob, {});
  await app.queue.settle();
};

const emailsOf = async (app: TestApp): Promise<Map<unknown, string>> =>
  new Map((await rowsOf(app, Customer)).map((row) => [row['id'], String(row['email'])]));
const removed = (id: unknown): string => `removed+${String(id)}@invalid`;

describeDialects('PDP-04 the retention job', ({ open }) => {
  const boot = () => createTestApp({ modules: [privacy.module, shop], open });
  const MONTHS_25 = 25 * 31;
  const MONTHS_23 = 23 * 30;

  it('PDP-04 anonymizes the rows that are older than the limit, and spares those that are just inside it', async () => {
    const app = await boot();
    const [old, fresh] = await app.factory(Customer).createMany(2, { phone: '0909 111 222' });
    await age(app, Customer, old?.['id'], MONTHS_25);
    await age(app, Customer, fresh?.['id'], MONTHS_23);
    await run(app);
    const byId = new Map((await rowsOf(app, Customer)).map((row) => [row['id'], row]));
    expect(byId.get(old?.['id'])).toMatchObject({ phone: null, email: `removed+${String(old?.['id'])}@invalid` });
    expect(byId.get(fresh?.['id'])).toMatchObject({ phone: '0909 111 222', email: fresh?.['email'] });
    await app.close();
  });

  it('PDP-04 deletes the rows of an entity whose action is `delete`', async () => {
    const app = await boot();
    const [old, fresh] = await app.factory(Ticket).createMany(2);
    await age(app, Ticket, old?.['id'], 31);
    await age(app, Ticket, fresh?.['id'], 29);
    await run(app);
    expect((await rowsOf(app, Ticket)).map((row) => row['id'])).toEqual([fresh?.['id']]);
    expect(await audits(app, 'shop.Ticket.retention.deleted')).toHaveLength(1);
    await app.close();
  });

  it('PDP-04 never touches an entity that has no rule', async () => {
    const app = await boot();
    const [row] = await app.factory(Plain).createMany(1);
    await age(app, Plain, row?.['id'], 5000);
    await run(app);
    expect(await rowsOf(app, Plain)).toHaveLength(1);
    await app.close();
  });

  it('PDP-04 spares a row under a legal hold on the record, and takes it up when the hold is released', async () => {
    const app = await boot();
    const [held, free] = await app.factory(Customer).createMany(2);
    for (const row of [held, free]) await age(app, Customer, row?.['id'], MONTHS_25);
    await runInUnitOfWork(app.db, async (em) => {
      em.create(AuditHold, {
        tenant: app.tenant,
        recordId: String(held?.['id']),
        reason: 'litigation',
        createdAt: new Date(),
      });
      await em.flush();
    });
    await run(app);
    const spared = await emailsOf(app);
    expect(spared.get(held?.['id'])).toBe(held?.['email']);
    expect(spared.get(free?.['id'])).toBe(removed(free?.['id']));
    await runInUnitOfWork(app.db, (em) =>
      em.nativeUpdate(AuditHold, { recordId: String(held?.['id']) }, { releasedAt: new Date() }),
    );
    await run(app);
    expect((await emailsOf(app)).get(held?.['id'])).toBe(removed(held?.['id']));
    await app.close();
  });

  it('PDP-04 spares every row of an entity under a hold on the entity, and not the rows of another entity', async () => {
    const app = await boot();
    const customers = await app.factory(Customer).createMany(2);
    const [ticket] = await app.factory(Ticket).createMany(1);
    for (const row of customers) await age(app, Customer, row?.['id'], MONTHS_25);
    await age(app, Ticket, ticket?.['id'], 40);
    await runInUnitOfWork(app.db, async (em) => {
      em.create(AuditHold, { tenant: app.tenant, entity: Customer.name, reason: 'audit', createdAt: new Date() });
      await em.flush();
    });
    await run(app);
    expect([...(await emailsOf(app)).values()].toSorted((a, b) => a.localeCompare(b))).toEqual(
      customers.map((row) => String(row['email'])).toSorted((a, b) => a.localeCompare(b)),
    );
    expect(await rowsOf(app, Ticket)).toEqual([]);
    await app.close();
  });

  it('PDP-04 a second run changes nothing: no new entry, and the rows are as they were', async () => {
    const app = await boot();
    const made = await app.factory(Customer).createMany(3);
    for (const row of made) await age(app, Customer, row?.['id'], MONTHS_25);
    await run(app);
    const once = await rowsOf(app, Customer);
    const entries = (await audits(app, 'shop.Customer.anonymized')).length;
    expect(entries).toBe(3);
    await run(app);
    expect(await rowsOf(app, Customer)).toEqual(once);
    expect((await audits(app, 'shop.Customer.anonymized')).length).toBe(entries);
    await app.close();
  });

  it('PDP-04 takes more rows than one batch holds, which is 200', async () => {
    const app = await boot();
    const made = await app.factory(Ticket).createMany(205);
    for (const row of made) await age(app, Ticket, row['id'], 40);
    expect(made).toHaveLength(205);
    await run(app);
    expect(await rowsOf(app, Ticket)).toEqual([]);
    await app.close();
  });

  it('DATA-09 PDP-04 works in each tenant and writes its entries in the tenant of the row', async () => {
    const app = await boot();
    const other = app.withTenant(OTHER_TENANT);
    const [mine] = await app.factory(Customer).createMany(1);
    const [theirs] = await other.factory(Customer).createMany(1);
    await age(app, Customer, mine?.['id'], MONTHS_25);
    await age(app, Customer, theirs?.['id'], MONTHS_25);
    await run(app);
    const byId = new Map((await rowsOf(app, Customer)).map((row) => [row['id'], String(row['email'])]));
    expect(byId.get(mine?.['id'])).toBe(`removed+${String(mine?.['id'])}@invalid`);
    expect(byId.get(theirs?.['id'])).toBe(`removed+${String(theirs?.['id'])}@invalid`);
    expect(await audits(app, 'shop.Customer.anonymized')).toHaveLength(1);
    expect(await audits(app, 'shop.Customer.anonymized', OTHER_TENANT)).toHaveLength(1);
    await app.close();
  });

  it('PDP-04 is a job of the plugin that runs every day', () => {
    expect(privacy.module.contributions['schedules']).toEqual([{ job: retentionJob, cron: '23 2 * * *' }]);
  });
});
