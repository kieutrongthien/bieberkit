/**
 * BieberKit
 *
 * @file        packages/data/src/orm/sqlite-schema.test.ts
 * @description Tests of how the schema of a SQLite database is read back: a foreign key of several columns is one key, so a schema that has not changed has nothing to update and no table is rebuilt (DATA-20, DATA-27).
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

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { defineEntity, f } from '../index.ts';
import type { EntityDef } from '../index.ts';
import { compileEntities } from './compile.ts';
import { createDatabase } from './connect.ts';
import type { Database } from './connect.ts';

const Group = defineEntity({
  name: 'fk.Group',
  table: 'fk_groups',
  tenant: true,
  fields: { id: f.id(), name: f.string({ max: 40 }) },
});
/** Two keys that share the column of the tenant, a translation table and a table that goes with its row. */
const Thing: EntityDef<'fk.Thing'> = defineEntity({
  name: 'fk.Thing',
  table: 'fk_things',
  tenant: true,
  fields: {
    id: f.id(),
    title: f.string({ max: 40 }).localized(),
    group: f.belongsTo(() => Group).optional(),
    parent: f.belongsTo(() => Thing).optional(),
  },
});
const Part = defineEntity({
  name: 'fk.Part',
  table: 'fk_parts',
  tenant: true,
  fields: { id: f.id(), thing: f.belongsTo(() => Thing) },
  orm: { properties: { thing: { deleteRule: 'cascade' } } },
});

let folder: string;
beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), 'bk-sqlite-schema-'));
});
afterAll(() => rmSync(folder, { recursive: true, force: true }));

const open = (file: string, entities = compileEntities([Group, Thing, Part])): Promise<Database> =>
  createDatabase(
    { DB_CONNECTION: 'sqlite', DATABASE_URL: join(folder, file), DATABASE_READ_URLS: [], DB_POOL_MAX: 1 },
    { entities },
  );

/** What the ORM would still change in the tables of these entities. */
async function pending(db: Database): Promise<string[]> {
  const text = await db.orm.schema.getUpdateSchemaSQL({ safe: true, dropTables: false });
  return text
    .split(';')
    .map((part) => part.trim())
    .filter((part) => /\bfk_/.test(part));
}

async function create(db: Database): Promise<void> {
  const text = await db.orm.schema.getUpdateSchemaSQL({ safe: true, dropTables: false });
  for (const part of text.split(';').map((statement) => statement.trim())) {
    if (part !== '') await db.orm.em.getConnection().execute(part);
  }
}

describe('DATA-27 the schema of a SQLite database, read back', () => {
  it('has nothing to update when no entity has changed', async () => {
    const db = await open('same.db');
    await create(db);
    expect(await pending(db)).toEqual([]);
    await db.close();
  });

  it('still shows a change of the delete rule of a key of two columns, for that table only', async () => {
    const first = await open('rule.db');
    await create(first);
    await first.close();
    const schemas = compileEntities([Group, Thing, Part]);
    for (const schema of schemas) {
      const thing: unknown = Reflect.get(Object(Reflect.get(schema.meta, 'properties')), 'thing');
      if (typeof thing === 'object' && thing !== null) Reflect.set(thing, 'deleteRule', 'no action');
    }
    const second = await open('rule.db', schemas);
    const rebuilt = (await pending(second)).flatMap(
      (statement) => /^create table `(\w+)__temp_alter`/.exec(statement)?.[1] ?? [],
    );
    expect(rebuilt).toEqual(['fk_parts']);
    await second.close();
  });
});
