/**
 * BieberKit
 *
 * @file        packages/testing/src/relation-access.dialects.test.ts
 * @description Tests that a relation shows and changes no more than a direct call does: `include` and the inline lines of a record ask for the permission, the rows and the fields of the entity that they reach (AUTHZ-02, AUTHZ-03, AUTHZ-04, MOD-09).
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

/* oxlint-disable vitest/no-conditional-tests, vitest/expect-expect, vitest/no-disabled-tests -- `describeDialects` is a helper that registers suites: which suites there are depends on the servers that the run has, and a dialect without one is a skipped suite on purpose. */

import { expect, it } from 'vitest';
import { defineModule } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';
import { registerMeta } from '@bieberkit/http';
import { createTestApp } from './app.ts';
import type { TestApp } from './app.ts';
import type { Client, Reply } from './client.ts';
import { describeDialects } from './database.ts';
import type { OpenDatabase } from './database.ts';

const TENANT = '01900000-0000-7000-8000-0000000000ac';
/** A text that only a masked field holds, so that finding it in an answer is a leak. */
const COST = 'zz-cost-of-the-shelf';
const SECRET = 'zz-secret-of-the-line';

const Shelf: EntityDef<'lib.Shelf'> = defineEntity({
  name: 'lib.Shelf',
  table: 'lib_shelves',
  tenant: true,
  fields: {
    id: f.id(),
    name: f.string({ max: 40 }),
    room: f.string({ max: 20 }).index(),
    cost: f.string({ max: 40 }).optional(),
  },
  permissions: { read: 'lib.shelf.read', fields: { cost: { read: 'lib.shelf.cost', update: 'lib.shelf.cost' } } },
  api: { list: true, get: true, create: true },
});

const Note: EntityDef<'lib.Note'> = defineEntity({
  name: 'lib.Note',
  table: 'lib_notes',
  tenant: true,
  fields: {
    id: f.id(),
    book: f.belongsTo((): EntityDef<string> => Book),
    kind: f.oneOf(['open', 'closed']).default('open').index(),
    text: f.string({ max: 40 }),
    secret: f.string({ max: 40 }).optional(),
  },
  permissions: {
    read: 'lib.note.read',
    create: 'lib.note.create',
    update: 'lib.note.update',
    delete: 'lib.note.delete',
    fields: { secret: { read: 'lib.note.secret', update: 'lib.note.secret-write' } },
  },
});

const Book: EntityDef<'lib.Book'> = defineEntity({
  name: 'lib.Book',
  table: 'lib_books',
  tenant: true,
  fields: {
    id: f.id(),
    title: f.string({ max: 40 }),
    shelf: f.belongsTo(() => Shelf),
    notes: f.hasMany(() => Note).inline(),
  },
  permissions: { read: 'lib.book.read', create: 'lib.book.create', update: 'lib.book.update' },
  api: { list: true, get: true, create: true, update: true },
});

const openNotes = (action: 'read' | 'create' | 'update' | 'delete') => ({
  subject: 'lib.Note',
  action,
  when: () => ({ kind: 'open' }),
});

const lib = defineModule({
  name: 'lib',
  entities: [Shelf, Book, Note],
  scopedPermissions: {
    'lib.shelf.read-front': { subject: 'lib.Shelf', action: 'read', when: () => ({ room: 'front' }) },
    'lib.note.read-open': openNotes('read'),
    'lib.note.create-open': openNotes('create'),
    'lib.note.update-open': openNotes('update'),
    'lib.note.delete-open': openNotes('delete'),
  },
});

const BOOK = ['lib.book.read', 'lib.book.create', 'lib.book.update'];
const LINES = ['lib.note.read', 'lib.note.create', 'lib.note.update', 'lib.note.delete'];

