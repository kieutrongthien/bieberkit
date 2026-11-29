/**
 * BieberKit
 *
 * @file        packages/testing/src/has-one.dialects.test.ts
 * @description Tests that a `hasOne`, with the unique `belongsTo` that points back, starts on every dialect, changes nothing in the database, and is read from both sides (DATA-10, DATA-20, DATA-26).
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
import { compileEntities, entityOfSchema, runAsTenant, runInUnitOfWork } from '@bieberkit/data/orm';
import type { OrmSchema } from '@bieberkit/data/orm';
import { createTestApp } from './app.ts';
import type { Client, Reply } from './client.ts';
import { describeDialects } from './database.ts';
import type { OpenDatabase } from './database.ts';

const TENANT = '01900000-0000-7000-8000-0000000000bd';

/** An account that has at most one profile. `declared` leaves the `hasOne` out, for what the database is without it. */
function entities(tenant: boolean, declared = true): readonly EntityDef<string>[] {
  const Account: EntityDef<'acc.Account'> = defineEntity({
    name: 'acc.Account',
    table: 'acc_accounts',
    tenant,
    softDelete: true,
    fields: {
      id: f.id(),
      name: f.string({ max: 20 }),
      ...(declared ? { profile: f.hasOne((): EntityDef<string> => Profile) } : {}),
    },
    api: { list: true, get: true, create: true },
  });
  const Profile: EntityDef<'acc.Profile'> = defineEntity({
    name: 'acc.Profile',
    table: 'acc_profiles',
    tenant,
    softDelete: true,
    fields: { id: f.id(), nick: f.string({ max: 20 }), account: f.belongsTo(() => Account).unique() },
    api: { list: true, get: true, create: true, delete: true },
  });
  return [Account, Profile];
}

/** The statements that make the tables of the entities, with or without the `hasOne`. */
async function createSql(open: OpenDatabase, tenant: boolean, declared: boolean): Promise<string> {
  const db = await open(compileEntities(entities(tenant, declared)));
  const made = await db.orm.schema.getCreateSchemaSQL({ wrap: false });
  await db.close();
  return made;
}

const seen = (reply: Reply): string => `answered ${String(reply.status)} ${JSON.stringify(reply.body)}`;
const dataOf = (reply: Reply): Record<string, unknown> => Object(reply.body['data']);

async function make(client: Client, url: string, body: object): Promise<string> {
  const reply = await client.post(url, body);
  expect(reply.status, `it ${seen(reply)}`).toBe(201);
  return String(dataOf(reply)['id']);
}

const nickOf = (account: unknown): unknown => {
  const profile: unknown = Reflect.get(Object(account), 'profile');
  return typeof profile === 'object' && profile !== null ? Reflect.get(profile, 'nick') : profile;
};

for (const tenant of [true, false]) {
  const kind = tenant ? 'tenant' : 'global';

  describeDialects(`DATA-10 a hasOne between ${kind} entities`, ({ open, dialect }) => {
    it('DATA-10 starts, and gives the one record that points back, from both sides', async () => {
      const list = entities(tenant);
      const app = await createTestApp({
        modules: [defineModule({ name: 'acc', entities: list })],
        open,
        tenant: TENANT,
      });
      const admin = await app.actingAs(app.newUser(), ['admin']);
      const paired = await make(admin, '/api/v1/acc/accounts', { name: 'with' });
      const without = await make(admin, '/api/v1/acc/accounts', { name: 'without' });
      const profile = await make(admin, '/api/v1/acc/profiles', { nick: 'one', accountId: paired });
      const schema = (name: string): OrmSchema => {
        const found = app.schemas.find((candidate) => entityOfSchema(candidate).name === name);
        if (found === undefined) throw new Error(name);
        return found;
      };
      const run = <T>(work: () => Promise<T>): Promise<T> => (tenant ? runAsTenant(TENANT, work) : work());
      const found = await run(() =>
        runInUnitOfWork(app.db, async (em) => {
          const rows = await em.find(
            schema('acc.Account'),
            { id: { $in: [paired, without] } },
            Object({ populate: ['profile'], orderBy: { name: 'asc' } }),
          );
          const byNick = await em.find(schema('acc.Account'), Object({ profile: { nick: 'one' } }));
          const back = await em.find(schema('acc.Profile'), Object({ account: paired }));
          return {
            nicks: rows.map((row) => nickOf(row)),
            byNick: byNick.map((row) => String(Reflect.get(row, 'id'))),
            back: back.map((row) => String(Reflect.get(row, 'id'))),
          };
        }),
      );
      expect(found).toEqual({ nicks: ['one', null], byNick: [paired], back: [profile] });
      const included = await admin.get(`/api/v1/acc/profiles/${profile}?include=account`);
      expect(dataOf(included), `it ${seen(included)}`).toMatchObject({ account: { id: paired, name: 'with' } });
      await app.close();
    });

    it('DATA-26 takes one record only, and takes it again once the first is deleted', async () => {
      const app = await createTestApp({
        modules: [defineModule({ name: 'acc', entities: entities(tenant) })],
        open,
        tenant: TENANT,
      });
      const admin = await app.actingAs(app.newUser(), ['admin']);
      const account = await make(admin, '/api/v1/acc/accounts', { name: 'a' });
      const first = await make(admin, '/api/v1/acc/profiles', { nick: 'first', accountId: account });
      const second = await admin.post('/api/v1/acc/profiles', { nick: 'second', accountId: account });
      expect(second.status, `it ${seen(second)}`).toBe(409);
      expect((await admin.delete(`/api/v1/acc/profiles/${first}`, 1)).status).toBe(204);
      await make(admin, '/api/v1/acc/profiles', { nick: 'second', accountId: account });
      await app.close();
    });

    it('DATA-26 makes the same tables, keys and indexes as without the hasOne', async () => {
      const without = await createSql(open, tenant, false);
      expect(without, `on ${dialect}`).toContain('acc_profiles');
      expect(await createSql(open, tenant, true), `on ${dialect}`).toBe(without);
    });
  });
}
