/**
 * BieberKit
 *
 * @file        packages/testing/src/relation-conditions.dialects.test.ts
 * @description Tests that a condition on a relation, and the collection that points back, give the same rows for tenant entities, whose foreign key holds the tenant too, as for global ones: in the ORM, in the filters of the API and in the scopes of roles (DATA-07, DATA-10, DATA-20, AUTHZ-02).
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
import { aggregate, entityOfSchema, runAsTenant, runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import type { OrmSchema } from '@bieberkit/data/orm';
import { createTestApp } from './app.ts';
import type { TestApp } from './app.ts';
import type { Client, Reply } from './client.ts';
import { describeDialects } from './database.ts';
import type { OpenDatabase } from './database.ts';

const TENANT = '01900000-0000-7000-8000-0000000000ba';
const OTHER = '01900000-0000-7000-8000-0000000000bb';

type EntityManager = Parameters<Parameters<typeof runInUnitOfWork>[1]>[0];
type Row = Record<string, unknown>;

/** The desk that the scopes of the roles name. It is set once the desks of a world are made. */
const named = { desk: '' };

const scoped = (when: () => Row) => ({ subject: 'lib.Note', action: 'read' as const, when });

/** A call of a method that the type of the EntityManager of this package does not have: those of a query builder. */
const call = (target: unknown, name: string, ...args: unknown[]): unknown =>
  Reflect.apply(Object(Reflect.get(Object(target), name)), target, args);

function library(tenant: boolean) {
  const Desk: EntityDef<'lib.Desk'> = defineEntity({
    name: 'lib.Desk',
    table: 'lib_desks',
    tenant,
    fields: { id: f.id(), name: f.string({ max: 20 }), notes: f.hasMany((): EntityDef<string> => Note) },
    api: { create: true },
  });
  /** A relation that is always set and one that may be empty. */
  const Note: EntityDef<'lib.Note'> = defineEntity({
    name: 'lib.Note',
    table: 'lib_notes',
    tenant,
    softDelete: true,
    fields: {
      id: f.id(),
      text: f.string({ max: 20 }).index(),
      pages: f.int({ min: 0 }).default(1).aggregatable(),
      desk: f.belongsTo(() => Desk).index(),
      spare: f
        .belongsTo((): EntityDef<string> => Tray)
        .optional()
        .index(),
    },
    permissions: { read: 'lib.note.read' },
    api: { list: true, get: true, create: true },
  });
  const Tray: EntityDef<'lib.Tray'> = defineEntity({
    name: 'lib.Tray',
    table: 'lib_trays',
    tenant,
    fields: { id: f.id(), name: f.string({ max: 20 }) },
    api: { create: true },
  });
  return defineModule({
    name: 'lib',
    entities: [Desk, Note, Tray],
    scopedPermissions: {
      'lib.note.read-eq': scoped(() => ({ desk: named.desk })),
      'lib.note.read-in': scoped(() => ({ desk: { $in: [named.desk] } })),
      'lib.note.read-ne': scoped(() => ({ desk: { $ne: named.desk } })),
      'lib.note.read-nin': scoped(() => ({ desk: { $nin: [named.desk] } })),
    },
  });
}

const sorted = (list: readonly string[]): string[] => list.toSorted((a, b) => a.localeCompare(b));
const textsOf = (rows: readonly unknown[]): string[] =>
  sorted(rows.map((row) => String(Reflect.get(Object(row), 'text'))));
const seen = (reply: Reply): string => `answered ${String(reply.status)} ${JSON.stringify(reply.body)}`;
const idOf = (row: unknown): string => String(Reflect.get(Object(row), 'id'));
/** The texts of the rows of a list, or the whole answer when it is none. */
const listed = (reply: Reply): unknown => {
  const data = reply.body['data'];
  return Array.isArray(data) ? textsOf(data) : seen(reply);
};

function itemsOf(collection: unknown): unknown[] {
  const get: unknown = Reflect.get(Object(collection), 'getItems');
  return typeof get === 'function' ? Reflect.apply(get, collection, []) : [];
}

interface World {
  readonly app: TestApp;
  readonly admin: Client;
  readonly desks: OrmSchema;
  readonly notes: OrmSchema;
  /** Desks `a`, `b` and `empty`, and the tray `t`. Note `a1` is on `a` with the tray, `a2` on `a`, `b1` on `b`; `gone` on `a` is deleted. */
  readonly ids: Readonly<Record<'a' | 'b' | 'empty' | 't', string>>;
  inTenant<T>(run: () => Promise<T>): Promise<T>;
}