const ROLES: Readonly<Record<string, readonly string[]>> = {
  books: ['lib.book.read'],
  front: ['lib.book.read', 'lib.shelf.read-front'],
  shelves: ['lib.book.read', 'lib.shelf.read'],
  treasurer: ['lib.book.read', 'lib.shelf.read', 'lib.shelf.cost'],
  /** Writes books, and knows nothing of their lines. */
  clerk: BOOK,
  /** Writes books and lines, and may neither read nor write the secret of a line. */
  editor: [...BOOK, ...LINES],
  reader: [...BOOK, ...LINES, 'lib.note.secret'],
  keeper: [...BOOK, ...LINES, 'lib.note.secret', 'lib.note.secret-write'],
  /** Sees and changes the open lines only. */
  opener: [...BOOK, 'lib.note.read-open', 'lib.note.create-open', 'lib.note.update-open', 'lib.note.delete-open'],
  /** Sees every line and changes the open ones only. */
  watcher: [...BOOK, 'lib.note.read', 'lib.note.create-open', 'lib.note.update-open'],
  /** Changes books that it cannot read. */
  writer: ['lib.book.update', ...LINES],
  /** Adds lines that it cannot read. */
  adder: [...BOOK, 'lib.note.create'],
};

const BOOKS = '/api/v1/lib/books';
const SHELVES = '/api/v1/lib/shelves';

const seen = (reply: Reply): string => `answered ${String(reply.status)} ${JSON.stringify(reply.body)}`;
const dataOf = (reply: Reply): Record<string, unknown> => Object(reply.body['data']);
const rowsOf = (reply: Reply): Record<string, unknown>[] =>
  Array.isArray(reply.body['data']) ? reply.body['data'].map((row: unknown) => Object(row)) : [];
const linesOf = (row: Record<string, unknown>): Record<string, unknown>[] | undefined => {
  const notes = row['notes'];
  return Array.isArray(notes) ? notes.map((line: unknown) => Object(line)) : undefined;
};
const textsOf = (row: Record<string, unknown>): string[] =>
  (linesOf(row) ?? []).map((line) => String(line['text'])).toSorted((a, b) => a.localeCompare(b));

async function made(client: Client, url: string, body: object): Promise<Record<string, unknown>> {
  const reply = await client.post(url, body);
  expect(reply.status, `it ${seen(reply)}`).toBe(201);
  return dataOf(reply);
}

interface World {
  readonly app: TestApp;
  readonly admin: Client;
  as(role: string): Promise<Client>;
  /** A book on the shelf of the back room, with an open and a closed line, each with a secret. */
  readonly book: string;
  readonly front: string;
  readonly back: string;
  readonly open: string;
  readonly closed: string;
  /** The book as the administrator reads it now. */
  stored(): Promise<Record<string, unknown>>;
}

async function world(open: OpenDatabase): Promise<World> {
  const app = await createTestApp({ modules: [lib], open, tenant: TENANT, roles: ROLES });
  registerMeta(app.server, app.entities);
  const admin = await app.actingAs(app.newUser(), ['admin']);
  const front = String((await made(admin, SHELVES, { name: 'front-shelf', room: 'front', cost: COST }))['id']);
  const back = String((await made(admin, SHELVES, { name: 'back-shelf', room: 'back', cost: COST }))['id']);
  await made(admin, BOOKS, { title: 'on the front', shelfId: front });
  const row = await made(admin, BOOKS, {
    title: 'on the back',
    shelfId: back,
    notes: [
      { text: 'first', kind: 'open', secret: SECRET },
      { text: 'second', kind: 'closed', secret: SECRET },
    ],
  });
  const book = String(row['id']);
  const lineOf = (text: string): string => String(linesOf(row)?.find((line) => line['text'] === text)?.['id']);
  return {
    app,
    admin,
    as: (role) => app.actingAs(app.newUser(), [role]),
    book,
    front,
    back,
    open: lineOf('first'),
    closed: lineOf('second'),
    stored: async () => dataOf(await admin.get(`${BOOKS}/${book}`)),
  };
}

const version = (row: Record<string, unknown>): number => Number(row['version']);

