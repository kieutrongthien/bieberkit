/**
 * BieberKit
 *
 * @file        tools/upgrade-relations.dialects.test.ts
 * @description Tests of the upgrade of a database that has rows, whose optional relations between tenant entities were made with the delete rule that emptied the tenant: no row is lost on the way, in development or by the migrations of a project (DATA-20, DATA-26, DATA-27).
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

import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { afterAll, describe, expect, inject, it } from 'vitest';
import { authEntities } from '../packages/auth/src/index.ts';
import { defineEntity, f } from '../packages/data/src/index.ts';
import type { EntityDef } from '../packages/data/src/index.ts';
import {
  compileEntities,
  createDatabase,
  entityOfSchema,
  openMigrator,
  runAsTenant,
  runInUnitOfWork,
} from '../packages/data/src/orm/index.ts';
import type { Database, Migrator, OrmSchema } from '../packages/data/src/orm/index.ts';
import { migrate } from '../packages/server/src/migrate.ts';
import { stepsOf } from '../packages/server/src/migrations.ts';
import { transferEntities } from '../packages/transfer/src/index.ts';
import { documentEntities } from '../packages/documents/src/index.ts';

const ROOT = join(import.meta.dirname, '..', 'packages', 'data', '.tmp');
const TENANT = '01900000-0000-7000-8000-0000000000aa';

const Group = defineEntity({
  name: 'up.Group',
  table: 'up_groups',
  tenant: true,
  fields: { id: f.id(), name: f.string({ max: 40 }) },
});
/** What hangs on this table with a cascade is what a careless rebuild of it would delete. */
const Thing: EntityDef<'up.Thing'> = defineEntity({
  name: 'up.Thing',
  table: 'up_things',
  tenant: true,
  fields: {
    id: f.id(),
    code: f.string({ max: 40 }).unique(),
    title: f.string({ max: 40 }).localized(),
    group: f.belongsTo(() => Group).optional(),
    parent: f.belongsTo(() => Thing).optional(),
  },
});
const Part = defineEntity({
  name: 'up.Part',
  table: 'up_parts',
  tenant: true,
  fields: { id: f.id(), thing: f.belongsTo(() => Thing) },
  orm: { properties: { thing: { deleteRule: 'cascade' } } },
});

/** A statement as the database reads it, outside of the filters and the rules of the ORM. */
async function raw(db: Database, statement: string, values: unknown[] = []): Promise<Record<string, unknown>[]> {
  const rows: unknown = await db.orm.em.getConnection().execute(statement, values);
  return Array.isArray(rows) ? rows.map((row: unknown) => ({ ...Object(row) })) : [];
}

const TABLES = ['up_groups', 'up_things', 'up_things_i18n', 'up_parts'];

/** The schemas as they were before the fix: the ORM chose the delete rule of the optional relations, which emptied the key. */
function schemasOf(before: boolean): OrmSchema[] {
  const schemas = compileEntities([Group, Thing, Part]);
  if (!before) return schemas;
  for (const schema of schemas) {
    if (entityOfSchema(schema).name !== 'up.Thing') continue;
    const properties: object = Object(Reflect.get(schema.meta, 'properties'));
    for (const name of ['group', 'parent']) Reflect.deleteProperty(Object(Reflect.get(properties, name)), 'deleteRule');
  }
  return schemas;
}

const env = (url: string, dialect: 'sqlite' | 'postgres') =>
  ({
    DB_CONNECTION: dialect,
    DATABASE_URL: url,
    DATABASE_READ_URLS: [],
    DB_POOL_MAX: dialect === 'sqlite' ? 1 : 5,
  }) as const;

const open = (url: string, dialect: 'sqlite' | 'postgres', schemas: readonly OrmSchema[]): Promise<Database> =>
  createDatabase(env(url, dialect), {
    entities: [...schemas, ...authEntities, ...transferEntities, ...documentEntities],
    audit: 'table',
  });

async function fill(db: Database, schemas: readonly OrmSchema[]): Promise<void> {
  const schema = (name: string): OrmSchema => {
    const found = schemas.find((candidate) => entityOfSchema(candidate).name === name);
    if (found === undefined) throw new Error(name);
    return found;
  };
  await runAsTenant(TENANT, () =>
    runInUnitOfWork(db, async (em) => {
      const group = em.create(schema('up.Group'), { name: 'g' });
      await em.flush();
      const parent = em.create(schema('up.Thing'), { code: 'P', title: 'Parent', group });
      await em.flush();
      const child = em.create(schema('up.Thing'), { code: 'C', title: 'Child', parent });
      await em.flush();
      for (const thing of [parent, child]) em.create(schema('up.Part'), { thing });
      await em.flush();
    }),
  );
  // A translation of each thing, in the table that goes with its row.
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  for (const code of ['P', 'C']) {
    // The tenant and the key are taken from the row itself, in the form the database holds them.
    await raw(
      db,
      `insert into up_things_i18n (id, version, tenant_id, record_id, locale, title, created_at, updated_at)
       select id, 1, tenant_id, id, 'vi', 'Ten', ?, ? from up_things where code = ?`,
      [now, now, code],
    );
  }
}

async function countsOf(db: Database): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const table of TABLES) {
    const found = await raw(db, `select count(*) as n from ${table}`);
    out[table] = Number(found[0]?.['n']);
  }
  return out;
}

