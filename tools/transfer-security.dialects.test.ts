/**
 * BieberKit
 *
 * @file        tools/transfer-security.dialects.test.ts
 * @description Tests of what an export may reach, written before it: its owner and tenant, the permissions when the job runs, masked fields, rows in scope, formulas, the audit and the files (IO-01, IO-04, IO-05, Q-10).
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

import { afterAll, expect, it } from 'vitest';
import { assignRole, createRole, disableUser, revokeRole } from '../packages/auth/src/index.ts';
import { defineModule } from '../packages/core/src/index.ts';
import { defineEntity, f, uuid7 } from '../packages/data/src/index.ts';
import { AuditLog, runInUnitOfWork } from '../packages/data/src/orm/index.ts';
import { createWorkerPool } from '../packages/queue/src/index.ts';
import { createTestApp, describeDialects } from '../packages/testing/src/index.ts';
import type { Client, Reply, TestApp } from '../packages/testing/src/index.ts';
import { createXlsx } from '../packages/transfer/src/adapters/xlsx/index.ts';
import { defineTransfer } from '../packages/transfer/src/index.ts';
import users from '../plugins/users/src/index.ts';

const TRANSFERS = '/api/v1/transfers';
const ITEMS = '/api/v1/shop/items';
/** A price and a note that no other value holds, so that finding them anywhere is a leak. */
const PRICE = 987_654;
const NOTE = 'zz-private-note-of-a-person';
const TENANT_A = '01900000-0000-7000-8000-0000000000aa';
const TENANT_B = '01900000-0000-7000-8000-0000000000bb';

const Item = defineEntity({
  name: 'shop.Item',
  table: 'shop_items',
  tenant: true,
  fields: {
    id: f.id(),
    name: f.string({ min: 1, max: 120 }).index(),
    owner: f.string({ max: 36 }).optional().index(),
    // Always set, so that the list can sort by it: the case of a sort on a masked field needs a sort that is allowed.
    price: f.int().default(0).index(),
    note: f.string({ max: 200 }).optional().pii(),
  },
  permissions: {
    read: 'shop.item.read',
    create: 'shop.item.create',
    // A masked field with no permission to write it can be written by nobody, so the rows of the tests could not be made.
    fields: { price: { read: 'shop.item.read-price', update: 'shop.item.edit-price' } },
  },
  api: { list: true, create: true },
});

const shop = defineModule({
  name: 'shop',
  entities: [Item],
  scopedPermissions: {
    'shop.item.read-own': { subject: 'shop.Item', action: 'read', when: (user) => ({ owner: user.id }) },
  },
});

const ROLES = {
  reader: ['shop.item.read'],
  pricing: ['shop.item.read', 'shop.item.read-price'],
  own: ['shop.item.read-own'],
  nothing: [],
  // Who seeds the rows: with the field that is masked, which the role `admin` of a test app does not name.
  seeder: ['shop.item.create', 'shop.item.read', 'shop.item.read-price', 'shop.item.edit-price'],
  member: [],
};

const sheets = createWorkerPool({ size: 1, maxHeapMb: 256 });
const xlsx = createXlsx({ pool: sheets });
afterAll(() => sheets.close());

/** A kind of data with a value that is longer than a cell of a spreadsheet holds. */
const long = defineModule({
  name: 'long',
  transfers: [
    defineTransfer({
      name: 'long.notes',
      label: { en: 'Notes' },
      columns: [{ key: 'body', label: { en: 'Body' }, kind: 'text' }],
      export: { permission: 'shop.item.read', read: async () => ({ rows: [{ body: 'x'.repeat(40_000) }] }) },
    }),
  ],
});

interface Transfer {
  readonly id: string;
  readonly state: string;
  readonly rows?: number;
  readonly file?: { readonly url: string; readonly expiresAt: string };
  readonly error?: { readonly code: string };
}

const dataOf = (reply: Reply): Record<string, unknown> => Object(reply.body['data']);
const listOf = (reply: Reply): Record<string, unknown>[] =>
  Array.isArray(reply.body['data']) ? reply.body['data'].map((row: unknown) => Object(row)) : [];

/** Asks for an export. The caller is told that it was taken: the file is made by a job. */
async function ask(client: Client, body: Record<string, unknown>): Promise<string> {
  const reply = await client.post(`${TRANSFERS}/exports`, { format: 'csv', ...body });
  expect([reply.status, reply.body], 'the export is taken').toEqual([202, { data: { id: expect.any(String) } }]);
  return String(dataOf(reply)['id']);
}