async function world(open: OpenDatabase, tenant: boolean): Promise<World> {
  const app = await createTestApp({
    modules: [library(tenant)],
    open,
    tenant: TENANT,
    roles: { eq: ['lib.note.read-eq'], in: ['lib.note.read-in'], ne: ['lib.note.read-ne'], nin: ['lib.note.read-nin'] },
  });
  const admin = await app.actingAs(app.newUser(), ['admin']);
  const make = async (url: string, body: object): Promise<string> => {
    const reply = await admin.post(url, body);
    expect(reply.status, `it ${seen(reply)}`).toBe(201);
    return idOf(reply.body['data']);
  };
  const desk = (name: string): Promise<string> => make('/api/v1/lib/desks', { name });
  const ids = {
    a: await desk('a'),
    b: await desk('b'),
    empty: await desk('empty'),
    t: await make('/api/v1/lib/trays', { name: 't' }),
  };
  named.desk = ids.a;
  const note = (text: string, deskId: string, spareId?: string): Promise<string> =>
    make('/api/v1/lib/notes', { text, deskId, ...(spareId === undefined ? {} : { spareId }) });
  await note('a1', ids.a, ids.t);
  await note('a2', ids.a);
  await note('b1', ids.b);
  const gone = await note('gone', ids.a);
  const schemaOf = (name: string): OrmSchema => {
    const found = app.schemas.find((schema) => entityOfSchema(schema).name === name);
    if (found === undefined) throw new Error(`no ${name}`);
    return found;
  };
  const inTenant = <T>(run: () => Promise<T>): Promise<T> => (tenant ? runAsTenant(TENANT, run) : run());
  const notes = schemaOf('lib.Note');
  await inTenant(() =>
    runInTransaction(app.db, async (em) => {
      const row = await em.findOne(notes, { id: gone });
      Reflect.set(Object(row), 'deletedAt', new Date());
      await em.flush();
    }),
  );
  return { app, admin, desks: schemaOf('lib.Desk'), notes, ids, inTenant };
}

