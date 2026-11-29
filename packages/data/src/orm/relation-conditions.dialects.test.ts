/**
 * BieberKit
 *
 * @file        packages/data/src/orm/relation-conditions.dialects.test.ts
 * @description Tests that writing a condition on a relation of a tenant entity again keeps every other part of the condition, such as one written as SQL, whose key is a symbol (DATA-20).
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

/* oxlint-disable vitest/no-conditional-tests, vitest/no-disabled-tests -- `describeDialects` is a helper that registers suites: which suites there are depends on the servers that the run has, and a dialect without one is a skipped suite on purpose. */

import { raw } from '@mikro-orm/core';
import { expect, it } from 'vitest';
import { defineEntity } from '../schema/define-entity.ts';
import type { EntityDef } from '../schema/define-entity.ts';
import { f } from '../schema/fields.ts';
import { describeDialects } from '../testing/dialects.ts';
import { compileEntities } from './compile.ts';
import type { OrmSchema } from './compile.ts';
import type { Database } from './connect.ts';
import { runAsTenant } from './tenant.ts';
import { runInTransaction, runInUnitOfWork } from './connect.ts';

const TENANT = '01900000-0000-7000-8000-0000000000bc';

const Desk: EntityDef<'lib.Desk'> = defineEntity({
  name: 'lib.Desk',
  table: 'lib_desks',
  tenant: true,
  fields: { id: f.id(), name: f.string({ max: 20 }) },
});
const Note: EntityDef<'lib.Note'> = defineEntity({
  name: 'lib.Note',
  table: 'lib_notes',
  tenant: true,
  fields: { id: f.id(), text: f.string({ max: 20 }), desk: f.belongsTo(() => Desk) },
});

const textsOf = (rows: readonly unknown[]): string[] =>
  rows.map((row) => String(Reflect.get(Object(row), 'text'))).toSorted((a, b) => a.localeCompare(b));

async function seeded(db: Database, desks: OrmSchema, notes: OrmSchema): Promise<string> {
  return runInTransaction(db, async (em) => {
    const [a, b] = ['a', 'b'].map((name) => em.create(desks, { name }));
    if (a === undefined || b === undefined) throw new Error('two desks');
    for (const [text, desk] of [
      ['a1', a],
      ['a2', a],
      ['b1', b],
    ] as const)
      em.create(notes, { text, desk });
    await em.flush();
    return String(Reflect.get(a, 'id'));
  });
}

describeDialects('DATA-20 a condition that is written again', ({ open }) => {
  it('DATA-20 keeps every other part, so that it names no more rows than it says', async () => {
    const [desks, notes] = compileEntities([Desk, Note]);
    if (desks === undefined || notes === undefined) throw new Error('two schemas');
    const db = await open([desks, notes]);
    await runAsTenant(TENANT, async () => {
      const a = await seeded(db, desks, notes);
      // A key of raw SQL is used once, so each condition is made when it is run.
      const conditions: readonly (() => object)[] = [
        () => ({ [raw('lower(text)')]: 'a1' }),
        () => ({ desk: a, [raw('lower(text)')]: 'a1' }),
        () => ({ $and: [{ desk: a }, { [raw('lower(text)')]: 'a1' }] }),
        () => ({ desk: { name: 'a' }, text: 'a1' }),
      ];
      for (const [index, condition] of conditions.entries()) {
        const found = await runInUnitOfWork(db, async (em) => textsOf(await em.find(notes, condition())));
        expect(found, `condition ${String(index)}`).toEqual(['a1']);
      }
      const removed = await runInTransaction(db, (em) =>
        em.nativeDelete(notes, { desk: a, [raw('lower(text)')]: 'a2' }),
      );
      expect(removed).toBe(1);
      expect(await runInUnitOfWork(db, async (em) => textsOf(await em.find(notes, {})))).toEqual(['a1', 'b1']);
    });
  });
});
