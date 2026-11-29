/**
 * BieberKit
 *
 * @file        tools/transfer-import-security.dialects.test.ts
 * @description Tests of what an import may reach and change, written before it: its owner and tenant, the permissions when each job runs, masked fields, rows in scope, the dry run, the file that was checked, the audit, and the people and invitations of an import (IO-02, IO-03, IO-05, IO-06, Q-10, S-01).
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
import {
  assignRole,
  AuthAccount,
  AuthUser,
  AuthUserGroup,
  AuthUserRole,
  createRole,
  disableUser,
  revokeRole,
} from '../packages/auth/src/index.ts';
import { defineModule } from '../packages/core/src/index.ts';
import { defineEntity, f, uuid7 } from '../packages/data/src/index.ts';
import { AuditLog, emitEvent, runInTransaction, runInUnitOfWork } from '../packages/data/src/orm/index.ts';
import { createTestApp, describeDialects } from '../packages/testing/src/index.ts';
import type { Client, Reply, TestApp, TestAppOptions } from '../packages/testing/src/index.ts';
import { pruneTransfers } from '../packages/transfer/src/index.ts';
import users, { sendInvitationsJob } from '../plugins/users/src/index.ts';

const TRANSFERS = '/api/v1/transfers';
const IMPORTS = `${TRANSFERS}/imports`;
const ITEMS = '/api/v1/shop/items';
const PEOPLE = '/api/v1/users/users';
/** A text that no other value holds, so that finding it anywhere is a leak. */
const MARK = 'zz-private-value-of-a-row';
const TENANT_A = '01900000-0000-7000-8000-0000000000aa';
const TENANT_B = '01900000-0000-7000-8000-0000000000bb';

const Category = defineEntity({
  name: 'shop.Category',
  table: 'shop_categories',
  tenant: true,
  fields: { id: f.id(), name: f.string({ min: 1, max: 60 }).index() },
  permissions: { read: 'shop.item.read', create: 'shop.category.create' },
  api: { list: true, create: true },
});

const Item = defineEntity({
  name: 'shop.Item',
  table: 'shop_items',
  tenant: true,
  importKey: 'code',
  fields: {
    id: f.id(),
    code: f.string({ min: 1, max: 40 }).unique(),
    name: f.string({ min: 1, max: 120 }).index(),
    owner: f.string({ max: 36 }).optional().index(),
    price: f.int().default(0).index(),
    note: f.string({ max: 200 }).optional().pii(),
    number: f.sequence({ pattern: 'IT-{seq:4}' }),
  },
  permissions: {
    read: 'shop.item.read',
    create: 'shop.item.create',
    update: 'shop.item.update',
    fields: { price: { read: 'shop.item.read-price', update: 'shop.item.edit-price' } },
  },
  api: { list: true, get: true, create: true, update: true },
});

/** Points at another record of its tenant. */
const Part = defineEntity({
  name: 'shop.Part',
  table: 'shop_parts',
  tenant: true,
  fields: { id: f.id(), name: f.string({ min: 1, max: 60 }).index(), category: f.belongsTo(() => Category) },
  permissions: { read: 'shop.item.read', create: 'shop.part.create' },
  api: { list: true, create: true },
});

/** Its key is masked: a caller who may not read it could find its values by matching. */
const Secret = defineEntity({
  name: 'shop.Secret',
  table: 'shop_secrets',
  tenant: true,
  importKey: 'code',
  fields: { id: f.id(), code: f.string({ min: 1, max: 40 }).unique(), name: f.string({ max: 60 }) },
  permissions: {
    read: 'shop.secret.read',
    create: 'shop.secret.create',
    update: 'shop.secret.update',
    fields: { code: { read: 'shop.secret.read-code', update: 'shop.secret.write-code' } },
  },
  api: { list: true, create: true, update: true },
});

const shop = defineModule({
  name: 'shop',
  entities: [Category, Item, Part, Secret],
  scopedPermissions: {
    'shop.item.update-own': { subject: 'shop.Item', action: 'update', when: (user) => ({ owner: user.id }) },
  },
});

const ROLES = {
  reader: ['shop.item.read'],
  importer: ['shop.item.read', 'shop.item.create'],
  fitter: ['shop.item.read', 'shop.part.create'],
  editor: ['shop.item.read', 'shop.item.create', 'shop.item.update'],
  ownEditor: ['shop.item.read', 'shop.item.create', 'shop.item.update-own'],
  // Writes the key of a secret and may not read it.
  blindKey: ['shop.secret.read', 'shop.secret.create', 'shop.secret.update', 'shop.secret.write-code'],
  seeder: [
    'shop.category.create',
    'shop.item.create',
    'shop.item.read',
    'shop.item.update',
    'shop.item.read-price',
    'shop.item.edit-price',
  ],
  manager: ['users.read', 'users.manage'],
};

interface Problem {
  readonly row: number;
  readonly column?: string;
  readonly code: string;
  readonly message: string;
}

interface Transfer {
  readonly id: string;
  readonly state: string;
  readonly headers?: readonly string[];
  readonly sample?: readonly (readonly string[])[];
  readonly counts?: Readonly<Record<string, number>>;
  readonly problems?: readonly Problem[];
  readonly failedFile?: { readonly url: string; readonly expiresAt: string };
  readonly error?: { readonly code: string };
}

interface Upload {
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
}

const dataOf = (reply: Reply): Record<string, unknown> => Object(reply.body['data']);
const listOf = (reply: Reply): Record<string, unknown>[] =>
  Array.isArray(reply.body['data']) ? reply.body['data'].map((row: unknown) => Object(row)) : [];
const answer = (reply: Reply): string => `answered ${String(reply.status)} ${JSON.stringify(reply.body)}`;

const csv = (lines: readonly string[]): Uint8Array => new TextEncoder().encode(`${lines.join('\r\n')}\r\n`);

/** Runs the jobs until none waits. A job that asks for its next turn is run in the turn after. */
async function drain(app: TestApp): Promise<void> {
  for (let turn = 0; turn < 300; turn += 1) if ((await app.runOutbox()) === 0) return;
  throw new Error('The outbox does not empty.');
}