describeDialects('what is reached through a relation', ({ open }) => {
  it('AUTHZ-04 include of an entity that the caller may not read is refused, as a direct read of it is', async () => {
    const at = await world(open);
    const who = await at.as('books');
    expect((await who.get(`${SHELVES}/${at.back}`)).status).toBe(403);
    for (const url of [
      `${BOOKS}?include=shelf`,
      `${BOOKS}/${at.book}?include=shelf`,
      `${BOOKS}?include=shelf&fields=title`,
      // Refused also when there is no row to include.
      `${BOOKS}?include=shelf&filter[id][eq]=00000000-0000-0000-0000-000000000000`,
    ]) {
      const reply = await who.get(url);
      expect([reply.status, reply.body['code']], `${url} ${seen(reply)}`).toEqual([403, 'AUTHZ_DENIED']);
    }
    expect((await who.get(BOOKS)).status).toBe(200);
    await at.app.close();
  });

  it('AUTHZ-02 include gives nothing of a row outside the rows that the caller may read, and keeps its id', async () => {
    const at = await world(open);
    const who = await at.as('front');
    expect((await who.get(`${SHELVES}/${at.back}`)).status).toBe(404);
    const list = await who.get(`${BOOKS}?include=shelf`);
    const byShelf = new Map(rowsOf(list).map((row) => [String(row['shelfId']), row['shelf']]));
    expect(byShelf.get(at.front), `it ${seen(list)}`).toMatchObject({ id: at.front, name: 'front-shelf' });
    expect(byShelf.get(at.back), `it ${seen(list)}`).toBeNull();
    const one = await who.get(`${BOOKS}/${at.book}?include=shelf`);
    expect(dataOf(one), `it ${seen(one)}`).toMatchObject({ shelfId: at.back, shelf: null });
    expect(JSON.stringify([list.body, one.body])).not.toContain('back-shelf');
    await at.app.close();
  });

  it('AUTHZ-03 include leaves out a masked field of the entity that it reaches', async () => {
    const at = await world(open);
    const who = await at.as('shelves');
    for (const url of [`${BOOKS}?include=shelf`, `${BOOKS}/${at.book}?include=shelf`]) {
      const reply = await who.get(url);
      expect(reply.status, `it ${seen(reply)}`).toBe(200);
      expect(JSON.stringify(reply.body), `the answer of ${url}`).toContain('back-shelf');
      expect(JSON.stringify(reply.body), `the answer of ${url}`).not.toContain(COST);
    }
    const paid = await (await at.as('treasurer')).get(`${BOOKS}/${at.book}?include=shelf`);
    expect(dataOf(paid)['shelf'], `it ${seen(paid)}`).toMatchObject({ cost: COST });
    await at.app.close();
  });

  it('AUTHZ-07 an API key includes only what its own grants may read', async () => {
    const at = await world(open);
    const who = await at.as('treasurer');
    const without = await who.get(`${BOOKS}?include=shelf`, { 'x-test-grants': 'lib.book.read' });
    expect(without.status, `it ${seen(without)}`).toBe(403);
    const granted = await who.get(`${BOOKS}?include=shelf`, { 'x-test-grants': 'lib.book.read,lib.shelf.read' });
    expect(granted.status, `it ${seen(granted)}`).toBe(200);
    expect(JSON.stringify(granted.body)).not.toContain(COST);
    await at.app.close();
  });
});

