/**
 * BieberKit
 *
 * @file        packages/testing/src/relations.dialects.test.ts
 * @description Tests of a relation that is optional between two tenant entities: its whole life, what deleting its target answers, and that it never leaves the tenant (DATA-20, DATA-26).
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
import { requestKysely } from '@bieberkit/data/orm';
import { createTestApp, describeDialects } from './index.ts';
import type { Client, Reply, TestApp } from './index.ts';

const TENANT_A = '01900000-0000-7000-8000-0000000000aa';
const TENANT_B = '01900000-0000-7000-8000-0000000000bb';

const Group: EntityDef<'tree.Group'> = defineEntity({
  name: 'tree.Group',
  table: 'tree_groups',
  tenant: true,
  fields: { id: f.id(), name: f.string({ min: 1, max: 40 }) },
  api: { list: true, get: true, create: true, update: true, delete: true },
});

/** An optional relation to another tenant entity, and one to its own kind, as a tree has. */
const Thing: EntityDef<'tree.Thing'> = defineEntity({
  name: 'tree.Thing',
  table: 'tree_things',
  tenant: true,
  importKey: 'code',
  fields: {
    id: f.id(),
    code: f.string({ min: 1, max: 40 }).unique(),
    name: f.string({ min: 1, max: 40 }),
    group: f.belongsTo(() => Group).optional(),
    parent: f.belongsTo(() => Thing).optional(),
  },
  api: { list: true, get: true, create: true, update: true, delete: true },
});

/** Its target is only marked as deleted, so nothing happens to what points at it. */
const Shelf: EntityDef<'tree.Shelf'> = defineEntity({
  name: 'tree.Shelf',
  table: 'tree_shelves',
  tenant: true,
  softDelete: true,
  fields: { id: f.id(), name: f.string({ max: 40 }) },
  api: { list: true, get: true, create: true, delete: true },
});
const Book: EntityDef<'tree.Book'> = defineEntity({
  name: 'tree.Book',
  table: 'tree_books',
  tenant: true,
  fields: { id: f.id(), title: f.string({ max: 40 }), shelf: f.belongsTo(() => Shelf).optional() },
  api: { list: true, get: true, create: true },
});

/** With no tenant the key is one column, and the database empties it when the target goes. That stays. */
const Colour: EntityDef<'tree.Colour'> = defineEntity({
  name: 'tree.Colour',
  table: 'tree_colours',
  fields: { id: f.id(), name: f.string({ max: 40 }) },
  api: { list: true, get: true, create: true, delete: true },
});
const Paint: EntityDef<'tree.Paint'> = defineEntity({
  name: 'tree.Paint',
  table: 'tree_paints',
  fields: { id: f.id(), name: f.string({ max: 40 }), colour: f.belongsTo(() => Colour).optional() },
  api: { list: true, get: true, create: true },
});

const tree = defineModule({ name: 'tree', entities: [Group, Thing, Shelf, Book, Colour, Paint] });
const GROUPS = '/api/v1/tree/groups';
const THINGS = '/api/v1/tree/things';

const seen = (reply: Reply): string => `it answered ${String(reply.status)} ${JSON.stringify(reply.body)}`;

interface Stored {
  readonly id: string;
  readonly version: number;
  readonly groupId: string | null;
  readonly parentId: string | null;
}

function recordOf(reply: Reply, status: number): Stored {
  expect(reply.status, `it answered ${seen(reply)}`).toBe(status);
  const data = Object(reply.body['data']);
  return {
    id: String(data.id),
    version: Number(data.version),
    groupId: data.groupId ?? null,
    parentId: data.parentId ?? null,
  };
}

const make = async (client: Client, url: string, body: object): Promise<Stored> =>
  recordOf(await client.post(url, body), 201);
const read = async (client: Client, url: string, id: string): Promise<Stored> =>
  recordOf(await client.get(`${url}/${id}`), 200);

async function drain(app: TestApp): Promise<void> {
  while ((await app.runOutbox()) > 0) {
    // The next turn.
  }
}