async function begin(
  client: Client,
  definition: string,
  size: number,
  filename = 'rows.csv',
): Promise<{ id: string; upload: Upload }> {
  const reply = await client.post(IMPORTS, { definition, filename, size });
  expect(reply.status, `it answered ${answer(reply)}`).toBe(201);
  // The test reads what the API answers, and checks each part that it uses.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return dataOf(reply) as unknown as { id: string; upload: Upload };
}

async function stateOf(client: Client, id: string): Promise<Transfer> {
  const reply = await client.get(`${TRANSFERS}/${id}`);
  expect(reply.status, `it answered ${answer(reply)}`).toBe(200);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return dataOf(reply) as unknown as Transfer;
}

/** A file that was sent, confirmed and read. */
async function sent(app: TestApp, client: Client, definition: string, lines: readonly string[]): Promise<string> {
  const bytes = csv(lines);
  const { id, upload } = await begin(client, definition, bytes.length);
  await app.disk.upload(upload.url, upload.headers, bytes);
  const reply = await client.post(`${IMPORTS}/${id}/uploaded`, {});
  expect(reply.status, `it answered ${answer(reply)}`).toBe(202);
  await drain(app);
  return id;
}

async function check(
  app: TestApp,
  client: Client,
  id: string,
  mapping: Readonly<Record<string, number>>,
  policy = 'fail',
): Promise<Transfer> {
  const reply = await client.post(`${IMPORTS}/${id}/check`, { mapping, policy });
  expect(reply.status, `it answered ${answer(reply)}`).toBe(202);
  await drain(app);
  return stateOf(client, id);
}

async function run(app: TestApp, client: Client, id: string): Promise<Transfer> {
  const reply = await client.post(`${IMPORTS}/${id}/run`, {});
  expect(reply.status, `it answered ${answer(reply)}`).toBe(202);
  await drain(app);
  return stateOf(client, id);
}

async function imported(
  app: TestApp,
  client: Client,
  definition: string,
  lines: readonly string[],
  mapping: Readonly<Record<string, number>>,
  policy = 'fail',
): Promise<Transfer> {
  const id = await sent(app, client, definition, lines);
  await check(app, client, id, mapping, policy);
  return run(app, client, id);
}

/** What becomes of a file that is sent for a transfer: not stored, the status that confirming it answers, or the state that the job leaves. */
async function fateOf(app: TestApp, client: Client, id: string, upload: Upload, bytes: Uint8Array): Promise<string> {
  const stored = await app.disk.upload(upload.url, upload.headers, bytes).then(
    () => true,
    () => false,
  );
  if (!stored) return 'not stored';
  const confirmed = await client.post(`${IMPORTS}/${id}/uploaded`, {});
  if (confirmed.status !== 202) return String(confirmed.status);
  await drain(app);
  return (await stateOf(client, id)).state;
}

/** A category of the tenant of the client, and its id. */
async function categoryOf(client: Client, name: string): Promise<string> {
  const made = await client.post('/api/v1/shop/categories', { name });
  expect(made.status, `it answered ${answer(made)}`).toBe(201);
  return String(dataOf(made)['id']);
}

/** The headers of a call with a key of these permissions. */
const withKey = (grants: string): Record<string, string> => ({ 'x-test-grants': grants });

/** The lines of a file of people who get one role. */
const peopleLines = (emails: readonly string[], role: string): string[] => [
  'name,email,roles,groups',
  ...emails.map((email) => `Person,${email},${role},`),
];

const ITEM = { code: 0, name: 1 };
const TWO_ROWS = ['code,name', 'A-1,Chair', 'A-2,Table'];
const THREE_ROWS = [...TWO_ROWS, 'A-3,Lamp'];

async function definitionOf(client: Client, name: string): Promise<Record<string, unknown> | undefined> {
  return listOf(await client.get(`${TRANSFERS}/definitions`)).find((definition) => definition['name'] === name);
}

const importOf = (definition: Record<string, unknown> | undefined): Record<string, unknown> | undefined =>
  definition?.['import'] === undefined ? undefined : Object(definition['import']);

const keysOf = (columns: unknown): string[] =>
  (Array.isArray(columns) ? columns : []).map((column: unknown) => String(Reflect.get(Object(column), 'key')));

/** A real account of a tenant, with a role of these permissions, and its id. */
async function account(
  app: TestApp,
  tenant: string,
  name: string,
  permissions: readonly string[],
): Promise<{ id: string; roleId: string; email: string }> {
  const manager = await app.withTenant(tenant).actingAs(app.newUser(), ['admin']);
  const roleId = await createRole(app.db, { tenantId: tenant, name: `role of ${name}`, permissions });
  const email = `${name}@example.test`;
  const made = await manager.post(PEOPLE, { name, email, password: 'correct horse battery staple', roles: [roleId] });
  expect(made.status, `it answered ${answer(made)}`).toBe(201);
  return { id: String(made.body['id'] ?? dataOf(made)['id']), roleId, email };
}

const rolesOfUser = (app: TestApp, userId: string): Promise<string[]> =>
  runInUnitOfWork(app.db, async (em) =>
    (await em.find(AuthUserRole, { userId })).map((row) => row.roleId).toSorted((a, b) => a.localeCompare(b)),
  );

const groupsOfUser = (app: TestApp, userId: string): Promise<string[]> =>
  runInUnitOfWork(app.db, async (em) =>
    (await em.find(AuthUserGroup, { userId })).map((row) => row.groupId).toSorted((a, b) => a.localeCompare(b)),
  );

const userByEmail = (app: TestApp, email: string): Promise<{ id: string; name: string } | null> =>
  runInUnitOfWork(app.db, (em) => em.findOne(AuthUser, { email }));

const invitationsTo = (app: TestApp, email: string): number =>
  app.mailbox.filter((mail) => {
    const text = JSON.stringify(mail);
    return text.includes('You are invited') && text.includes(email);
  }).length;

