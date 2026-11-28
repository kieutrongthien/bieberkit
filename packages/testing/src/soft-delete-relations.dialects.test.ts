/**
 * BieberKit
 *
 * @file        packages/testing/src/soft-delete-relations.dialects.test.ts
 * @description Tests of what points at a record that is only marked as deleted: it stays in lists and reads with the id that it holds, and nothing of the deleted record comes back (DATA-16, DATA-20).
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
import { defineEntity, f, uuid7 } from '@bieberkit/data';
import { entityOfSchema, runAsTenant, runInUnitOfWork } from '@bieberkit/data/orm';
import type { OrmSchema } from '@bieberkit/data/orm';
import type { EntityDef } from '@bieberkit/data';
import { createTestApp } from './app.ts';
import type { TestApp } from './app.ts';
import type { Client, Reply } from './client.ts';
import { describeDialects } from './database.ts';

const TENANT = '01900000-0000-7000-8000-0000000000aa';
/** A text that only the shelf holds, so that finding it in another answer is what was deleted coming back. */
const MARK = 'zz-name-of-the-deleted-shelf';

const Shelf: EntityDef<'lib.Shelf'> = defineEntity({
  name: 'lib.Shelf',
  table: 'lib_shelves',
  tenant: true,
  softDelete: true,
  fields: { id: f.id(), name: f.string({ max: 60 }) },
  api: { list: true, get: true, create: true, delete: true },
});

/** One relation that may be empty and one that may not, both to an entity that is only marked as deleted. */
const Book: EntityDef<'lib.Book'> = defineEntity({
  name: 'lib.Book',
  table: 'lib_books',
  tenant: true,
  softDelete: true,
  fields: {
    id: f.id(),
    title: f.string({ max: 40 }).index(),
    shelf: f.belongsTo(() => Shelf),
    spare: f.belongsTo(() => Shelf).optional(),
  },
  api: { list: true, get: true, create: true, update: true, delete: true },
});

/** With no tenant the key is one column, and the same holds. */
const Label: EntityDef<'lib.Label'> = defineEntity({
  name: 'lib.Label',
  table: 'lib_labels',
  softDelete: true,
  fields: { id: f.id(), text: f.string({ max: 40 }) },
  api: { list: true, get: true, create: true, delete: true },
});
const Sticker: EntityDef<'lib.Sticker'> = defineEntity({
  name: 'lib.Sticker',
  table: 'lib_stickers',
  fields: { id: f.id(), label: f.belongsTo(() => Label) },
  api: { list: true, get: true, create: true },
});

/** Its relation to a record that is only marked as deleted comes before its lines, which must keep hiding. */
const Desk: EntityDef<'lib.Desk'> = defineEntity({
  name: 'lib.Desk',
  table: 'lib_desks',
  tenant: true,
  fields: {
    id: f.id(),
    shelf: f.belongsTo(() => Shelf).optional(),
    notes: f.hasMany(() => Note),
  },
});
const Note: EntityDef<'lib.Note'> = defineEntity({
  name: 'lib.Note',
  table: 'lib_notes',
  tenant: true,
  softDelete: true,
  fields: { id: f.id(), desk: f.belongsTo(() => Desk) },
});

const lib = defineModule({ name: 'lib', entities: [Shelf, Book, Label, Sticker, Desk, Note] });
const SHELVES = '/api/v1/lib/shelves';
const BOOKS = '/api/v1/lib/books';

const seen = (reply: Reply): string => `answered ${String(reply.status)} ${JSON.stringify(reply.body)}`;
const dataOf = (reply: Reply): Record<string, unknown> => Object(reply.body['data']);

async function make(client: Client, url: string, body: object): Promise<string> {
  const reply = await client.post(url, body);
  expect(reply.status, `it ${seen(reply)}`).toBe(201);
  return String(dataOf(reply)['id']);
}