for (const tenant of [true, false]) {
  const kind = tenant ? 'tenant' : 'global';

  describeDialects(`DATA-20 a condition on a relation of a ${kind} entity`, ({ open }) => {
    it('DATA-20 gives the rows that it names, in every way that the ORM writes it', async () => {
      const at = await world(open, tenant);
      const { a, b, t } = at.ids;
      type Shape = readonly [string, (em: EntityManager) => unknown, readonly string[]];
      const shapes: readonly Shape[] = [
        ['an id', () => ({ desk: a }), ['a1', 'a2']],
        ['$eq', () => ({ desk: { $eq: a } }), ['a1', 'a2']],
        ['$ne', () => ({ desk: { $ne: a } }), ['b1']],
        ['$in', () => ({ desk: { $in: [a, b] } }), ['a1', 'a2', 'b1']],
        ['$in of nothing', () => ({ desk: { $in: [] } }), []],
        ['$nin', () => ({ desk: { $nin: [a] } }), ['b1']],
        ['a list of ids', () => ({ desk: [b] }), ['b1']],
        ['the id of the target', () => ({ desk: { id: a } }), ['a1', 'a2']],
        ['a reference', (em) => ({ desk: em.getReference(at.desks, a) }), ['a1', 'a2']],
        ['an entity', async (em) => ({ desk: await em.findOne(at.desks, { id: a }) }), ['a1', 'a2']],
        ['$in of entities', async (em) => ({ desk: { $in: [await em.findOne(at.desks, { id: b })] } }), ['b1']],
        ['inside $or', () => ({ $or: [{ desk: b }, { spare: t }] }), ['a1', 'b1']],
        ['inside $not', () => ({ $not: { desk: a } }), ['b1']],
        ['inside $and', () => ({ $and: [{ desk: a }, { spare: t }] }), ['a1']],
        ['a field of the target', () => ({ desk: { name: 'b' } }), ['b1']],
        ['an empty relation', () => ({ spare: null }), ['a2', 'b1']],
        ['a relation that is set', () => ({ spare: { $ne: null } }), ['a1']],
        ['an optional relation by id', () => ({ spare: t }), ['a1']],
      ];
      const found = await at.inTenant(async () => {
        const out: Record<string, unknown> = {};
        const counts: Record<string, boolean> = {};
        for (const [label, where] of shapes) {
          out[label] = await runInUnitOfWork(at.app.db, async (em) => {
            const condition = Object(await where(em));
            const rows = await em.find(at.notes, condition);
            counts[label] = (await em.count(at.notes, condition)) === rows.length;
            return textsOf(rows);
          }).catch((error: unknown) => String(Reflect.get(Object(error), 'message')));
        }
        return { out, counts };
      });
      expect(found.out).toEqual(Object.fromEntries(shapes.map(([label, , rows]) => [label, sorted(rows)])));
      // A count names the same rows as a find.
      expect(found.counts).toEqual(Object.fromEntries(shapes.map(([label]) => [label, true])));
      await at.app.close();
    });

    it('DATA-20 changes and removes only the rows that it names', async () => {
      const at = await world(open, tenant);
      const { a } = at.ids;
      const all = (): Promise<string[]> =>
        at.inTenant(() => runInUnitOfWork(at.app.db, async (em) => textsOf(await em.find(at.notes, {}))));
      const changed = await at.inTenant(() =>
        runInTransaction(at.app.db, (em) => em.nativeUpdate(at.notes, { desk: { $ne: a } }, { pages: 9 })),
      );
      expect(changed).toBe(1);
      // What is not on `a` is removed. Removing what should stay would be a loss of data that nothing says.
      const removed = await at.inTenant(() =>
        runInTransaction(at.app.db, (em) => em.nativeDelete(at.notes, { desk: { $nin: [a] } })),
      );
      expect(removed).toBe(1);
      expect(await all()).toEqual(['a1', 'a2']);
      await at.app.close();
    });

    it('DATA-20 changes and removes only the rows that it names, in every way that the ORM writes it', async () => {
      const at = await world(open, tenant);
      const { a, b, t } = at.ids;
      // Each condition, and the live notes that it names.
      const cases: readonly (readonly [string, Row, readonly string[]])[] = [
        ['the id of the target', { desk: { id: a } }, ['a1', 'a2']],
        ['not the id of the target', { desk: { id: { $ne: a } } }, ['b1']],
        ['none of the ids', { desk: { id: { $nin: [a] } } }, ['b1']],
        ['none of the ids, said of the relation', { desk: { $nin: [a] } }, ['b1']],
        ['inside $or', { $or: [{ desk: { id: b } }, { spare: { id: t } }] }, ['a1', 'b1']],
        ['inside $not', { $not: { desk: { id: a } } }, ['b1']],
        ['an empty relation', { spare: null }, ['a2', 'b1']],
        ['an empty relation by its id', { spare: { id: null } }, ['a2', 'b1']],
      ];
      for (const [label, where, wanted] of cases) {
        const marked = await at.inTenant(() =>
          runInTransaction(at.app.db, async (em) => {
            await em.nativeUpdate(at.notes, {}, { pages: 1 });
            const count = await em.nativeUpdate(at.notes, Object(where), { pages: 7 });
            return [count, textsOf(await em.find(at.notes, Object({ pages: 7 })))];
          }),
        );
        expect(marked, `an update of ${label}`).toEqual([wanted.length, sorted(wanted)]);
        const left = await at.inTenant(() =>
          runInUnitOfWork(at.app.db, (em) =>
            em
              .transactional(async (inner) => {
                const count = await inner.nativeDelete(at.notes, Object(where));
                const rest = textsOf(await inner.find(at.notes, {}));
                // Nothing of the case stays for the next one.
                throw Object.assign(new Error('rollback'), { result: [count, rest] });
              })
              .catch((error: unknown) => Reflect.get(Object(error), 'result') ?? String(error)),
          ),
        );
        const kept = ['a1', 'a2', 'b1'].filter((text) => !wanted.includes(text));
        expect(left, `a removal of ${label}`).toEqual([wanted.length, kept]);
      }
      await at.app.close();
    });

    it('DATA-20 holds in a query builder', async () => {
      const at = await world(open, tenant);
      const { a, b, t } = at.ids;
      const rows = await at.inTenant(() =>
        runInUnitOfWork(at.app.db, async (em) => {
          const builder = (): unknown => call(call(em, 'createQueryBuilder', at.notes), 'select', '*');
          const one = await call(
            call(call(builder(), 'where', { desk: a }), 'andWhere', { spare: t }),
            'execute',
            'all',
          );
          const copy = call(call(builder(), 'where', { desk: b }), 'clone');
          const two = await call(call(copy, 'orWhere', { spare: t }), 'execute', 'all');
          return [textsOf(Array.isArray(one) ? one : []), textsOf(Array.isArray(two) ? two : [])];
        }),
      );
      expect(rows).toEqual([['a1'], ['a1', 'b1']]);
      const counted = await at.inTenant(() =>
        runInUnitOfWork(at.app.db, (em) => aggregate(em, at.notes, { sum: ['pages'], where: { desk: { $ne: b } } })),
      );
      expect(counted.rows[0]?.sum).toEqual({ pages: 2 });
      await at.app.close();
    });
  });

  describeDialects(`DATA-10 the collection that points back, of a ${kind} entity`, ({ open }) => {
    it('DATA-10 holds the rows that point at the record, for one record, for several and when it is asked for later', async () => {
      const at = await world(open, tenant);
      const { a, b, empty } = at.ids;
      const expected = { a: ['a1', 'a2'], b: ['b1'], empty: [] };
      for (const how of ['populate one', 'populate several', 'init', 'populate after'] as const) {
        const found = await at
          .inTenant(() =>
            runInUnitOfWork(at.app.db, async (em) => {
              const out: Record<string, string[]> = {};
              const load = async (ids: readonly string[]): Promise<Row[]> => {
                const options = how.startsWith('populate ') && how !== 'populate after' ? { populate: ['notes'] } : {};
                return em.find<Row>(at.desks, { id: { $in: [...ids] } }, Object(options));
              };
              const rows =
                how === 'populate one'
                  ? [...(await load([a])), ...(await load([b])), ...(await load([empty]))]
                  : await load([a, b, empty]);
              if (how === 'populate after') await em.populate(rows, Object(['notes']));
              for (const row of rows) {
                if (how === 'init') await Reflect.apply(Reflect.get(Object(row['notes']), 'init'), row['notes'], []);
                const name = String(row['name']);
                out[name] = textsOf(itemsOf(row['notes']));
              }
              return out;
            }),
          )
          .catch((error: unknown) => String(Reflect.get(Object(error), 'message')));
        expect(found, `loaded by ${how}`).toEqual(expected);
      }
      await at.app.close();
    });
  });

  describeDialects(`AUTHZ-02 the API on a relation of a ${kind} entity`, ({ open }) => {
    it('13.1 filters a list by a relation', async () => {
      const at = await world(open, tenant);
      const { a, b, t } = at.ids;
      const cases: readonly (readonly [string, readonly string[]])[] = [
        [`filter[deskId][eq]=${a}`, ['a1', 'a2']],
        [`filter[deskId][ne]=${a}`, ['b1']],
        [`filter[deskId][in]=${a},${b}`, ['a1', 'a2', 'b1']],
        [`filter[spareId][null]=true`, ['a2', 'b1']],
        [`filter[spareId][null]=false`, ['a1']],
        [`filter[spareId][eq]=${t}`, ['a1']],
      ];
      for (const [query, rows] of cases) {
        expect(listed(await at.admin.get(`/api/v1/lib/notes?${query}`)), `the list of ${query}`).toEqual(rows);
      }
      const sum = await at.admin.get(`/api/v1/lib/notes/aggregate?sum=pages&filter[deskId][eq]=${a}`);
      expect(sum.body['data'], `it ${seen(sum)}`).toMatchObject([{ sum: { pages: 2 } }]);
      await at.app.close();
    });

    it('AUTHZ-02 keeps a role to the rows that its condition on a relation names', async () => {
      const at = await world(open, tenant);
      const expected: Readonly<Record<string, readonly string[]>> = {
        eq: ['a1', 'a2'],
        in: ['a1', 'a2'],
        ne: ['b1'],
        nin: ['b1'],
      };
      const everyNote = await at.admin.get('/api/v1/lib/notes');
      const rows = Array.isArray(everyNote.body['data']) ? everyNote.body['data'] : [];
      for (const [role, texts] of Object.entries(expected)) {
        const who = await at.app.actingAs(at.app.newUser(), [role]);
        expect(listed(await who.get('/api/v1/lib/notes')), `the list of ${role}`).toEqual(texts);
        for (const row of rows) {
          const text = String(Reflect.get(Object(row), 'text'));
          const reply = await who.get(`/api/v1/lib/notes/${idOf(row)}`);
          expect(reply.status, `${role} reads ${text}`).toBe(texts.includes(text) ? 200 : 404);
        }
        const sum = await who.get('/api/v1/lib/notes/aggregate?sum=pages');
        expect(sum.body['data'], `the sum of ${role}: it ${seen(sum)}`).toMatchObject([
          { sum: { pages: texts.length } },
        ]);
      }
      await at.app.close();
    });
  });
}

describeDialects('DATA-20 a relation of a tenant entity and another tenant', ({ open, dialect }) => {
  it('DATA-09 gives nothing of another tenant, through a condition or a collection', async () => {
    const at = await world(open, true);
    const { a } = at.ids;
    const found = await runAsTenant(OTHER, () =>
      runInUnitOfWork(at.app.db, async (em) => [
        (await em.find(at.notes, Object({ desk: a }))).length,
        (await em.find(at.notes, Object({ desk: { $nin: [a] } }))).length,
        (await em.find(at.desks, { id: a })).length,
      ]),
    );
    expect(found, `on ${dialect}`).toEqual([0, 0, 0]);
    await at.app.close();
  });

  it('DATA-26 asks the database for no change of its schema: the foreign keys keep the tenant', async () => {
    const at = await world(open, true);
    const changes = await at.app.db.orm.schema.getUpdateSchemaSQL({ wrap: false, safe: true, dropTables: false });
    // The tables of the framework are made by its migrations, so only those of this test are asked about.
    expect(
      changes.split('\n').filter((line) => line.includes('lib_')),
      `on ${dialect}`,
    ).toEqual([]);
    await at.app.close();
  });
});