const BEFORE = { up_groups: 1, up_things: 2, up_things_i18n: 2, up_parts: 2 };

/** After the upgrade: the target stays while a row points at it, and the links of the rows are as they were. */
async function expectUpgraded(db: Database): Promise<void> {
  expect(await countsOf(db), 'the rows of every table').toEqual(BEFORE);
  const links = await raw(db, 'select count(group_id) as g, count(parent_id) as p from up_things');
  expect([Number(links[0]?.['g']), Number(links[0]?.['p'])], 'the links of the things').toEqual([1, 1]);
  await expect(raw(db, 'delete from up_groups')).rejects.toThrow(/foreign key|violates/i);
  await expect(raw(db, "delete from up_things where code = 'P'")).rejects.toThrow(/foreign key|violates/i);
  expect(await countsOf(db), 'the rows after the refused deletes').toEqual(BEFORE);
}

/** A migration that makes a table again does not run on its own, and the refusal costs no row. */
async function expectRefused(migrator: Migrator, reopen: () => Promise<Database>): Promise<void> {
  await expect(migrator.up()).rejects.toThrow(/drop, rename or narrow/);
  const untouched = await reopen();
  expect(await countsOf(untouched), 'the rows after the refused migration').toEqual(BEFORE);
  await untouched.close();
}

const urls = inject('dialectUrls');
const DIALECTS = ['sqlite', 'postgres'] as const;

describe.each(DIALECTS)('DATA-26 the upgrade of a database with rows, on %s', (dialect) => {
  const serverUrl = dialect === 'sqlite' ? '' : urls[dialect];
  const missing = dialect !== 'sqlite' && serverUrl === '';
  const cleanups: (() => Promise<void>)[] = [];
  afterAll(async () => {
    for (const cleanup of cleanups.toReversed()) await cleanup();
  });

  async function emptyDatabase(): Promise<string> {
    if (dialect === 'sqlite') {
      const folder = mkdtempSync(join(tmpdir(), 'bk-upgrade-'));
      cleanups.push(async () => rmSync(folder, { recursive: true, force: true }));
      return join(folder, 'app.db');
    }
    const name = `bk_upgrade_${randomBytes(6).toString('hex')}`;
    const admin = await createDatabase(env(serverUrl, 'postgres'), { entities: [] });
    await admin.orm.em.getConnection().execute(`create database "${name}"`);
    cleanups.push(async () => {
      await admin.orm.em.getConnection().execute(`drop database "${name}" with (force)`);
      await admin.close();
    });
    const url = new URL(serverUrl);
    url.pathname = `/${name}`;
    return url.toString();
  }

  it.skipIf(missing)(
    'DATA-27 in development, where the server brings the tables up to date as it starts',
    async () => {
      const url = await emptyDatabase();
      const settings = { APP_ENV: 'development', QUEUE_DRIVER: 'sync' } as const;
      const old = schemasOf(true);
      const before = await open(url, dialect, old);
      await migrate(before, settings);
      await fill(before, old);
      expect(await countsOf(before)).toEqual(BEFORE);
      await before.close();
      const after = await open(url, dialect, schemasOf(false));
      await migrate(after, settings);
      await expectUpgraded(after);
      // The next starts have nothing left to change in the tables of the entities, and no row goes.
      const left = await after.orm.schema.getUpdateSchemaSQL({ safe: true, dropTables: false });
      expect(left.split(';').filter((text) => text.includes('up_'))).toEqual([]);
      await migrate(after, settings);
      await expectUpgraded(after);
      await after.close();
    },
    60_000,
  );

  it.skipIf(missing)(
    'DATA-27 by the migrations of a project, as the migrate role runs them',
    async () => {
      const url = await emptyDatabase();
      mkdirSync(ROOT, { recursive: true });
      const directory = mkdtempSync(join(ROOT, 'upgrade-'));
      cleanups.push(async () => rmSync(directory, { recursive: true, force: true }));
      const migrator = (schemas: readonly OrmSchema[]) =>
        openMigrator(
          { DB_CONNECTION: dialect, MIGRATE_DATABASE_URL: url, DB_POOL_MAX: 1 },
          { entities: schemas, directory },
        );
      const old = schemasOf(true);
      const first = await migrator(old);
      const { steps, order } = stepsOf({ QUEUE_DRIVER: 'sync' }, [], []);
      await first.runPluginSteps(steps, { pluginOrder: order });
      await first.make('first');
      await first.up();
      await first.close();
      const before = await open(url, dialect, old);
      await fill(before, old);
      await before.close();

      const second = await migrator(schemasOf(false));
      const made = await second.make('keeps-the-target');
      expect(made, 'a migration for the new delete rule').not.toBeNull();
      // SQLite cannot change a key in place: the table is made again, and the migrator asks to be told so (DATA-27).
      const asked = dialect === 'sqlite' ? ['drop-table', 'rename'] : [];
      expect(made?.destructive.map((found) => found.kind)).toEqual(asked);
      if (asked.length > 0) await expectRefused(second, () => open(url, dialect, old));
      await second.up({ allowDestructive: asked.length > 0 });
      // Nothing is left to make.
      expect(await second.make('again')).toBeNull();
      await second.close();
      const after = await open(url, dialect, schemasOf(false));
      await expectUpgraded(after);
      await after.close();
    },
    60_000,
  );
});