describeDialects('DATA-16 what points at a record that is marked as deleted', ({ open, dialect }) => {
  /** A book on a shelf that is deleted afterwards, with a second shelf as its spare, deleted too. */
  async function start(): Promise<{ app: TestApp; admin: Client; book: string; shelf: string; spare: string }> {
    const app = await createTestApp({ modules: [lib], open, tenant: TENANT });
    const admin = await app.actingAs(app.newUser(), ['admin']);
    const shelf = await make(admin, SHELVES, { name: MARK });
    const spare = await make(admin, SHELVES, { name: `${MARK}-spare` });
    const book = await make(admin, BOOKS, { title: 'T', shelfId: shelf, spareId: spare });
    for (const id of [shelf, spare]) expect((await admin.delete(`${SHELVES}/${id}`, 1)).status).toBe(204);
    return { app, admin, book, shelf, spare };
  }

  it('DATA-16 stays in lists, counts and reads, with the ids that it holds', async () => {
    const { app, admin, book, shelf, spare } = await start();
    const list = await admin.get(`${BOOKS}?withTotal=true`);
    expect(list.body['data'], `it ${seen(list)}`).toMatchObject([{ id: book, shelfId: shelf, spareId: spare }]);
    expect(list.body['meta']).toMatchObject({ total: 1 });
    const one = await admin.get(`${BOOKS}/${book}`);
    expect(dataOf(one), `it ${seen(one)}`).toMatchObject({ shelfId: shelf, spareId: spare });
    // The deleted record itself is not there.
    expect((await admin.get(`${SHELVES}/${shelf}`)).status).toBe(404);
    expect((await admin.get(SHELVES)).body['data']).toEqual([]);
    await app.close();
  });

  it('DATA-16 includes nothing of the deleted record, and keeps its id', async () => {
    const { app, admin, book, shelf, spare } = await start();
    for (const url of [`${BOOKS}?include=shelf,spare`, `${BOOKS}/${book}?include=shelf,spare`]) {
      const reply = await admin.get(url);
      expect(reply.status, `it ${seen(reply)}`).toBe(200);
      expect(JSON.stringify(reply.body), `it ${seen(reply)}`).not.toContain(MARK);
      const row = Array.isArray(reply.body['data']) ? Object(reply.body['data'][0]) : dataOf(reply);
      expect(row).toMatchObject({ shelfId: shelf, spareId: spare, shelf: null, spare: null });
    }
    await app.close();
  });

  it('DATA-16 still includes a record that is there', async () => {
    const { app, admin } = await start();
    const shelf = await make(admin, SHELVES, { name: 'Open' });
    const book = await make(admin, BOOKS, { title: 'U', shelfId: shelf });
    const reply = await admin.get(`${BOOKS}/${book}?include=shelf,spare`);
    expect(dataOf(reply), `it ${seen(reply)}`).toMatchObject({ shelf: { id: shelf, name: 'Open' }, spare: null });
    await app.close();
  });

  it('DATA-20 is changed while it keeps its links, and nothing new may point at a deleted record', async () => {
    const { app, admin, book, shelf, spare } = await start();
    const renamed = await admin.patch(`${BOOKS}/${book}`, { title: 'Renamed' }, 1);
    expect(dataOf(renamed), `it ${seen(renamed)}`).toMatchObject({ title: 'Renamed', shelfId: shelf, spareId: spare });
    const made = await admin.post(BOOKS, { title: 'New', shelfId: shelf });
    expect(made.body['code'], `it ${seen(made)}`).toBe('DATA_REFERENCE_NOT_VISIBLE');
    const other = await make(admin, SHELVES, { name: 'Open' });
    const moved = await admin.patch(`${BOOKS}/${book}`, { shelfId: other, spareId: null }, 2);
    expect(dataOf(moved), `it ${seen(moved)}`).toMatchObject({ shelfId: other, spareId: null });
    const back = await admin.patch(`${BOOKS}/${book}`, { shelfId: shelf }, 3);
    expect(back.body['code'], `it ${seen(back)}`).toBe('DATA_REFERENCE_NOT_VISIBLE');
    await app.close();
  });

  it('DATA-16 is itself gone when it is deleted, and only its own tenant reaches it', async () => {
    const { app, admin, book } = await start();
    const stranger = await app.withTenant('01900000-0000-7000-8000-0000000000bb').actingAs(app.newUser(), ['admin']);
    expect((await stranger.get(`${BOOKS}/${book}`)).status).toBe(404);
    expect((await stranger.get(`${BOOKS}?include=shelf`)).body['data']).toEqual([]);
    expect((await admin.delete(`${BOOKS}/${book}`, 1)).status).toBe(204);
    expect((await admin.get(`${BOOKS}/${book}`)).status).toBe(404);
    expect((await admin.get(BOOKS)).body['data']).toEqual([]);
    await app.close();
  });

  // Not on PostgreSQL: there the ORM fails to load the `hasMany` of a tenant record (`column "undefined" does not exist`), with or
  // without a deleted record. The API reads the lines of a record another way.
  it.skipIf(dialect === 'postgres')(
    'DATA-16 still hides what is deleted on the other side, for a record that also points at a deleted one',
    async () => {
      const app = await createTestApp({ modules: [lib], open, tenant: TENANT });
      const admin = await app.actingAs(app.newUser(), ['admin']);
      const shelf = await make(admin, SHELVES, { name: 'Open' });
      const schema = (name: string): OrmSchema => {
        const found = app.schemas.find((candidate) => entityOfSchema(candidate).name === name);
        if (found === undefined) throw new Error(name);
        return found;
      };
      const desk = await runAsTenant(TENANT, () =>
        runInUnitOfWork(app.db, async (em) => {
          const made = em.create(schema('lib.Desk'), { shelf });
          await em.flush();
          const gone = new Date();
          em.create(schema('lib.Note'), { desk: made, deletedAt: gone, deletedToken: uuid7() });
          await em.flush();
          return String(made['id']);
        }),
      );
      expect((await admin.delete(`${SHELVES}/${shelf}`, 1)).status).toBe(204);
      const found = await runAsTenant(TENANT, () =>
        runInUnitOfWork(app.db, async (em) => {
          const row = await em.findOneOrFail(schema('lib.Desk'), { id: desk }, { populate: ['*'] });
          return Number(Reflect.get(Object(Reflect.get(row, 'notes')), 'length'));
        }),
      );
      expect(found).toBe(0);
      await app.close();
    },
  );

  it('DATA-16 holds with no tenant too', async () => {
    const { app, admin } = await start();
    const label = await make(admin, '/api/v1/lib/labels', { text: 'L' });
    const sticker = await make(admin, '/api/v1/lib/stickers', { labelId: label });
    expect((await admin.delete(`/api/v1/lib/labels/${label}`, 1)).status).toBe(204);
    const reply = await admin.get(`/api/v1/lib/stickers/${sticker}?include=label`);
    expect(dataOf(reply), `it ${seen(reply)}`).toMatchObject({ labelId: label, label: null });
    await app.close();
  });
});