async function stateOf(client: Client, id: string): Promise<Transfer> {
  const reply = await client.get(`${TRANSFERS}/${id}`);
  expect(reply.status, `answered ${JSON.stringify(reply.body)}`).toBe(200);
  // The test reads what the API answers, and checks each part that it uses.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return dataOf(reply) as unknown as Transfer;
}

/** The key on the disk of a signed link of the memory disk. */
const keyOf = (url: string): string => decodeURIComponent(new URL(url).pathname.replace(/^\//, ''));

function textAt(app: TestApp, url: string): string {
  const found = app.disk.files.get(keyOf(url));
  expect(found, `a file at ${keyOf(url)}`).toBeDefined();
  return Buffer.from(found?.bytes ?? new Uint8Array()).toString('utf8');
}

/** Asks for an export, runs the job, and gives the lines of the file: the header first. */
async function exported(app: TestApp, client: Client, body: Record<string, unknown>): Promise<string[]> {
  const id = await ask(client, body);
  await app.runOutbox();
  const done = await stateOf(client, id);
  expect(done, `answered ${JSON.stringify(done)}`).toMatchObject({ state: 'done' });
  return textAt(app, done.file?.url ?? '')
    .replace(/^\uFEFF/, '')
    .trimEnd()
    .split('\r\n');
}

/** A real account of a tenant, with a role of these permissions, and its id. */
async function account(app: TestApp, tenant: string, name: string, permissions: readonly string[]): Promise<string> {
  const manager = await app.withTenant(tenant).actingAs(app.newUser(), ['admin']);
  const role = await createRole(app.db, { tenantId: tenant, name: `role of ${name}`, permissions });
  const made = await manager.post('/api/v1/users/users', {
    name,
    email: `${name}@example.test`,
    password: 'correct horse battery staple',
    roles: [role],
  });
  expect(made.status, `answered ${JSON.stringify(made.body)}`).toBe(201);
  return String(made.body['id'] ?? dataOf(made)['id']);
}

/** The keys of the columns of the first definition that the caller is shown. */
const columnsOf = async (client: Client): Promise<unknown[]> => {
  const [definition] = listOf(await client.get(`${TRANSFERS}/definitions`));
  const columns: unknown = definition?.['columns'];
  return (Array.isArray(columns) ? columns : []).map((column: unknown) => Reflect.get(Object(column), 'key'));
};

describeDialects('IO-05 what an export reaches', ({ open }) => {
  async function start(): Promise<{
    app: TestApp;
    admin: Client;
    make: (item: Record<string, unknown>, tenant?: string) => Promise<string>;
  }> {
    const app = await createTestApp({
      open,
      modules: [users.module, shop],
      roles: ROLES,
      tenant: TENANT_A,
    });
    const admin = await app.actingAs(app.newUser(), ['admin']);
    const seeder = await app.actingAs(app.newUser(), ['seeder']);
    const other = await app.withTenant(TENANT_B).actingAs(app.newUser(), ['seeder']);
    const make = async (item: Record<string, unknown>, tenant = TENANT_A): Promise<string> => {
      const reply = await (tenant === TENANT_A ? seeder : other).post(ITEMS, item);
      expect(reply.status, `answered ${JSON.stringify(reply.body)}`).toBe(201);
      return String(dataOf(reply)['id']);
    };
    return { app, admin, make };
  }

  it('IO-01 the one who asked reads the rows of the tenant, and no row of another', async () => {
    const { app, make } = await start();
    await make({ name: 'Chair' });
    const foreign = await make({ name: 'zz-of-tenant-b' }, TENANT_B);
    const reader = await app.actingAs(app.newUser(), ['reader']);
    const lines = await exported(app, reader, { definition: 'shop.Item' });
    expect(lines).toHaveLength(2);
    expect(lines.join('\n')).toContain('Chair');
    expect(lines.join('\n')).not.toContain('zz-of-tenant-b');
    // Not by its id either.
    expect(await exported(app, reader, { definition: 'shop.Item', ids: [foreign] })).toHaveLength(1);
    await app.close();
  });

  it('IO-05 another person, and the same person in another tenant, find nothing of a transfer', async () => {
    const { app, make } = await start();
    await make({ name: 'Chair' });
    const ownerId = app.newUser().id;
    const owner = await app.actingAs(ownerId, ['reader']);
    const id = await ask(owner, { definition: 'shop.Item' });
    await app.runOutbox();
    expect((await stateOf(owner, id)).file).toBeDefined();

    const colleague = await app.actingAs(app.newUser(), ['admin']);
    const elsewhere = await app.withTenant(TENANT_B).actingAs(ownerId, ['reader']);
    for (const [who, stranger] of [
      ['a colleague', colleague],
      ['the owner in another tenant', elsewhere],
    ] as const) {
      const read = await stranger.get(`${TRANSFERS}/${id}`);
      expect([read.status, read.body['code']], `as ${who}`).toEqual([404, 'TRANSFER_NOT_FOUND']);
      expect(JSON.stringify(read.body), `as ${who}`).not.toContain('memory://');
      expect((await stranger.delete(`${TRANSFERS}/${id}`, 1)).status, `as ${who}`).toBe(404);
      expect(listOf(await stranger.get(TRANSFERS)), `as ${who}`).toEqual([]);
    }
    expect(listOf(await owner.get(TRANSFERS)).map((row) => row['id'])).toEqual([id]);
    expect((await stateOf(owner, id)).state).toBe('done');
    await app.close();
  });

  it('IO-05 without a principal every route is 401, and without the permission nothing is listed or taken', async () => {
    const { app } = await start();
    const reader = await app.actingAs(app.newUser(), ['reader']);
    const id = await ask(reader, { definition: 'shop.Item' });
    const nobody = app.anonymous();
    for (const reply of [
      await nobody.get(`${TRANSFERS}/definitions`),
      await nobody.get(TRANSFERS),
      await nobody.get(`${TRANSFERS}/${id}`),
      await nobody.post(`${TRANSFERS}/exports`, { definition: 'shop.Item', format: 'csv' }),
      await nobody.delete(`${TRANSFERS}/${id}`, 1),
    ])
      expect(reply.status).toBe(401);

    const empty = await app.actingAs(app.newUser(), ['nothing']);
    const refused = await empty.post(`${TRANSFERS}/exports`, { definition: 'shop.Item', format: 'csv' });
    expect(refused.status).toBe(403);
    expect(listOf(await empty.get(`${TRANSFERS}/definitions`))).toEqual([]);
    expect(listOf(await reader.get(`${TRANSFERS}/definitions`)).map((row) => row['name'])).toEqual(['shop.Item']);
    const unknown = await reader.post(`${TRANSFERS}/exports`, { definition: 'shop.Nothing', format: 'csv' });
    expect([unknown.status, unknown.body['code']]).toEqual([404, 'TRANSFER_UNKNOWN']);
    await app.close();
  });

  it('Q-10 IO-05 a right that is taken away while the job waits ends the transfer, and no file is made', async () => {
    const { app, make } = await start();
    await make({ name: 'Chair' });
    const user = app.newUser().id;
    const roleId = await createRole(app.db, {
      tenantId: TENANT_A,
      name: 'for a moment',
      permissions: ['shop.item.read'],
    });
    await assignRole(app.db, { tenantId: TENANT_A, userId: user, roleId });
    const client = await app.actingAs(user);
    // The positive case first: with the role the same export is made.
    expect(await exported(app, client, { definition: 'shop.Item' })).toHaveLength(2);

    const before = app.disk.files.size;
    const id = await ask(client, { definition: 'shop.Item' });
    await revokeRole(app.db, { tenantId: TENANT_A, userId: user, roleId });
    await app.runOutbox();
    const ended = await stateOf(client, id);
    expect(ended).toMatchObject({ state: 'failed', error: { code: 'TRANSFER_FORBIDDEN' } });
    expect(ended.file).toBeUndefined();
    expect(app.disk.files.size).toBe(before);
    await app.close();
  });

  it('Q-10 IO-05 an account that is disabled while the job waits ends the transfer, and no file is made', async () => {
    const { app, make } = await start();
    await make({ name: 'Chair' });
    const user = await account(app, TENANT_A, 'leaving-soon', ROLES.reader);
    const client = await app.actingAs(user);
    expect(await exported(app, client, { definition: 'shop.Item' })).toHaveLength(2);

    const before = app.disk.files.size;
    const id = await ask(client, { definition: 'shop.Item' });
    // The roles stay on the account: only the account is closed.
    await disableUser(app.db, { userId: user, reason: 'Left the company', actorId: null });
    await app.runOutbox();
    expect(await stateOf(client, id)).toMatchObject({ state: 'failed', error: { code: 'TRANSFER_FORBIDDEN' } });
    expect(app.disk.files.size).toBe(before);
    await app.close();
  });

  it('IO-01 a field that the caller may not read is no column and is in no file, and with the permission it is', async () => {
    const { app, make } = await start();
    await make({ name: 'Chair', price: PRICE });
    const reader = await app.actingAs(app.newUser(), ['reader']);
    const pricing = await app.actingAs(app.newUser(), ['pricing']);
    expect(await columnsOf(pricing)).toContain('price');
    expect(await columnsOf(reader)).not.toContain('price');

    expect((await exported(app, pricing, { definition: 'shop.Item' })).join('\n')).toContain(String(PRICE));
    const lines = await exported(app, reader, { definition: 'shop.Item' });
    expect(lines.join('\n')).not.toContain(String(PRICE));
    expect(lines[0]?.toLowerCase()).not.toContain('price');
    await app.close();
  });

  it('IO-01 a query on a field that the caller may not read is refused, so that no value can be guessed from the rows', async () => {
    const { app, make } = await start();
    await make({ name: 'Chair', price: PRICE });
    const reader = await app.actingAs(app.newUser(), ['reader']);
    const pricing = await app.actingAs(app.newUser(), ['pricing']);
    for (const query of [{ 'filter[price][gt]': '1' }, { sort: 'price' }]) {
      await ask(pricing, { definition: 'shop.Item', query });
      const refused = await reader.post(`${TRANSFERS}/exports`, { definition: 'shop.Item', format: 'csv', query });
      expect(refused.status, `answered ${JSON.stringify(query)}`).toBeGreaterThanOrEqual(400);
      expect(refused.status, `answered ${JSON.stringify(query)}`).toBeLessThan(500);
    }
    await app.close();
  });

  it('IO-01 a row outside the rows that the caller may read is not exported, also when it is asked for by id', async () => {
    const { app, make } = await start();
    const user = app.newUser().id;
    const mine = await make({ name: 'Mine', owner: user });
    const theirs = await make({ name: 'zz-of-another-owner', owner: uuid7() });
    const own = await app.actingAs(user, ['own']);
    for (const body of [{ definition: 'shop.Item' }, { definition: 'shop.Item', ids: [mine, theirs] }]) {
      const lines = await exported(app, own, body);
      expect(lines).toHaveLength(2);
      expect(lines.join('\n')).toContain('Mine');
      expect(lines.join('\n')).not.toContain('zz-of-another-owner');
    }
    await app.close();
  });

  it('IO-04 a text that a spreadsheet would run as a formula is escaped', async () => {
    const { app, make } = await start();
    for (const name of ['=1+1', '+cmd', '-2', '@SUM(A1)']) await make({ name });
    const reader = await app.actingAs(app.newUser(), ['reader']);
    const text = (await exported(app, reader, { definition: 'shop.Item' })).join('\n');
    for (const name of ["'=1+1", "'+cmd", "'-2", "'@SUM(A1)"]) expect(text).toContain(name);
    expect(text).not.toMatch(/(^|,)"?[=+@-]/m);
    await app.close();
  });

  it('IO-01 IO-04 an XLSX export holds the columns that the caller may read, with formulas escaped', async () => {
    const { app, make } = await start();
    await make({ name: '=1+1', price: PRICE });
    const reader = await app.actingAs(app.newUser(), ['reader']);
    const id = await ask(reader, { definition: 'shop.Item', format: 'xlsx' });
    await app.runOutbox();
    const done = await stateOf(reader, id);
    expect(done, `answered ${JSON.stringify(done)}`).toMatchObject({ state: 'done', rows: 1 });
    const url = new URL(done.file?.url ?? '');
    expect(url.pathname).toMatch(/\.xlsx$/);
    const file = app.disk.files.get(keyOf(url.href));
    const { rows } = await xlsx.read(file?.bytes ?? new Uint8Array(), { maxFileBytes: 1_000_000, maxRows: 10 });
    const headers = (rows[0] ?? []).map((header) => String(header).toLowerCase());
    expect(headers).toContain('name');
    expect(headers).not.toContain('price');
    expect(rows[1]).toContain("'=1+1");
    expect(JSON.stringify(rows)).not.toContain(String(PRICE));
    await app.close();
  });

  it('IO-01 a value that no cell holds ends an XLSX export with that reason, and CSV keeps it', async () => {
    const app = await createTestApp({ open, modules: [users.module, shop, long], roles: ROLES, tenant: TENANT_A });
    const reader = await app.actingAs(app.newUser(), ['reader']);
    const id = await ask(reader, { definition: 'long.notes', format: 'xlsx' });
    await app.runOutbox();
    const failed = await stateOf(reader, id);
    expect(failed, `answered ${JSON.stringify(failed)}`).toMatchObject({
      state: 'failed',
      error: { code: 'TRANSFER_CELL_TOO_LONG' },
    });
    expect(failed.file).toBeUndefined();
    expect((await exported(app, reader, { definition: 'long.notes' }))[1]).toHaveLength(40_000);
    await app.close();
  });

  it('IO-05 the audit says who exported what, and neither it nor the log holds a value of a row', async () => {
    const { app, make } = await start();
    await make({ name: 'zz-name-of-a-row', note: NOTE, price: PRICE });
    const user = app.newUser().id;
    const client = await app.actingAs(user, ['pricing']);
    expect((await exported(app, client, { definition: 'shop.Item' })).join('\n')).toContain(NOTE);
    const entries = await runInUnitOfWork(app.db, (em) => em.find(AuditLog, { action: 'transfer.export' }));
    expect(entries.length).toBeGreaterThanOrEqual(1);
    for (const entry of entries) {
      expect([entry.actorId, entry.tenant]).toEqual([user, TENANT_A]);
      expect(String(entry.data)).toContain('shop.Item');
    }
    const written = `${JSON.stringify(entries)}\n${JSON.stringify(app.logger.lines)}`;
    for (const value of [NOTE, 'zz-name-of-a-row', String(PRICE)]) expect(written).not.toContain(value);
    await app.close();
  });

  it('IO-05 a file is private, under the tenant, with a name that cannot be guessed, and its link lives at most 5 minutes', async () => {
    const { app, make } = await start();
    await make({ name: 'Chair' });
    const reader = await app.actingAs(app.newUser(), ['reader']);
    const keys: string[] = [];
    for (let round = 0; round < 2; round += 1) {
      const id = await ask(reader, { definition: 'shop.Item' });
      await app.runOutbox();
      const { file } = await stateOf(reader, id);
      const url = new URL(file?.url ?? '');
      keys.push(keyOf(url.href));
      expect(keys.at(-1)).toContain(TENANT_A);
      expect(keys.at(-1)?.startsWith('private/')).toBe(true);
      expect(Number(url.searchParams.get('expires')) - Date.now()).toBeLessThanOrEqual(5 * 60_000);
      // The name of the file is not the id of the transfer, which the caller knows.
      expect(keys.at(-1)).not.toContain(id);
    }
    expect(new Set(keys).size).toBe(2);
    await app.close();
  });

  it('IO-05 the link is given only to a caller who may still read all that the file holds', async () => {
    const { app, make } = await start();
    const user = app.newUser().id;
    await make({ name: 'Mine', owner: user, price: PRICE });
    await make({ name: 'zz-of-another-owner', owner: uuid7() });
    const roleOf = async (name: keyof typeof ROLES): Promise<string> => {
      const roleId = await createRole(app.db, { tenantId: TENANT_A, name: `later ${name}`, permissions: ROLES[name] });
      await assignRole(app.db, { tenantId: TENANT_A, userId: user, roleId });
      return roleId;
    };
    let held = await roleOf('pricing');
    const client = await app.actingAs(user);
    const id = await ask(client, { definition: 'shop.Item' });
    await app.runOutbox();
    expect((await stateOf(client, id)).file).toBeDefined();

    // Fewer fields, fewer rows, then nothing: each time the file holds more than the person may read now.
    for (const name of ['reader', 'own', 'nothing'] as const) {
      await revokeRole(app.db, { tenantId: TENANT_A, userId: user, roleId: held });
      held = await roleOf(name);
      const reply = await client.get(`${TRANSFERS}/${id}`);
      expect([reply.status, reply.body['code']], `as ${name}`).toEqual([403, 'TRANSFER_FORBIDDEN']);
      expect(JSON.stringify(reply.body), `as ${name}`).not.toContain('memory://');
    }
    // The person may still delete what they asked for.
    expect((await client.delete(`${TRANSFERS}/${id}`, 1)).status).toBe(204);
    await app.close();
  });

  it('IO-05 a key does not fetch what its person exported with the rights of their roles', async () => {
    const { app, make } = await start();
    await make({ name: 'Chair', price: PRICE });
    const person = await app.actingAs(app.newUser(), ['pricing']);
    const id = await ask(person, { definition: 'shop.Item' });
    await app.runOutbox();
    expect((await stateOf(person, id)).file).toBeDefined();
    for (const grants of ['shop.item.read', 'shop.item.read,shop.item.read-price']) {
      const reply = await person.get(`${TRANSFERS}/${id}`, { 'x-test-grants': grants });
      expect([reply.status, reply.body['code']], `with ${grants}`).toEqual([403, 'TRANSFER_FORBIDDEN']);
    }
    // What a key exported itself it fetches, with the same permissions and not with fewer.
    const key = { 'x-test-grants': 'shop.item.read,shop.item.read-price' };
    const asked = await person.post(`${TRANSFERS}/exports`, { definition: 'shop.Item', format: 'csv' }, key);
    const own = String(dataOf(asked)['id']);
    await app.runOutbox();
    expect((await person.get(`${TRANSFERS}/${own}`, key)).status).toBe(200);
    expect((await person.get(`${TRANSFERS}/${own}`, { 'x-test-grants': 'shop.item.read' })).status).toBe(403);
    await app.close();
  });

  it('IO-05 after the retention the file and the record of a transfer are gone', async () => {
    const { app, make } = await start();
    await make({ name: 'Chair' });
    const reader = await app.actingAs(app.newUser(), ['reader']);
    const id = await ask(reader, { definition: 'shop.Item' });
    await app.runOutbox();
    const key = keyOf((await stateOf(reader, id)).file?.url ?? '');
    // The module is read here, so that a case before it exists fails for what it asks.
    const found: unknown = await import(['..', 'packages', 'transfer', 'src', 'index.ts'].join('/'));
    const prune: unknown = Reflect.get(Object(found), 'pruneTransfers');
    expect(typeof prune).toBe('function');
    const run = async (hours: number): Promise<void> => {
      await Reflect.apply(Object(prune), undefined, [
        { db: app.db, storage: app.services.storage, now: new Date(Date.now() + hours * 3_600_000) },
      ]);
    };
    await run(23);
    expect(app.disk.files.has(key)).toBe(true);
    await run(25);
    expect(app.disk.files.has(key)).toBe(false);
    expect((await reader.get(`${TRANSFERS}/${id}`)).status).toBe(404);
    await app.close();
  });

  it('IO-05 a caller with a key exports only what the key may do', async () => {
    const { app, make } = await start();
    await make({ name: 'Chair', price: PRICE });
    const user = app.newUser().id;
    const person = await app.actingAs(user, ['pricing']);
    expect((await exported(app, person, { definition: 'shop.Item' })).join('\n')).toContain(String(PRICE));
    // The same person through a key that may read items, and not their price: the job runs as the key.
    const key = { 'x-test-grants': 'shop.item.read' };
    const reply = await person.post(`${TRANSFERS}/exports`, { definition: 'shop.Item', format: 'csv' }, key);
    expect(reply.status, `answered ${JSON.stringify(reply.body)}`).toBe(202);
    await app.runOutbox();
    const done = await stateOf(person, String(dataOf(reply)['id']));
    expect(textAt(app, done.file?.url ?? '')).not.toContain(String(PRICE));
    await app.close();
  });

  it('DATA-19 an export of people holds those of the tenant only, and needs users.read', async () => {
    const { app } = await start();
    await account(app, TENANT_A, 'anna-of-a', []);
    await account(app, TENANT_B, 'zz-bob-of-b', []);
    const admin = await app.actingAs(app.newUser(), ['admin']);
    const text = (await exported(app, admin, { definition: 'users.people' })).join('\n');
    expect(text).toContain('anna-of-a@example.test');
    expect(text).not.toContain('zz-bob-of-b');
    expect(text.toLowerCase()).not.toContain('password');

    const reader = await app.actingAs(app.newUser(), ['reader']);
    expect((await reader.post(`${TRANSFERS}/exports`, { definition: 'users.people', format: 'csv' })).status).toBe(403);
    await app.close();
  });
});