const PEOPLE_MAP = { name: 0, email: 1, roles: 2, groups: 3 };

describeDialects('IO-05 what an import reaches and changes', ({ open }) => {
  async function start(options: Partial<TestAppOptions> = {}): Promise<{
    app: TestApp;
    seeder: Client;
    seed: (item: Record<string, unknown>) => Promise<void>;
    items: () => Promise<Record<string, unknown>[]>;
  }> {
    const app = await createTestApp({
      open,
      modules: [users.module, shop],
      roles: ROLES,
      tenant: TENANT_A,
      ...options,
    });
    const seeder = await app.actingAs(app.newUser(), ['seeder']);
    const seed = async (item: Record<string, unknown>): Promise<void> => {
      const reply = await seeder.post(ITEMS, item);
      expect(reply.status, `it answered ${answer(reply)}`).toBe(201);
    };
    const items = async (): Promise<Record<string, unknown>[]> =>
      listOf(await seeder.get(`${ITEMS}?pageSize=100&sort=code`));
    return { app, seeder, seed, items };
  }

  it('IO-05 another person, and the same person in another tenant, find nothing of an import', async () => {
    const { app } = await start();
    const user = app.newUser().id;
    const owner = await app.actingAs(user, ['editor']);
    const id = await sent(app, owner, 'shop.Item', TWO_ROWS);
    await check(app, owner, id, ITEM);
    const strangers = {
      'another person of the tenant': await app.actingAs(app.newUser(), ['editor']),
      'the same person in another tenant': await app.withTenant(TENANT_B).actingAs(user, ['editor']),
    };
    for (const [who, client] of Object.entries(strangers)) {
      for (const reply of [
        await client.get(`${TRANSFERS}/${id}`),
        await client.post(`${IMPORTS}/${id}/uploaded`, {}),
        await client.post(`${IMPORTS}/${id}/check`, { mapping: ITEM, policy: 'fail' }),
        await client.post(`${IMPORTS}/${id}/run`, {}),
        await client.delete(`${TRANSFERS}/${id}`, 1),
      ])
        expect(reply.status, `${who} ${answer(reply)}`).toBe(404);
      expect(listOf(await client.get(`${TRANSFERS}?kind=import`)).map((row) => row['id'])).not.toContain(id);
    }
    expect(await stateOf(owner, id)).toMatchObject({ state: 'checked' });
    await app.close();
  });

  it('IO-05 without a principal every route of an import is 401', async () => {
    const { app } = await start();
    const nobody = app.anonymous();
    const id = uuid7();
    for (const reply of [
      await nobody.post(IMPORTS, { definition: 'shop.Item', filename: 'a.csv', size: 10 }),
      await nobody.post(`${IMPORTS}/${id}/uploaded`, {}),
      await nobody.post(`${IMPORTS}/${id}/check`, { mapping: ITEM, policy: 'fail' }),
      await nobody.post(`${IMPORTS}/${id}/run`, {}),
      await nobody.get(`${TRANSFERS}/definitions/shop.Item/template?format=csv`),
    ])
      expect(reply.status, `it answered ${answer(reply)}`).toBe(401);
    await app.close();
  });

  it('IO-01 without the right to create nothing is imported, and without the right to change nothing is overwritten', async () => {
    const { app, seed, items } = await start();
    await seed({ code: 'A-1', name: 'Old' });
    const reader = await app.actingAs(app.newUser(), ['reader']);
    expect(importOf(await definitionOf(reader, 'shop.Item'))).toBeUndefined();
    const refused = await reader.post(IMPORTS, { definition: 'shop.Item', filename: 'a.csv', size: 10 });
    expect(refused.status, `it answered ${answer(refused)}`).toBe(403);
    expect((await reader.get(`${TRANSFERS}/definitions/shop.Item/template?format=csv`)).status).toBe(403);

    const importer = await app.actingAs(app.newUser(), ['importer']);
    expect(importOf(await definitionOf(importer, 'shop.Item'))).toMatchObject({
      key: 'code',
      policies: ['skip', 'fail'],
    });
    const id = await sent(app, importer, 'shop.Item', TWO_ROWS);
    const overwrite = await importer.post(`${IMPORTS}/${id}/check`, { mapping: ITEM, policy: 'overwrite' });
    expect(overwrite.status, `it answered ${answer(overwrite)}`).toBe(403);
    const editor = await app.actingAs(app.newUser(), ['editor']);
    expect(importOf(await definitionOf(editor, 'shop.Item'))).toMatchObject({
      policies: ['skip', 'overwrite', 'fail'],
    });
    expect((await items()).map((item) => item['name'])).toEqual(['Old']);
    await app.close();
  });

  it('IO-01 a field that the caller may not write is no column of an import and cannot be mapped', async () => {
    const { app, items } = await start();
    const importer = await app.actingAs(app.newUser(), ['importer']);
    const columns = keysOf(importOf(await definitionOf(importer, 'shop.Item'))?.['columns']);
    expect(columns).toEqual(expect.arrayContaining(['code', 'name']));
    for (const closed of ['price', 'id', 'number', 'version', 'tenantId', 'createdAt', 'updatedAt'])
      expect(columns, `the column ${closed}`).not.toContain(closed);
    const id = await sent(app, importer, 'shop.Item', ['code,name,price', 'A-1,Chair,999']);
    const mapped = await importer.post(`${IMPORTS}/${id}/check`, { mapping: { ...ITEM, price: 2 }, policy: 'fail' });
    expect([mapped.status, mapped.body['code']], `it answered ${answer(mapped)}`).toEqual([
      422,
      'TRANSFER_MAPPING_INVALID',
    ]);
    await check(app, importer, id, ITEM);
    expect(await run(app, importer, id)).toMatchObject({ state: 'done', counts: { created: 1 } });
    expect((await items())[0]?.['price']).toBe(0);
    await app.close();
  });

  it('DATA-19 no column of a file moves a row to another tenant, takes an id, or sets a version or a number', async () => {
    const { app } = await start();
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const id = await sent(app, editor, 'shop.Item', ['code,name,other', `A-1,Chair,${TENANT_B}`]);
    for (const column of ['tenantId', 'id', 'version', 'number', 'createdAt', '__proto__', 'constructor']) {
      const reply = await editor.post(`${IMPORTS}/${id}/check`, {
        mapping: JSON.parse(`{"code":0,"name":1,${JSON.stringify(column)}:2}`),
        policy: 'fail',
      });
      expect(reply.status, `the column ${column} ${answer(reply)}`).toBeGreaterThanOrEqual(400);
      expect(reply.status, `the column ${column} ${answer(reply)}`).toBeLessThan(500);
    }
    await app.close();
  });

  it('DATA-19 a row cannot point at a record of another tenant', async () => {
    const { app, seeder } = await start();
    const own = await categoryOf(seeder, 'Of tenant A');
    const foreign = await categoryOf(await app.withTenant(TENANT_B).actingAs(app.newUser(), ['seeder']), 'Of tenant B');
    const fitter = await app.actingAs(app.newUser(), ['fitter']);
    const id = await sent(app, fitter, 'shop.Part', ['name,categoryId', `Leg,${own}`, `Arm,${foreign}`]);
    const checked = await check(app, fitter, id, { name: 0, categoryId: 1 });
    expect(checked, `it is ${JSON.stringify(checked)}`).toMatchObject({
      state: 'checked',
      counts: { passed: 1, failed: 1 },
      problems: [expect.objectContaining({ row: 3 })],
    });
    expect(await run(app, fitter, id)).toMatchObject({ state: 'done', counts: { created: 1 } });
    const parts = listOf(await fitter.get('/api/v1/shop/parts'));
    expect(parts.map((part) => [part['name'], part['categoryId']])).toEqual([['Leg', own]]);
    await app.close();
  });

  it('IO-03 a row outside the rows that the caller may change is not overwritten', async () => {
    const { app, seed, items } = await start();
    const user = app.newUser().id;
    await seed({ code: 'MINE', name: 'Old', owner: user });
    await seed({ code: 'THEIRS', name: 'Old', owner: uuid7() });
    const own = await app.actingAs(user, ['ownEditor']);
    const done = await imported(app, own, 'shop.Item', ['code,name', 'MINE,New', 'THEIRS,New'], ITEM, 'overwrite');
    expect(done, `it is ${JSON.stringify(done)}`).toMatchObject({
      state: 'done',
      counts: { updated: 1, failed: 1, created: 0 },
    });
    expect((await items()).map((item) => [item['code'], item['name']])).toEqual([
      ['MINE', 'New'],
      ['THEIRS', 'Old'],
    ]);
    await app.close();
  });

  it('IO-03 API-17 skip keeps a record, fail refuses it, an empty cell keeps a value, and the second of two keys fails', async () => {
    const { app, seed, items } = await start();
    await seed({ code: 'A-1', name: 'Old', note: 'kept' });
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const lines = ['code,name,note', 'A-1,New,', 'B-1,First,', 'B-1,Second,'];
    const mapping = { ...ITEM, note: 2 };
    expect(await imported(app, editor, 'shop.Item', lines, mapping, 'skip')).toMatchObject({
      counts: { created: 1, skipped: 1, failed: 1, updated: 0 },
    });
    expect((await items()).map((item) => [item['code'], item['name']])).toEqual([
      ['A-1', 'Old'],
      ['B-1', 'First'],
    ]);
    expect(
      await imported(app, editor, 'shop.Item', ['code,name,note', 'A-1,New,'], mapping, 'overwrite'),
    ).toMatchObject({ counts: { updated: 1 } });
    expect((await items())[0]).toMatchObject({ name: 'New', note: 'kept' });
    const id = await sent(app, editor, 'shop.Item', ['code,name', 'A-1,Again']);
    expect(await check(app, editor, id, ITEM, 'fail')).toMatchObject({ counts: { passed: 0, failed: 1 } });
    await app.close();
  });

  it('IO-03 a caller who may not read a masked key cannot match by it', async () => {
    const { app } = await start();
    const blind = await app.actingAs(app.newUser(), ['blindKey']);
    const shown = importOf(await definitionOf(blind, 'shop.Secret'));
    expect(shown).toMatchObject({ policies: ['fail'] });
    expect(shown?.['key']).toBeUndefined();
    const id = await sent(app, blind, 'shop.Secret', ['code,name', 'S-1,One']);
    for (const policy of ['skip', 'overwrite']) {
      const reply = await blind.post(`${IMPORTS}/${id}/check`, { mapping: ITEM, policy });
      expect(reply.status, `${policy} ${answer(reply)}`).toBe(403);
    }
    await app.close();
  });

  it('IO-02 the dry run writes nothing: no record, no event, no audit entry and no number', async () => {
    const { app, items } = await start();
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const id = await sent(app, editor, 'shop.Item', THREE_ROWS);
    expect((await editor.post(`${IMPORTS}/${id}/check`, { mapping: ITEM, policy: 'fail' })).status).toBe(202);
    // The first turn is the dry run itself. It leaves no event behind, so the next has nothing to send.
    expect(await app.runOutbox()).toBe(1);
    expect(await app.runOutbox()).toBe(0);
    const checked = await stateOf(editor, id);
    expect(checked).toMatchObject({ state: 'checked', counts: { rows: 3, passed: 3, failed: 0 } });
    expect(await items()).toEqual([]);
    const writes = await runInUnitOfWork(app.db, (em) => em.find(AuditLog, { entity: 'shop.Item' }));
    expect(writes).toEqual([]);
    await run(app, editor, id);
    expect((await items()).map((item) => item['number'])).toEqual(['IT-0001', 'IT-0002', 'IT-0003']);
    await app.close();
  });

  it('IO-02 an import goes in its order, and runs only with a row that passed', async () => {
    const { app } = await start();
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const bytes = csv(TWO_ROWS);
    const { id, upload } = await begin(editor, 'shop.Item', bytes.length);
    const refused = async (path: string, body: object): Promise<unknown[]> => {
      const reply = await editor.post(`${IMPORTS}/${id}/${path}`, body);
      return [reply.status, reply.body['code']];
    };
    expect(await refused('check', { mapping: ITEM, policy: 'fail' })).toEqual([409, 'TRANSFER_STATE']);
    expect(await refused('run', {})).toEqual([409, 'TRANSFER_STATE']);
    await app.disk.upload(upload.url, upload.headers, bytes);
    await editor.post(`${IMPORTS}/${id}/uploaded`, {});
    await drain(app);
    expect(await refused('run', {})).toEqual([409, 'TRANSFER_STATE']);
    // A column that a new record needs is left out.
    expect(await refused('check', { mapping: { code: 0 }, policy: 'fail' })).toEqual([422, 'TRANSFER_MAPPING_INVALID']);
    // Each header at most once.
    expect(await refused('check', { mapping: { code: 0, name: 0 }, policy: 'fail' })).toEqual([
      422,
      'TRANSFER_MAPPING_INVALID',
    ]);
    expect(await refused('check', { mapping: { code: 0, name: 7 }, policy: 'fail' })).toEqual([
      422,
      'TRANSFER_MAPPING_INVALID',
    ]);
    await app.close();
  });

  it('Q-10 a right that is taken away while the dry run or the run waits ends the import, and nothing is written', async () => {
    const { app, items } = await start();
    for (const step of ['check', 'run']) {
      const user = app.newUser().id;
      const client = await app.actingAs(user, []);
      const roleId = await createRole(app.db, {
        tenantId: TENANT_A,
        name: `passing at ${step}`,
        permissions: ROLES.editor,
      });
      await assignRole(app.db, { tenantId: TENANT_A, userId: user, roleId });
      const id = await sent(app, client, 'shop.Item', TWO_ROWS);
      if (step === 'run') await check(app, client, id, ITEM);
      const asked = await client.post(
        `${IMPORTS}/${id}/${step}`,
        step === 'run' ? {} : { mapping: ITEM, policy: 'fail' },
      );
      expect(asked.status, `it answered ${answer(asked)}`).toBe(202);
      await revokeRole(app.db, { tenantId: TENANT_A, userId: user, roleId });
      await drain(app);
      expect(await stateOf(client, id), `at ${step}`).toMatchObject({
        state: 'failed',
        error: { code: 'TRANSFER_FORBIDDEN' },
      });
    }
    expect(await items()).toEqual([]);
    await app.close();
  });

  it('Q-10 an account that is disabled while the run waits ends the import', async () => {
    const { app, items } = await start();
    const user = await account(app, TENANT_A, 'leaving-importer', ROLES.editor);
    const client = await app.actingAs(user.id);
    const id = await sent(app, client, 'shop.Item', TWO_ROWS);
    await check(app, client, id, ITEM);
    expect((await client.post(`${IMPORTS}/${id}/run`, {})).status).toBe(202);
    await disableUser(app.db, { userId: user.id, reason: 'Left the company', actorId: null });
    await drain(app);
    expect(await stateOf(client, id)).toMatchObject({ state: 'failed', error: { code: 'TRANSFER_FORBIDDEN' } });
    expect(await items()).toEqual([]);
    await app.close();
  });

  it('Q-10 a right that is taken away while the run goes on stops it, and the rows before stay', async () => {
    const { app, items } = await start({ transfers: { rowsPerTurn: 1 } });
    const user = app.newUser().id;
    const client = await app.actingAs(user, []);
    const roleId = await createRole(app.db, { tenantId: TENANT_A, name: 'for a while', permissions: ROLES.editor });
    await assignRole(app.db, { tenantId: TENANT_A, userId: user, roleId });
    const id = await sent(app, client, 'shop.Item', THREE_ROWS);
    await check(app, client, id, ITEM);
    await client.post(`${IMPORTS}/${id}/run`, {});
    await app.runOutbox();
    expect(await items()).toHaveLength(1);
    await revokeRole(app.db, { tenantId: TENANT_A, userId: user, roleId });
    await drain(app);
    expect(await stateOf(client, id)).toMatchObject({ state: 'failed', error: { code: 'TRANSFER_FORBIDDEN' } });
    expect(await items()).toHaveLength(1);
    await app.close();
  });

  it('IO-02 a cancelled import writes nothing more, and its files are gone', async () => {
    const { app, items } = await start({ transfers: { rowsPerTurn: 1 } });
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const before = app.disk.files.size;
    const id = await sent(app, editor, 'shop.Item', THREE_ROWS);
    await check(app, editor, id, ITEM);
    await editor.post(`${IMPORTS}/${id}/run`, {});
    await app.runOutbox();
    expect((await editor.delete(`${TRANSFERS}/${id}`, 1)).status).toBe(204);
    await drain(app);
    expect(await items()).toHaveLength(1);
    // What was written is still said, so that a person knows what is there.
    expect(await stateOf(editor, id)).toMatchObject({ state: 'cancelled', counts: { created: 1 } });
    expect(app.disk.files.size).toBe(before);
    await app.close();
  });

  it('Q-01 an import that is asked for or delivered twice creates nothing twice', async () => {
    const { app, items } = await start();
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const id = await sent(app, editor, 'shop.Item', TWO_ROWS);
    await check(app, editor, id, ITEM);
    const both = await Promise.all([editor.post(`${IMPORTS}/${id}/run`, {}), editor.post(`${IMPORTS}/${id}/run`, {})]);
    expect(both.map((reply) => reply.status).toSorted((a, b) => a - b)).toEqual([202, 409]);
    await drain(app);
    await runInTransaction(app.db, async (em) => {
      emitEvent(em, { name: 'transfer.import.run.requested', payload: { id } });
    });
    await drain(app);
    expect(await stateOf(editor, id)).toMatchObject({ state: 'done', counts: { created: 2, failed: 0 } });
    expect(await items()).toHaveLength(2);
    await app.close();
  });

  it('S-01 the file that was checked is the file that runs, whatever the upload link is used for after', async () => {
    const { app, items } = await start();
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const bytes = csv(['code,name', 'A-1,Chair']);
    const { id, upload } = await begin(editor, 'shop.Item', bytes.length);
    await app.disk.upload(upload.url, upload.headers, bytes);
    await editor.post(`${IMPORTS}/${id}/uploaded`, {});
    await drain(app);
    await check(app, editor, id, ITEM);
    // The link still lives. The same size, other rows.
    await app.disk.upload(upload.url, upload.headers, csv(['code,name', 'Z-9,Other']));
    expect(await run(app, editor, id)).toMatchObject({ state: 'done', counts: { created: 1 } });
    expect((await items()).map((item) => item['code'])).toEqual(['A-1']);
    await app.close();
  });

  it('S-01 a file over a limit, of another kind, or that cannot be read is refused', async () => {
    const { app, items } = await start({ transfers: { maxFileBytes: 1000, maxRows: 2 } });
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const asked = async (filename: string, size: number): Promise<unknown[]> => {
      const reply = await editor.post(IMPORTS, { definition: 'shop.Item', filename, size });
      return [reply.status, reply.body['code']];
    };
    expect(await asked('big.csv', 1001)).toEqual([413, 'TRANSFER_FILE_TOO_LARGE']);
    for (const name of ['a.exe', 'a.csv.exe', 'a', '../a.html'])
      expect(await asked(name, 10), `the name ${name}`).toEqual([422, 'TRANSFER_FILE_UNREADABLE']);

    // Refused when it is sent, when it is confirmed, or by the job that reads it. Never read as rows.
    const refused = async (filename: string, bytes: Uint8Array, declared = bytes.length): Promise<void> => {
      const { id, upload } = await begin(editor, 'shop.Item', declared, filename);
      expect(await fateOf(app, editor, id, upload, bytes), `the file ${filename}`).toMatch(
        /^(not stored|4\d\d|failed)$/,
      );
      expect((await editor.delete(`${TRANSFERS}/${id}`, 1)).status).toBe(204);
    };
    await refused('longer.csv', csv(['code,name', 'A-1,Chair and more']), 12);
    await refused('not-a-sheet.xlsx', csv(['code,name', 'A-1,Chair']));
    await refused('latin1.csv', new Uint8Array([0x63, 0x6f, 0x64, 0x65, 0x0a, 0xe9, 0xff, 0x0a]));
    await refused('many.csv', csv(THREE_ROWS));
    expect(await items()).toEqual([]);
    await app.close();
  });

  it('SET-05 IO-05 what an administrator stored is the limit of a file and of its rows, from the next one on', async () => {
    const stored: Record<string, unknown> = {};
    const { app, items } = await start({ settingValues: stored });
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const asked = async (size: number): Promise<unknown[]> => {
      const reply = await editor.post(IMPORTS, { definition: 'shop.Item', filename: 'big.csv', size });
      return [reply.status, reply.body['code']];
    };
    const twoMb = 2 * 1024 * 1024;
    expect(await asked(twoMb)).toEqual([201, undefined]);
    stored['transfer.max-file-mb'] = 1;
    expect(await asked(twoMb)).toEqual([413, 'TRANSFER_FILE_TOO_LARGE']);
    stored['transfer.max-rows'] = 2;
    const { id, upload } = await begin(editor, 'shop.Item', csv(THREE_ROWS).length);
    expect(await fateOf(app, editor, id, upload, csv(THREE_ROWS))).toBe('failed');
    expect(await stateOf(editor, id)).toMatchObject({ error: { code: 'TRANSFER_TOO_MANY_ROWS' } });
    expect(await items()).toEqual([]);
    await app.close();
  });

  it('IO-04 the file of failed rows runs no formula, is private under the tenant, and its link lives 5 minutes', async () => {
    const { app } = await start();
    const editor = await app.actingAs(app.newUser(), ['editor']);
    // The name is missing, so the row fails; the other cells come back as they were.
    const id = await sent(app, editor, 'shop.Item', [
      'code,name,=header,@more',
      'A-1,,"=HYPERLINK(""https://evil.example"")",+1+1',
    ]);
    const checked = await check(app, editor, id, ITEM);
    expect(checked).toMatchObject({ counts: { failed: 1 } });
    const url = checked.failedFile?.url ?? '';
    const key = decodeURIComponent(new URL(url).pathname.replace(/^\//, ''));
    expect(key).toContain(TENANT_A);
    expect(key).not.toContain(id);
    expect(key.startsWith('private/')).toBe(true);
    const life = Date.parse(checked.failedFile?.expiresAt ?? '') - Date.now();
    expect(life).toBeGreaterThan(0);
    expect(life).toBeLessThanOrEqual(5 * 60_000);
    const text = Buffer.from(app.disk.files.get(key)?.bytes ?? new Uint8Array()).toString('utf8');
    expect(text).toContain("'=HYPERLINK");
    expect(text).toContain("'+1+1");
    expect(text).toContain("'=header");
    expect(text.replace(/^﻿/, '')).not.toMatch(/(^|,)"?[=+@-]/m);
    await app.close();
  });

  it('IO-05 the audit says who imported how many, and neither it nor the log holds a value of a row', async () => {
    const { app } = await start();
    const user = app.newUser().id;
    const editor = await app.actingAs(user, ['editor']);
    await imported(app, editor, 'shop.Item', ['code,name', `A-1,${MARK}`, `${MARK}${'x'.repeat(60)},Long code`], ITEM);
    const entries = await runInUnitOfWork(app.db, (em) => em.find(AuditLog, {}));
    const ofImport = entries.filter((entry) => entry.action === 'transfer.import');
    expect(ofImport).toHaveLength(1);
    expect(ofImport[0]).toMatchObject({ entity: 'shop.Item', actorId: user });
    expect(JSON.stringify(ofImport[0])).toMatch(/created.{0,4}1/);
    expect(JSON.stringify(entries)).not.toContain(MARK);
    expect(JSON.stringify(app.logger.lines)).not.toContain(MARK);
    await app.close();
  });

  it('IO-05 a caller with a key imports only what the key may do, and sees no import of more rights', async () => {
    const { app, items } = await start();
    const person = await app.actingAs(app.newUser(), ['editor']);
    const reads = await person.post(
      IMPORTS,
      { definition: 'shop.Item', filename: 'a.csv', size: 10 },
      withKey('shop.item.read'),
    );
    expect(reads.status, `it answered ${answer(reads)}`).toBe(403);
    const id = await sent(app, person, 'shop.Item', TWO_ROWS);
    const creates = withKey('shop.item.read,shop.item.create');
    for (const reply of [
      await person.get(`${TRANSFERS}/${id}`, creates),
      await person.post(`${IMPORTS}/${id}/check`, { mapping: ITEM, policy: 'fail' }, creates),
      await person.post(`${IMPORTS}/${id}/run`, {}, creates),
    ])
      // The rows of the file and what it may change are of an import with the rights of the roles of the person.
      expect(reply.status, `it answered ${answer(reply)}`).toBe(403);
    expect(await items()).toEqual([]);
    await app.close();
  });

  it('IO-05 after the retention the import and every file of it are gone', async () => {
    const { app } = await start();
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const before = app.disk.files.size;
    const done = await imported(app, editor, 'shop.Item', ['code,name', 'A-1,Chair', 'A-2,'], ITEM);
    expect(done).toMatchObject({ state: 'done', counts: { created: 1, failed: 1 } });
    // One that was never confirmed leaves a file at the name of its upload.
    const bytes = csv(TWO_ROWS);
    const { upload } = await begin(editor, 'shop.Item', bytes.length);
    await app.disk.upload(upload.url, upload.headers, bytes);
    await pruneTransfers({
      db: app.db,
      storage: app.services.storage,
      now: new Date(Date.now() + 25 * 3_600_000),
    });
    expect(app.disk.files.size).toBe(before);
    expect(listOf(await editor.get(`${TRANSFERS}?kind=import`))).toEqual([]);
    await app.close();
  });

  it('IO-05 a person has at most 5 imports that are not done', async () => {
    const { app } = await start();
    const editor = await app.actingAs(app.newUser(), ['editor']);
    const made: string[] = [];
    for (let count = 0; count < 5; count += 1) made.push((await begin(editor, 'shop.Item', 10)).id);
    const sixth = await editor.post(IMPORTS, { definition: 'shop.Item', filename: 'a.csv', size: 10 });
    expect([sixth.status, sixth.body['code']], `it answered ${answer(sixth)}`).toEqual([409, 'TRANSFER_TOO_MANY_OPEN']);
    expect((await editor.delete(`${TRANSFERS}/${made[0] ?? ''}`, 1)).status).toBe(204);
    await begin(editor, 'shop.Item', 10);
    await app.close();
  });

  it('IO-06 an import gives nobody a role above the caller, also not to the caller', async () => {
    const { app } = await start();
    const manager = await account(app, TENANT_A, 'manager-of-a', ROLES.manager);
    await createRole(app.db, { tenantId: TENANT_A, name: 'above', permissions: ['shop.item.create'] });
    const client = await app.actingAs(manager.id);
    const before = await rolesOfUser(app, manager.id);
    const id = await sent(app, client, 'users.people', [
      'name,email,roles,groups',
      'New,new-person@example.test,above,',
      `Me,${manager.email},above,`,
    ]);
    const checked = await check(app, client, id, PEOPLE_MAP, 'overwrite');
    expect(checked, `it is ${JSON.stringify(checked)}`).toMatchObject({ counts: { passed: 0, failed: 2 } });
    // With no row that passed there is nothing to run.
    expect((await client.post(`${IMPORTS}/${id}/run`, {})).status).toBe(409);
    expect(await userByEmail(app, 'new-person@example.test')).toBeNull();
    expect(await rolesOfUser(app, manager.id)).toEqual(before);
    await app.close();
  });

  it('IO-06 an overwrite of a person adds roles and groups, takes none away, and an empty cell keeps the name', async () => {
    const { app } = await start();
    const manager = await account(app, TENANT_A, 'boss-of-a', [...ROLES.manager, 'shop.item.read']);
    const person = await account(app, TENANT_A, 'staying', ['users.read']);
    const extra = await createRole(app.db, { tenantId: TENANT_A, name: 'extra', permissions: ['shop.item.read'] });
    await runInTransaction(app.db, async (em) => {
      em.create(AuthUserGroup, { userId: person.id, groupId: 'north' });
      await em.flush();
    });
    const client = await app.actingAs(manager.id);
    const done = await imported(
      app,
      client,
      'users.people',
      ['name,email,roles,groups', `,${person.email},extra,south`],
      PEOPLE_MAP,
      'overwrite',
    );
    expect(done, `it is ${JSON.stringify(done)}`).toMatchObject({ state: 'done', counts: { updated: 1, failed: 0 } });
    expect(await rolesOfUser(app, person.id)).toEqual([person.roleId, extra].toSorted((a, b) => a.localeCompare(b)));
    expect(await groupsOfUser(app, person.id)).toEqual(['north', 'south']);
    expect((await userByEmail(app, person.email))?.name).toBe('staying');
    await app.close();
  });

  it('DATA-19 a person of another tenant is neither skipped nor overwritten', async () => {
    const { app } = await start();
    const manager = await account(app, TENANT_A, 'manager-in-a', ROLES.manager);
    const stranger = await account(app, TENANT_B, 'person-of-b', ['users.read']);
    const client = await app.actingAs(manager.id);
    for (const policy of ['skip', 'overwrite']) {
      const id = await sent(app, client, 'users.people', [
        'name,email,roles,groups',
        `Taken,${stranger.email},role of manager-in-a,`,
      ]);
      expect(await check(app, client, id, PEOPLE_MAP, policy), `by ${policy}`).toMatchObject({
        counts: { passed: 0, failed: 1 },
      });
    }
    expect((await userByEmail(app, stranger.email))?.name).toBe('person-of-b');
    expect(await rolesOfUser(app, stranger.id)).toEqual([stranger.roleId]);
    await app.close();
  });

  it('ROL-09 a manager of one group neither reaches a person outside it nor makes one there', async () => {
    const { app } = await start();
    const person = await account(app, TENANT_A, 'outside-the-group', ['users.read']);
    const limited = app.newUser().id;
    const roleId = await createRole(app.db, { tenantId: TENANT_A, name: 'of the north', permissions: ROLES.manager });
    await assignRole(app.db, { tenantId: TENANT_A, userId: limited, roleId, groupId: 'north' });
    const client = await app.actingAs(limited);
    const id = await sent(app, client, 'users.people', [
      'name,email,roles,groups',
      `Renamed,${person.email},of the north,north`,
      'Elsewhere,elsewhere@example.test,of the north,south',
      'Nowhere,nowhere@example.test,of the north,',
    ]);
    expect(await check(app, client, id, PEOPLE_MAP, 'overwrite')).toMatchObject({ counts: { passed: 0, failed: 3 } });
    expect((await userByEmail(app, person.email))?.name).toBe('outside-the-group');
    expect(await groupsOfUser(app, person.id)).toEqual([]);
    await app.close();
  });

  it('IO-06 there is no column of a password, and a person that an import makes has none', async () => {
    const { app } = await start();
    const manager = await account(app, TENANT_A, 'manager-no-password', ROLES.manager);
    const client = await app.actingAs(manager.id);
    const columns = keysOf(importOf(await definitionOf(client, 'users.people'))?.['columns']);
    expect(columns.toSorted((a, b) => a.localeCompare(b))).toEqual(['email', 'groups', 'name', 'roles']);
    const id = await sent(app, client, 'users.people', [
      'name,email,roles,password',
      'New,made@example.test,role of manager-no-password,correct horse battery staple',
    ]);
    const mapped = await client.post(`${IMPORTS}/${id}/check`, {
      mapping: { name: 0, email: 1, roles: 2, password: 3 },
      policy: 'fail',
    });
    expect([mapped.status, mapped.body['code']], `it answered ${answer(mapped)}`).toEqual([
      422,
      'TRANSFER_MAPPING_INVALID',
    ]);
    await check(app, client, id, { name: 0, email: 1, roles: 2 });
    await run(app, client, id);
    const made = await userByEmail(app, 'made@example.test');
    expect(made).not.toBeNull();
    expect(await runInUnitOfWork(app.db, (em) => em.count(AuthAccount, { userId: made?.id ?? '' }))).toBe(0);
    await app.close();
  });

  it('IO-06 the invitations of every import leave at one rate, and a dry run sends none', async () => {
    const { app } = await start({ pluginEnv: { USERS_IMPORT_INVITES_PER_MINUTE: 2 } });
    const manager = await account(app, TENANT_A, 'manager-of-many', ROLES.manager);
    const client = await app.actingAs(manager.id);
    const emails = Array.from({ length: 5 }, (_, at) => `invited-${String(at)}@example.test`);
    const minute = async (): Promise<number> => {
      await app.services.queue.dispatch(sendInvitationsJob, {});
      await drain(app);
      return emails.reduce((sum, email) => sum + invitationsTo(app, email), 0);
    };
    const first = await sent(app, client, 'users.people', peopleLines(emails.slice(0, 3), 'role of manager-of-many'));
    await check(app, client, first, PEOPLE_MAP);
    expect(await minute()).toBe(0);
    await run(app, client, first);
    await imported(app, client, 'users.people', peopleLines(emails.slice(3), 'role of manager-of-many'), PEOPLE_MAP);
    // Nothing leaves with the run itself.
    expect(emails.reduce((sum, email) => sum + invitationsTo(app, email), 0)).toBe(0);
    expect(await minute()).toBe(2);
    expect(await minute()).toBe(4);
    expect(await minute()).toBe(5);
    expect(await minute()).toBe(5);
    for (const email of emails) expect(invitationsTo(app, email), `to ${email}`).toBe(1);
    await app.close();
  });

  it('IO-06 an invitation is dropped when who imported lost the right or the account, or the person no longer waits', async () => {
    const { app } = await start();
    const send = async (): Promise<void> => {
      await app.services.queue.dispatch(sendInvitationsJob, {});
      await drain(app);
    };
    const made = async (sender: string, email: string): Promise<{ id: string; roleId: string; client: Client }> => {
      const manager = await account(app, TENANT_A, sender, ROLES.manager);
      const client = await app.actingAs(manager.id);
      const done = await imported(
        app,
        client,
        'users.people',
        ['name,email,roles,groups', `Person,${email},role of ${sender},`],
        PEOPLE_MAP,
      );
      expect(done).toMatchObject({ state: 'done', counts: { created: 1 } });
      return { id: manager.id, roleId: manager.roleId, client };
    };
    const demoted = await made('demoted-sender', 'by-demoted@example.test');
    await revokeRole(app.db, { tenantId: TENANT_A, userId: demoted.id, roleId: demoted.roleId });
    const leaver = await made('leaving-sender', 'by-leaver@example.test');
    await disableUser(app.db, { userId: leaver.id, reason: 'Left the company', actorId: null });
    await made('steady-sender', 'closed-recipient@example.test');
    const recipient = await userByEmail(app, 'closed-recipient@example.test');
    await disableUser(app.db, { userId: recipient?.id ?? '', reason: 'Not coming', actorId: null });
    await send();
    for (const email of ['by-demoted@example.test', 'by-leaver@example.test', 'closed-recipient@example.test'])
      expect(invitationsTo(app, email), `to ${email}`).toBe(0);
    const dropped = await runInUnitOfWork(app.db, (em) => em.find(AuditLog, { action: 'users.user.invite-dropped' }));
    expect(dropped).toHaveLength(3);
    // Dropped for good: it does not wait for the rights to come back.
    await assignRole(app.db, { tenantId: TENANT_A, userId: demoted.id, roleId: demoted.roleId });
    await send();
    expect(invitationsTo(app, 'by-demoted@example.test')).toBe(0);
    await app.close();
  });
});