describeDialects('MOD-09 the lines of a record and the permissions of their entity', ({ open }) => {
  it('MOD-09 a caller who may not read the lines is answered without them, after a read and after a write', async () => {
    const at = await world(open);
    const clerk = await at.as('clerk');
    const read = await clerk.get(`${BOOKS}/${at.book}`);
    expect(read.status, `it ${seen(read)}`).toBe(200);
    // No key at all: an empty list sent back would be the removal of every line.
    expect(Object.keys(dataOf(read))).not.toContain('notes');
    const changed = await clerk.patch(`${BOOKS}/${at.book}`, { title: 'renamed' }, version(dataOf(read)));
    expect(changed.status, `it ${seen(changed)}`).toBe(200);
    expect(Object.keys(dataOf(changed))).not.toContain('notes');
    const created = await made(clerk, BOOKS, { title: 'new', shelfId: at.front });
    expect(Object.keys(created)).not.toContain('notes');
    expect(textsOf(await at.stored())).toEqual(['first', 'second']);
    await at.app.close();
  });

  it('MOD-09 a write is answered without the lines to a caller who may not read the record', async () => {
    const at = await world(open);
    const writer = await at.as('writer');
    const reply = await writer.patch(`${BOOKS}/${at.book}`, { title: 'renamed' }, version(await at.stored()));
    expect(reply.status, `it ${seen(reply)}`).toBe(200);
    expect(Object.keys(dataOf(reply)).toSorted((a, b) => a.localeCompare(b))).toEqual(['id', 'version']);
    await at.app.close();
  });

  it('AUTHZ-03 a masked field of a line is not answered to a caller who may not read it', async () => {
    const at = await world(open);
    const editor = await at.as('editor');
    const read = await editor.get(`${BOOKS}/${at.book}`);
    expect(textsOf(dataOf(read)), `it ${seen(read)}`).toEqual(['first', 'second']);
    expect(JSON.stringify(read.body)).not.toContain(SECRET);
    const changed = await editor.patch(`${BOOKS}/${at.book}`, { title: 'renamed' }, version(dataOf(read)));
    expect(JSON.stringify(changed.body)).not.toContain(SECRET);
    const control = await (await at.as('reader')).get(`${BOOKS}/${at.book}`);
    expect(JSON.stringify(control.body)).toContain(SECRET);
    await at.app.close();
  });

  it('AUTHZ-02 only the lines in the rows that the caller may read are answered', async () => {
    const at = await world(open);
    const read = await (await at.as('opener')).get(`${BOOKS}/${at.book}`);
    expect(textsOf(dataOf(read)), `it ${seen(read)}`).toEqual(['first']);
    await at.app.close();
  });

  it('AUTHZ-03 a masked field of a line is not written by a caller who may not write it', async () => {
    const at = await world(open);
    for (const role of ['editor', 'reader']) {
      const who = await at.as(role);
      const before = await at.stored();
      const changed = await who.patch(
        `${BOOKS}/${at.book}`,
        {
          notes: [
            { id: at.open, text: 'first', secret: 'overwritten' },
            { id: at.closed, text: 'second' },
          ],
        },
        version(before),
      );
      expect([changed.status, changed.body['code']], `as ${role} it ${seen(changed)}`).toEqual([
        403,
        'AUTHZ_FIELD_FORBIDDEN',
      ]);
      const created = await who.post(BOOKS, { title: 'x', shelfId: at.front, notes: [{ text: 'n', secret: 's' }] });
      expect([created.status, created.body['code']], `as ${role} it ${seen(created)}`).toEqual([
        403,
        'AUTHZ_FIELD_FORBIDDEN',
      ]);
      expect(await at.stored()).toEqual(before);
    }
    expect(rowsOf(await at.admin.get(BOOKS))).toHaveLength(2);
    const keeper = await at.as('keeper');
    const ok = await keeper.patch(
      `${BOOKS}/${at.book}`,
      {
        notes: [
          { id: at.open, text: 'first', secret: 'renewed' },
          { id: at.closed, text: 'second' },
        ],
      },
      version(await at.stored()),
    );
    expect(ok.status, `it ${seen(ok)}`).toBe(200);
    expect(JSON.stringify(await at.stored())).toContain('renewed');
    await at.app.close();
  });

  it('AUTHZ-03 a save that leaves the masked field out keeps what the line holds', async () => {
    const at = await world(open);
    const editor = await at.as('editor');
    const reply = await editor.patch(
      `${BOOKS}/${at.book}`,
      {
        notes: [
          { id: at.open, text: 'first, changed' },
          { id: at.closed, text: 'second' },
        ],
      },
      version(await at.stored()),
    );
    expect(reply.status, `it ${seen(reply)}`).toBe(200);
    expect(linesOf(await at.stored())?.map((line) => line['secret'])).toEqual([SECRET, SECRET]);
    await at.app.close();
  });

  it('AUTHZ-02 a save does not remove or change the lines that the caller cannot see', async () => {
    const at = await world(open);
    const opener = await at.as('opener');
    const hidden = await opener.patch(
      `${BOOKS}/${at.book}`,
      { notes: [{ id: at.closed, text: 'taken' }] },
      version(await at.stored()),
    );
    expect([hidden.status, hidden.body['code']], `it ${seen(hidden)}`).toEqual([400, 'HTTP_VALIDATION_FAILED']);
    expect(textsOf(await at.stored())).toEqual(['first', 'second']);
    // An empty list removes what the caller sees, and nothing else.
    const emptied = await opener.patch(`${BOOKS}/${at.book}`, { notes: [] }, version(await at.stored()));
    expect(emptied.status, `it ${seen(emptied)}`).toBe(200);
    expect(textsOf(await at.stored())).toEqual(['second']);
    await at.app.close();
  });

  it('AUTHZ-02 a line is not made or moved outside the rows that the caller may write', async () => {
    const at = await world(open);
    const opener = await at.as('opener');
    for (const notes of [
      [{ id: at.open, text: 'first', kind: 'closed' }],
      [
        { id: at.open, text: 'first' },
        { text: 'new', kind: 'closed' },
      ],
    ]) {
      const reply = await opener.patch(`${BOOKS}/${at.book}`, { notes }, version(await at.stored()));
      expect([reply.status, reply.body['code']], `it ${seen(reply)}`).toEqual([403, 'AUTHZ_DENIED']);
    }
    expect(textsOf(await at.stored())).toEqual(['first', 'second']);
    await at.app.close();
  });

  it('AUTHZ-02 a line that a save sends as it is needs no right to change it, and a changed one does', async () => {
    const at = await world(open);
    const watcher = await at.as('watcher');
    const kept = { id: at.closed, text: 'second', kind: 'closed' };
    const ok = await watcher.patch(
      `${BOOKS}/${at.book}`,
      { notes: [{ id: at.open, text: 'first, changed', kind: 'open' }, kept] },
      version(await at.stored()),
    );
    expect(ok.status, `it ${seen(ok)}`).toBe(200);
    const refused = await watcher.patch(
      `${BOOKS}/${at.book}`,
      {
        notes: [
          { id: at.open, text: 'first, changed' },
          { ...kept, text: 'taken' },
        ],
      },
      version(await at.stored()),
    );
    expect([refused.status, refused.body['code']], `it ${seen(refused)}`).toEqual([403, 'AUTHZ_DENIED']);
    expect(textsOf(await at.stored())).toEqual(['first, changed', 'second']);
    await at.app.close();
  });

  it('AUTHZ-02 a caller who may only add lines adds them, and the ones that it cannot read stay', async () => {
    const at = await world(open);
    const adder = await at.as('adder');
    const reply = await adder.patch(`${BOOKS}/${at.book}`, { notes: [{ text: 'third' }] }, version(await at.stored()));
    expect(reply.status, `it ${seen(reply)}`).toBe(200);
    expect(Object.keys(dataOf(reply))).not.toContain('notes');
    expect(textsOf(await at.stored())).toEqual(['first', 'second', 'third']);
    await at.app.close();
  });
});