describeDialects('DATA-20 an optional relation between tenant entities', ({ open }) => {
  const start = async (): Promise<{ app: TestApp; admin: Client }> => {
    const app = await createTestApp({ modules: [tree], open, tenant: TENANT_A });
    return { app, admin: await app.actingAs(app.newUser(), ['admin']) };
  };

  it('DATA-20 is made empty or filled, changed, emptied and filled again, and the record stays in its tenant', async () => {
    const { app, admin } = await start();
    const one = await make(admin, GROUPS, { name: 'One' });
    const two = await make(admin, GROUPS, { name: 'Two' });
    const bare = await make(admin, THINGS, { code: 'A', name: 'Bare' });
    expect(bare).toMatchObject({ groupId: null, parentId: null });
    const thing = await make(admin, THINGS, { code: 'B', name: 'In one', groupId: one.id });
    expect(thing.groupId).toBe(one.id);

    const moved = recordOf(await admin.patch(`${THINGS}/${thing.id}`, { groupId: two.id }, 1), 200);
    expect(moved.groupId).toBe(two.id);
    const emptied = recordOf(await admin.patch(`${THINGS}/${thing.id}`, { groupId: null }, 2), 200);
    expect(emptied.groupId).toBeNull();
    // Still of its tenant: it is read and listed there, which a row that had lost its tenant would not be.
    expect((await read(admin, THINGS, thing.id)).groupId).toBeNull();
    const renamed = recordOf(await admin.patch(`${THINGS}/${thing.id}`, { name: 'Still here' }, 3), 200);
    expect(renamed.groupId).toBeNull();
    const filled = recordOf(await admin.patch(`${THINGS}/${thing.id}`, { groupId: one.id }, 4), 200);
    expect(filled.groupId).toBe(one.id);
    const kept = recordOf(await admin.patch(`${THINGS}/${thing.id}`, { name: 'Keeps it' }, 5), 200);
    expect(kept.groupId).toBe(one.id);
    const listed = Object((await admin.get(`${THINGS}?pageSize=100`)).body)['data'];
    expect(listed).toHaveLength(2);
    await app.close();
  });

  it('DATA-20 is emptied by a bulk call', async () => {
    const { app, admin } = await start();
    const group = await make(admin, GROUPS, { name: 'One' });
    const things = [
      await make(admin, THINGS, { code: 'A', name: 'A', groupId: group.id }),
      await make(admin, THINGS, { code: 'B', name: 'B', groupId: group.id }),
    ];
    const reply = await admin.post(`${THINGS}/bulk`, {
      operation: 'update',
      data: { groupId: null },
      items: things.map(({ id, version }) => ({ id, version })),
    });
    expect(reply.status, `it answered ${seen(reply)}`).toBe(200);
    expect(reply.body['meta']).toMatchObject({ succeeded: 2, failed: 0 });
    for (const thing of things) expect((await read(admin, THINGS, thing.id)).groupId).toBeNull();
    await app.close();
  });

  it('IO-02 is imported empty and filled', async () => {
    const { app, admin } = await start();
    const group = await make(admin, GROUPS, { name: 'One' });
    const bytes = new TextEncoder().encode(`code,name,groupId\r\nI-1,With,${group.id}\r\nI-2,Without,\r\n`);
    const begun = await admin.post('/api/v1/transfers/imports', {
      definition: 'tree.Thing',
      filename: 'a.csv',
      size: bytes.length,
    });
    const data = Object(begun.body['data']);
    await app.disk.upload(data.upload.url, data.upload.headers, bytes);
    await admin.post(`/api/v1/transfers/imports/${String(data.id)}/uploaded`, {});
    await drain(app);
    await admin.post(`/api/v1/transfers/imports/${String(data.id)}/check`, {
      mapping: { code: 0, name: 1, groupId: 2 },
      policy: 'fail',
    });
    await drain(app);
    await admin.post(`/api/v1/transfers/imports/${String(data.id)}/run`, {});
    await drain(app);
    const done = await admin.get(`/api/v1/transfers/${String(data.id)}`);
    expect(Object(done.body['data']), `it answered ${seen(done)}`).toMatchObject({
      state: 'done',
      counts: { created: 2, failed: 0 },
    });
    const rows = Object((await admin.get(`${THINGS}?sort=code&pageSize=100`)).body)['data'];
    expect(rows.map((row: { groupId: string | null }) => row.groupId)).toEqual([group.id, null]);
    await app.close();
  });

  it('DATA-26 keeps what it points at: deleting that record is 409 while something points at it, and 204 after', async () => {
    const { app, admin } = await start();
    const group = await make(admin, GROUPS, { name: 'One' });
    const thing = await make(admin, THINGS, { code: 'A', name: 'A', groupId: group.id });
    const refused = await admin.delete(`${GROUPS}/${group.id}`, 1);
    expect([refused.status, refused.body['code']], `it answered ${seen(refused)}`).toEqual([409, 'HTTP_CONFLICT']);
    expect((await read(admin, THINGS, thing.id)).groupId).toBe(group.id);
    expect((await admin.get(`${GROUPS}/${group.id}`)).status).toBe(200);
    await admin.patch(`${THINGS}/${thing.id}`, { groupId: null }, 1);
    const removed = await admin.delete(`${GROUPS}/${group.id}`, 1);
    expect(removed.status, `it answered ${seen(removed)}`).toBe(204);
    await app.close();
  });

  it('DATA-26 a record of a tree keeps its parent: the parent cannot go before its children', async () => {
    const { app, admin } = await start();
    const parent = await make(admin, THINGS, { code: 'P', name: 'Parent' });
    const child = await make(admin, THINGS, { code: 'C', name: 'Child', parentId: parent.id });
    const refused = await admin.delete(`${THINGS}/${parent.id}`, 1);
    expect([refused.status, refused.body['code']], `it answered ${seen(refused)}`).toEqual([409, 'HTTP_CONFLICT']);
    // The record that points goes freely, and the one that it pointed at stays.
    expect((await admin.delete(`${THINGS}/${child.id}`, 1)).status).toBe(204);
    expect((await admin.delete(`${THINGS}/${parent.id}`, 1)).status).toBe(204);
    await app.close();
  });

  it('DATA-20 never points at a record of another tenant, when it is made or changed', async () => {
    const { app, admin } = await start();
    const other = await app.withTenant(TENANT_B).actingAs(app.newUser(), ['admin']);
    const foreign = await make(other, GROUPS, { name: 'Of tenant B' });
    const made = await admin.post(THINGS, { code: 'A', name: 'A', groupId: foreign.id });
    expect(made.body['code'], `it answered ${seen(made)}`).toBe('DATA_REFERENCE_NOT_VISIBLE');
    const thing = await make(admin, THINGS, { code: 'B', name: 'B' });
    const changed = await admin.patch(`${THINGS}/${thing.id}`, { groupId: foreign.id }, 1);
    expect(changed.body['code'], `it answered ${seen(changed)}`).toBe('DATA_REFERENCE_NOT_VISIBLE');
    expect((await read(admin, THINGS, thing.id)).groupId).toBeNull();
    await app.close();
  });

  it('DATA-26 a target that is only marked as deleted goes, and what is stored of those that point at it stays', async () => {
    const { app, admin } = await start();
    const shelf = await make(admin, '/api/v1/tree/shelves', { name: 'S' });
    await make(admin, '/api/v1/tree/books', { title: 'T', shelfId: shelf.id });
    expect((await admin.delete(`/api/v1/tree/shelves/${shelf.id}`, 1)).status).toBe(204);
    // What the database holds, whatever a read then shows of a record that is marked as deleted.
    const rows: unknown = await requestKysely(app.db)
      // The query builder is not told the tables of the entities of a test.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      .selectFrom('tree_books' as never)
      .selectAll()
      .execute();
    expect(rows).toMatchObject([{ shelf: shelf.id }]);
    await app.close();
  });

  it('DATA-26 with no tenant the database empties the relation when its target goes, as before', async () => {
    const { app, admin } = await start();
    const colour = await make(admin, '/api/v1/tree/colours', { name: 'Red' });
    const paint = await make(admin, '/api/v1/tree/paints', { name: 'Wall', colourId: colour.id });
    expect((await admin.delete(`/api/v1/tree/colours/${colour.id}`, 1)).status).toBe(204);
    expect(Object((await admin.get(`/api/v1/tree/paints/${paint.id}`)).body['data']).colourId).toBeNull();
    await app.close();
  });
});
