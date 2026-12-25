/**
 * BieberKit
 *
 * @file        packages/testing/src/search-job.dialects.test.ts
 * @description The job that indexes a record after a write: found after the outbox, replaced on update, gone on delete, kept apart by tenant, and the same after a repeat or a race (SR-02).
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
import { entityEventName, entityOfSchema, runInTransaction } from '@bieberkit/data/orm';
import type { JobContext } from '@bieberkit/queue';
import { createSearchIndexing } from '@bieberkit/search';
import type { SearchEngine } from '@bieberkit/search';
import { createTestApp, describeDialects } from './index.ts';
import type { Client, Reply, TestApp } from './index.ts';

const Item: EntityDef<'shop.Item'> = defineEntity({
  name: 'shop.Item',
  table: 'shop_items',
  fields: {
    id: f.id(),
    code: f.string({ max: 40 }).optional(),
    name: f.string({ max: 100 }).searchable().index(),
    note: f.text({ max: 200 }).searchable().optional(),
  },
  api: { list: true, get: true, create: true, update: true, delete: true },
});
const Branch: EntityDef<'shop.Branch'> = defineEntity({
  name: 'shop.Branch',
  table: 'shop_branches',
  tenant: true,
  softDelete: true,
  fields: { id: f.id(), name: f.string({ max: 100 }).searchable().index() },
  api: { list: true, get: true, create: true, update: true, delete: true },
});
const Plain: EntityDef<'shop.Plain'> = defineEntity({
  name: 'shop.Plain',
  table: 'shop_plains',
  fields: { id: f.id(), name: f.string({ max: 100 }) },
  api: { list: true, get: true, create: true },
});
const shop = defineModule({ name: 'shop', entities: [Item, Branch, Plain] });

const ITEMS = '/api/v1/shop/items';
const BRANCHES = '/api/v1/shop/branches';
const OTHER_TENANT = '01900000-0000-7000-8000-0000000000bb';

const seen = (reply: Reply): string => `it answered ${String(reply.status)} ${JSON.stringify(reply.body)}`;

async function make(client: Client, url: string, body: object): Promise<{ id: string; version: number }> {
  const reply = await client.post(url, body);
  expect(seen(reply)).toMatch(/^it answered 201 /);
  const data = Object(reply.body['data']);
  return { id: String(data.id), version: Number(data.version) };
}

const job = (app: TestApp, engine: SearchEngine = app.search) =>
  createSearchIndexing({ db: app.db, schemas: app.schemas, engine });
const context = (app: TestApp): JobContext => ({
  jobId: 'j-1',
  attempt: 1,
  requestId: 'r-1',
  log: app.logger,
  signal: new AbortController().signal,
});
const found = async (app: TestApp, text: string, entities?: string[]): Promise<string[]> =>
  (await app.search.query({ text, tenantId: app.tenant, ...(entities === undefined ? {} : { entities }) })).map(
    (hit) => `${hit.entity}:${hit.id}`,
  );

describeDialects('SR-02 the job that indexes a write', ({ open }) => {
  const start = async () => {
    const app = await createTestApp({ modules: [shop], open });
    const admin = await app.actingAs(app.newUser(), ['admin']);
    return { app, admin };
  };

  it('SR-02 a record that is created is found after the outbox ran, and not before', async () => {
    const { app, admin } = await start();
    const { id } = await make(admin, ITEMS, { name: 'Nguyễn Thị Lan', note: 'Hà Nội' });
    expect(await found(app, 'nguyen lan')).toEqual([]);
    await app.runOutbox();
    expect(await found(app, 'nguyen lan')).toEqual([`shop.Item:${id}`]);
    expect(await found(app, 'ha noi')).toEqual([`shop.Item:${id}`]);
    await app.close();
  });

  it('SR-02 an update drops the old words and adds the new ones', async () => {
    const { app, admin } = await start();
    const { id, version } = await make(admin, ITEMS, { name: 'Nguyễn Thị Lan', note: 'Hà Nội' });
    await app.runOutbox();
    const patched = await admin.patch(`${ITEMS}/${id}`, { name: 'Trần Mai' }, version);
    expect(seen(patched)).toMatch(/^it answered 200 /);
    await app.runOutbox();
    expect(await found(app, 'lan')).toEqual([]);
    expect(await found(app, 'tran mai')).toEqual([`shop.Item:${id}`]);
    expect(await found(app, 'noi')).toEqual([`shop.Item:${id}`]);
    await app.close();
  });

  it('SR-02 a delete, and a soft delete, leave no words', async () => {
    const { app, admin } = await start();
    const item = await make(admin, ITEMS, { name: 'Nguyễn Thị Lan' });
    const branch = await make(admin, BRANCHES, { name: 'Chi nhánh Lan' });
    await app.runOutbox();
    expect(await found(app, 'lan')).toHaveLength(2);
    expect(seen(await admin.delete(`${ITEMS}/${item.id}`, item.version))).toMatch(/^it answered 2\d\d /);
    expect(seen(await admin.delete(`${BRANCHES}/${branch.id}`, branch.version))).toMatch(/^it answered 2\d\d /);
    await app.runOutbox();
    expect(await found(app, 'lan')).toEqual([]);
    await app.close();
  });

  it('SR-02 a tenant does not find the words of another tenant', async () => {
    const { app, admin } = await start();
    const { id } = await make(admin, BRANCHES, { name: 'Chi nhánh Lan' });
    await app.runOutbox();
    expect(await found(app, 'lan')).toEqual([`shop.Branch:${id}`]);
    const other = app.withTenant(OTHER_TENANT);
    expect(await found(other, 'lan')).toEqual([]);
    const theirs = await other.actingAs(other.newUser(), ['admin']);
    const mine = await make(theirs, BRANCHES, { name: 'Lan của tôi' });
    await app.runOutbox();
    expect(await found(other, 'lan')).toEqual([`shop.Branch:${mine.id}`]);
    expect(await found(app, 'lan')).toEqual([`shop.Branch:${id}`]);
    await app.close();
  });

  it('SR-02 only the entities with a searchable field are subscribed, to their three events', async () => {
    const { app } = await start();
    const events = job(app).subscriptions.map((subscription) => subscription.event);
    expect(events.toSorted()).toEqual(
      ['shop.Item', 'shop.Branch']
        .flatMap((name) => ['created', 'updated', 'deleted'].map((verb) => entityEventName(name, verb)))
        .toSorted(),
    );
    await app.close();
  });

  it('SR-02 the job run again, or after the record changed, ends in the words of the record as it is', async () => {
    const { app, admin } = await start();
    const { id, version } = await make(admin, ITEMS, { name: 'Nguyễn Thị Lan' });
    const indexing = job(app);
    await indexing.job.handler({ entity: 'shop.Item', id }, context(app));
    await indexing.job.handler({ entity: 'shop.Item', id }, context(app));
    expect(await found(app, 'lan')).toEqual([`shop.Item:${id}`]);
    await admin.patch(`${ITEMS}/${id}`, { name: 'Mai' }, version);
    await indexing.job.handler({ entity: 'shop.Item', id }, context(app));
    expect(await found(app, 'lan')).toEqual([]);
    expect(await found(app, 'mai')).toEqual([`shop.Item:${id}`]);
    await app.close();
  });

  it('SR-02 a record that changes while the job writes ends with its last words', async () => {
    const { app, admin } = await start();
    const { id, version } = await make(admin, ITEMS, { name: 'Nguyễn Thị Lan' });
    let first = true;
    const racing: SearchEngine = {
      driver: app.search.driver,
      remove: (record) => app.search.remove(record),
      query: (query) => app.search.query(query),
      async index(document) {
        if (first) {
          first = false;
          await admin.patch(`${ITEMS}/${id}`, { name: 'Mai' }, version);
        }
        await app.search.index(document);
      },
    };
    await job(app, racing).job.handler({ entity: 'shop.Item', id }, context(app));
    expect(await found(app, 'lan')).toEqual([]);
    expect(await found(app, 'mai')).toEqual([`shop.Item:${id}`]);
    await app.close();
  });

  it('SR-02 a job for a record that is not there removes its words and does not fail', async () => {
    const { app } = await start();
    const id = '0190f6b2-7c4e-7000-8000-00000000dead';
    await app.search.index({ entity: 'shop.Item', id, fields: { name: 'Ghost' } });
    expect(await found(app, 'ghost')).toEqual([`shop.Item:${id}`]);
    await job(app).job.handler({ entity: 'shop.Item', id }, context(app));
    expect(await found(app, 'ghost')).toEqual([]);
    await job(app).job.handler({ entity: 'shop.Nothing', id }, context(app));
    await app.close();
  });

  it('SR-02 reindex indexes the rows that were written with no event', async () => {
    const { app } = await start();
    const schema = app.schemas.find((candidate) => entityOfSchema(candidate).name === 'shop.Item');
    if (schema === undefined) throw new Error('No Item schema.');
    await runInTransaction(app.db, async (em) => {
      for (let n = 1; n <= 7; n += 1) em.create(schema, { name: `Lan ${String(n)}` });
      await em.flush();
    });
    expect(await found(app, 'lan')).toEqual([]);
    expect(await job(app).reindex('shop.Item', { batch: 3 })).toBe(7);
    expect(await found(app, 'lan')).toHaveLength(7);
    await expect(job(app).reindex('shop.Nothing')).rejects.toMatchObject({ code: 'SEARCH_ENTITY_UNKNOWN' });
    await app.close();
  });
});