/** The entity of the books as `_meta` gives it to a role. */
async function metaOf(at: World, role: string): Promise<Record<string, unknown>> {
  const reply = await (await at.as(role)).get('/api/v1/_meta');
  const entities: unknown = reply.body['entities'];
  const found = (Array.isArray(entities) ? entities : []).find(
    (entity: unknown) => Reflect.get(Object(entity), 'name') === 'lib.Book',
  );
  return Object(found);
}
const fieldOf = (list: unknown, key: string): Record<string, unknown> | undefined =>
  (Array.isArray(list) ? list : []).map((field: unknown) => Object(field)).find((field) => field.key === key);

describeDialects('META-03 what the metadata says of a relation and of the lines', ({ open }) => {
  it('META-03 says which relation the caller may not read, so that the admin does not ask for it', async () => {
    const at = await world(open);
    expect(fieldOf((await metaOf(at, 'books'))['fields'], 'shelfId')?.['target']).toMatchObject({ readable: false });
    expect(fieldOf((await metaOf(at, 'shelves'))['fields'], 'shelfId')?.['target']).not.toHaveProperty('readable');
    expect(fieldOf((await metaOf(at, 'front'))['fields'], 'shelfId')?.['target']).not.toHaveProperty('readable');
    await at.app.close();
  });

  it('META-03 leaves out the lines and the fields of a line that the caller may not read', async () => {
    const at = await world(open);
    const linesFor = async (role: string): Promise<Record<string, unknown>[]> => {
      const inline = (await metaOf(at, role))['inline'];
      return Array.isArray(inline) ? inline.map((one: unknown) => Object(one)) : [];
    };
    expect(await linesFor('clerk')).toEqual([]);
    expect(await linesFor('adder')).toEqual([]);
    const [editor] = await linesFor('editor');
    expect(fieldOf(editor?.['fields'], 'secret')).toBeUndefined();
    expect(editor?.['form']).not.toContain('secret');
    const [reader] = await linesFor('reader');
    expect(fieldOf(reader?.['fields'], 'secret')).toMatchObject({ readOnly: true });
    expect(reader?.['form']).not.toContain('secret');
    const [keeper] = await linesFor('keeper');
    expect(fieldOf(keeper?.['fields'], 'secret')).toMatchObject({ readOnly: false });
    expect(keeper?.['form']).toContain('secret');
    await at.app.close();
  });
});
