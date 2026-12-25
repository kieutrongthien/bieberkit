/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/index.test.ts
 * @description Tests of the custom-fields plugin on SQLite, PostgreSQL and MySQL: definitions, the check of a write, the rights, equality and purge (CF-01 to CF-06).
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
import { AuditLog, runAsTenant } from '@bieberkit/data/orm';
import { createTestApp, describeDialects } from '@bieberkit/testing';
import type { Client, Reply, TestApp } from '@bieberkit/testing';
import plugin, { customFields } from './index.ts';
import { boundOf } from './services/bound.ts';

const Invoice = defineEntity({
  name: 'sales.Invoice',
  table: 'sales_invoices',
  tenant: true,
  fields: { id: f.id(), number: f.string({ max: 20 }) },
  api: { list: true, get: true, create: true, update: true },
});
const Order = defineEntity({
  name: 'sales.Order',
  table: 'sales_orders',
  tenant: true,
  fields: { id: f.id(), number: f.string({ max: 20 }) },
  api: { list: true, get: true, create: true },
});
const OPT_IN = customFields({
  entity: 'sales.Invoice',
  read: 'sales.invoice.read-custom',
  update: 'sales.invoice.write-custom',
});
const sales = defineModule({ name: 'sales', entities: [Invoice, Order], extends: { 'sales.Invoice': OPT_IN } });

const DEFINITIONS = '/api/v1/custom-fields/definitions';
const INVOICES = '/api/v1/sales/invoices';
const OTHER_TENANT = '01900000-0000-7000-8000-0000000000bb';
const INVOICE = ['sales.invoice.read', 'sales.invoice.create', 'sales.invoice.update'];
const CUSTOM = ['sales.invoice.read-custom', 'sales.invoice.write-custom'];
const ROLES = {
  manager: ['custom-fields.read', 'custom-fields.manage', ...INVOICE, ...CUSTOM],
  editor: ['custom-fields.read', ...INVOICE, ...CUSTOM],
  plain: ['custom-fields.read', ...INVOICE],
  reader: ['sales.invoice.read'],
  blind: ['custom-fields.read'],
};

const dataOf = (reply: Reply): Record<string, unknown> => Object(reply.body['data']);
const listOf = (reply: Reply): Record<string, unknown>[] => {
  const data = reply.body['data'];
  return Array.isArray(data) ? data.map((row: unknown) => Object(row)) : [];
};
const errorPaths = (reply: Reply): string[] => {
  const errors = reply.body['errors'];
  return Array.isArray(errors) ? errors.map((issue: unknown) => String(Reflect.get(Object(issue), 'path'))) : [];
};

const found = async (client: Client, query: string, entity = 'sales.Invoice'): Promise<Reply> =>
  client.get(`/api/v1/custom-fields/${entity}/records?${query}`);
const numbers = (reply: Reply): string[] =>
  listOf(reply)
    .map((row) => String(row['number']))
    .toSorted((a, b) => a.localeCompare(b));

describeDialects('MOD-10 custom fields', ({ open }) => {
  async function world(extra: { modules?: ReturnType<typeof defineModule>[] } = {}) {
    const app = await createTestApp({ modules: [plugin.module, sales, ...(extra.modules ?? [])], open, roles: ROLES });
    const as = (role: string, of: TestApp = app): Promise<Client> => of.actingAs(of.newUser(), [role]);
    const manager = await as('manager');
    const define = (body: Record<string, unknown>, client: Client = manager): Promise<Reply> =>
      client.post(DEFINITIONS, {
        entity: 'sales.Invoice',
        label: { en: typeof body['key'] === 'string' && body['key'] !== '' ? body['key'] : 'Label' },
        ...body,
      });
    const made = async (body: Record<string, unknown>): Promise<Record<string, unknown>> => {
      const reply = await define(body);
      expect(reply.status === 201 ? 201 : JSON.stringify(reply.body)).toBe(201);
      return dataOf(reply);
    };
    const invoice = (number: string, values?: Record<string, unknown>, client: Client = manager): Promise<Reply> =>
      client.post(INVOICES, { number, ...(values === undefined ? {} : { customFields: values }) });
    const read = async (id: unknown, client: Client = manager): Promise<Record<string, unknown>> =>
      dataOf(await client.get(`${INVOICES}/${String(id)}`));
    return { app, as, manager, define, made, invoice, read };
  }

  /** Four kinds of value in one place, for the cases that need records to find. */
  async function stocked() {
    const w = await world();
    await w.made({ key: 'color', type: 'select', options: ['red', 'green'] });
    await w.made({ key: 'size', type: 'number' });
    await w.made({ key: 'vip', type: 'boolean' });
    await w.made({ key: 'since', type: 'date' });
    await w.made({ key: 'note', type: 'text' });
    const ids: Record<string, string> = {};
    for (const [number, values] of [
      ['A', { color: 'red', size: 5, vip: true }],
      ['B', { color: 'green', size: 5 }],
      ['C', { color: 'red', size: 7, vip: false }],
    ] as const) {
      const reply = await w.invoice(number, values);
      expect(reply.status === 201 ? 201 : JSON.stringify(reply.body)).toBe(201);
      ids[number] = String(dataOf(reply)['id']);
    }
    return { ...w, ids };
  }

  // CF-05 comes first because it settles whether one query does the equality on all three dialects.
  it('CF-05 finds the records whose value of a key equals what is asked, for a select, a number and a boolean', async () => {
    const { app, manager } = await stocked();
    expect(numbers(await found(manager, 'filter[color][eq]=red'))).toEqual(['A', 'C']);
    expect(numbers(await found(manager, 'filter[color][eq]=green'))).toEqual(['B']);
    expect(numbers(await found(manager, 'filter[size][eq]=5'))).toEqual(['A', 'B']);
    expect(numbers(await found(manager, 'filter[vip][eq]=true'))).toEqual(['A']);
    expect(numbers(await found(manager, 'filter[vip][eq]=false'))).toEqual(['C']);
    expect(numbers(await found(manager, 'filter[color][eq]=red&filter[size][eq]=7'))).toEqual(['C']);
    await app.close();
  });

  it('CF-05 answers the rows of the entity list, with the values, in the shape that the list has', async () => {
    const { app, manager, ids } = await stocked();
    const reply = await found(manager, 'filter[size][eq]=7');
    expect(reply.status).toBe(200);
    expect(listOf(reply)).toMatchObject([
      { id: ids['C'], number: 'C', customFields: { color: 'red', size: 7, vip: false } },
    ]);
    await app.close();
  });

  it('CF-05 refuses any other operator, a key that is no active definition and a value that does not fit, with CUSTOM_FIELD_FILTER_UNSUPPORTED', async () => {
    const { app, manager } = await stocked();
    for (const query of [
      'filter[size][gt]=5',
      'filter[size][in]=5,7',
      'filter[color][ne]=red',
      'filter[note][lt]=b',
      'filter[nobody][eq]=1',
      'filter[size][eq]=abc',
      'filter[vip][eq]=maybe',
      'filter[since][eq]=yesterday',
      'filter[color][eq]=blue',
      'q=red',
      '',
    ]) {
      const reply = await found(manager, query);
      expect({ query, status: reply.status, code: reply.body['code'] }).toEqual({
        query,
        status: 400,
        code: 'CUSTOM_FIELD_FILTER_UNSUPPORTED',
      });
    }
    await app.close();
  });

  it('CF-05 asks nothing of an entity that did not opt in, and nothing of one that is not there', async () => {
    const { app, manager } = await stocked();
    for (const entity of ['sales.Order', 'sales.Nobody']) {
      const reply = await found(manager, 'filter[color][eq]=red', entity);
      expect({ entity, status: reply.status, code: reply.body['code'] }).toEqual({
        entity,
        status: 422,
        code: 'CUSTOM_FIELD_ENTITY_UNKNOWN',
      });
    }
    await app.close();
  });

  it('CF-05 another tenant finds none of these records, and its own key of the same name is its own', async () => {
    const { app } = await stocked();
    const other = app.withTenant(OTHER_TENANT);
    const theirs = await other.actingAs(other.newUser(), ['manager']);
    expect((await found(theirs, 'filter[color][eq]=red')).body['code']).toBe('CUSTOM_FIELD_FILTER_UNSUPPORTED');
    const made = await theirs.post(DEFINITIONS, {
      entity: 'sales.Invoice',
      key: 'color',
      label: { en: 'Color' },
      type: 'select',
      options: ['red'],
    });
    expect(made.status).toBe(201);
    const reply = await found(theirs, 'filter[color][eq]=red');
    expect(reply.status).toBe(200);
    expect(listOf(reply)).toEqual([]);
    await app.close();
  });

  it('CF-05 needs the right to list the entity and the right to read the values: a caller who may not read them cannot learn them by a filter', async () => {
    const { app, as } = await stocked();
    expect((await found(await as('blind'), 'filter[color][eq]=red')).status).toBe(403);
    expect((await found(await as('editor'), 'filter[color][eq]=red')).status).toBe(200);
    expect((await found(await as('plain'), 'filter[color][eq]=red')).status).toBe(403);
    const reader = await as('reader');
    expect((await found(reader, 'filter[color][eq]=red')).status).toBe(403);
    await app.close();
  });

  it('CF-01 an entity that opted in reads customFields as null until a value is written; one that did not has no such field', async () => {
    const { app, manager, invoice, read } = await world();
    const reply = await invoice('N-1');
    expect(reply.status).toBe(201);
    expect((await read(dataOf(reply)['id']))['customFields']).toBeNull();
    const order = await manager.post('/api/v1/sales/orders', { number: 'O-1', customFields: { a: 1 } });
    expect(order.status).toBe(400);
    await app.close();
  });

  it('CF-01 a definition for an entity that did not opt in, or that no module declares, is CUSTOM_FIELD_ENTITY_UNKNOWN', async () => {
    const { app, define } = await world();
    for (const entity of ['sales.Order', 'sales.Nobody', 'nope']) {
      const reply = await define({ entity, key: 'color', type: 'text' });
      expect({ entity, status: reply.status, code: reply.body['code'] }).toEqual({
        entity,
        status: 422,
        code: 'CUSTOM_FIELD_ENTITY_UNKNOWN',
      });
    }
    await app.close();
  });

  it('CF-01 an entity that no module declares, and an entity opted in twice, stop the boot with the codes of the extensions', async () => {
    const ghost = defineModule({
      name: 'ghost',
      extends: { 'sales.Nobody': customFields({ entity: 'sales.Nobody' }) },
    });
    await expect(createTestApp({ modules: [plugin.module, sales, ghost], open })).rejects.toMatchObject({
      code: 'DATA_EXTENSION_TARGET_UNKNOWN',
    });
    const twice = defineModule({
      name: 'twice',
      extends: { 'sales.Invoice': customFields({ entity: 'sales.Invoice' }) },
    });
    await expect(createTestApp({ modules: [plugin.module, sales, twice], open })).rejects.toMatchObject({
      code: 'DATA_EXTENSION_TABLE_CLASH',
    });
  });

  it('CF-02 makes a definition and lists the active ones of an entity by position', async () => {
    const { app, made, manager } = await world();
    await made({ key: 'size', type: 'number', position: 2 });
    const color = await made({ key: 'color', type: 'select', options: ['red', 'green'], required: true, position: 1 });
    expect(color).toMatchObject({
      entity: 'sales.Invoice',
      key: 'color',
      label: { en: 'color' },
      type: 'select',
      options: ['red', 'green'],
      required: true,
      position: 1,
    });
    const listed = await manager.get(`${DEFINITIONS}?entity=sales.Invoice`);
    expect(listOf(listed).map((row) => row['key'])).toEqual(['color', 'size']);
    expect((await manager.get(`${DEFINITIONS}?entity=sales.Order`)).status).toBe(422);
    await app.close();
  });

  it('CF-02 refuses a key that is not camelCase, is longer than 40 characters, or is a field of the entity, with CUSTOM_FIELD_KEY_INVALID', async () => {
    const { app, define } = await world();
    for (const key of [
      'Bad',
      'bad-key',
      'bad key',
      '1st',
      '',
      'a'.repeat(41),
      'id',
      'number',
      'customFields',
      'version',
    ]) {
      const reply = await define({ key, type: 'text' });
      expect({ key, status: reply.status, code: reply.body['code'] }).toEqual({
        key,
        status: 422,
        code: 'CUSTOM_FIELD_KEY_INVALID',
      });
    }
    await app.close();
  });

  it('CF-02 needs an English label, one to 50 options of at most 100 characters for a select, and no options for the other types', async () => {
    const { app, define } = await world();
    const refused = async (body: Record<string, unknown>): Promise<number> => (await define(body)).status;
    expect(await refused({ key: 'a', type: 'text', label: { vi: 'Nhãn' } })).toBeGreaterThanOrEqual(400);
    expect(await refused({ key: 'a', type: 'select' })).toBeGreaterThanOrEqual(400);
    expect(await refused({ key: 'a', type: 'select', options: [] })).toBeGreaterThanOrEqual(400);
    expect(await refused({ key: 'a', type: 'select', options: ['x'.repeat(101)] })).toBeGreaterThanOrEqual(400);
    expect(
      await refused({ key: 'a', type: 'select', options: Array.from({ length: 51 }, (_, n) => `o${String(n)}`) }),
    ).toBeGreaterThanOrEqual(400);
    expect(await refused({ key: 'a', type: 'select', options: ['x', 'x'] })).toBeGreaterThanOrEqual(400);
    expect(await refused({ key: 'a', type: 'number', options: ['x'] })).toBeGreaterThanOrEqual(400);
    expect(await refused({ key: 'a', type: 'money' })).toBeGreaterThanOrEqual(400);
    expect(await refused({ key: 'a', type: 'select', options: ['x'.repeat(100)], label: { en: 'A', vi: 'Á' } })).toBe(
      201,
    );
    await app.close();
  });

  it('CF-02 a key is used once for an entity in a tenant (CUSTOM_FIELD_KEY_TAKEN), and another tenant may use it', async () => {
    const { app, define, made } = await world();
    await made({ key: 'color', type: 'text' });
    const again = await define({ key: 'color', type: 'number' });
    expect({ status: again.status, code: again.body['code'] }).toEqual({ status: 409, code: 'CUSTOM_FIELD_KEY_TAKEN' });
    const other = app.withTenant(OTHER_TENANT);
    const theirs = await other.actingAs(other.newUser(), ['manager']);
    expect((await define({ key: 'color', type: 'number' }, theirs)).status).toBe(201);
    expect(listOf(await theirs.get(`${DEFINITIONS}?entity=sales.Invoice`))).toHaveLength(1);
    await app.close();
  });

  it('CF-02 a tenant lists its definitions only, and reading needs custom-fields.read while writing needs custom-fields.manage', async () => {
    const { app, as, made } = await world();
    await made({ key: 'color', type: 'text' });
    const other = app.withTenant(OTHER_TENANT);
    const theirs = await other.actingAs(other.newUser(), ['manager']);
    expect(listOf(await theirs.get(`${DEFINITIONS}?entity=sales.Invoice`))).toEqual([]);
    const editor = await as('editor');
    expect(listOf(await editor.get(`${DEFINITIONS}?entity=sales.Invoice`))).toHaveLength(1);
    expect(
      (await editor.post(DEFINITIONS, { entity: 'sales.Invoice', key: 'x', label: { en: 'X' }, type: 'text' })).status,
    ).toBe(403);
    expect((await (await as('reader')).get(`${DEFINITIONS}?entity=sales.Invoice`)).status).toBe(403);
    await app.close();
  });

  it('CF-03 keeps each kind of value as it was written, and reads it back from the record', async () => {
    const { app, made, invoice, read } = await world();
    await made({ key: 'note', type: 'text' });
    await made({ key: 'size', type: 'number' });
    await made({ key: 'since', type: 'date' });
    await made({ key: 'vip', type: 'boolean' });
    await made({ key: 'color', type: 'select', options: ['red', 'green'] });
    const values = { note: 'Giao hàng buổi sáng — Hà Nội', size: 12.5, since: '2026-12-01', vip: true, color: 'red' };
    const reply = await invoice('N-1', values);
    expect(reply.status === 201 ? 201 : JSON.stringify(reply.body)).toBe(201);
    expect((await read(dataOf(reply)['id']))['customFields']).toEqual(values);
    await app.close();
  });

  it.each([
    ['note', 5],
    ['note', 'x'.repeat(4001)],
    ['size', '12'],
    ['size', 'abc'],
    ['since', '01/12/2026'],
    ['since', '2026-13-40'],
    ['vip', 'yes'],
    ['color', 'blue'],
    ['color', 3],
    ['ghost', 1],
  ])('CF-03 refuses %s = %j with a problem at body.customFields.<key>', async (key, value) => {
    const { app, made, invoice } = await world();
    await made({ key: 'note', type: 'text' });
    await made({ key: 'size', type: 'number' });
    await made({ key: 'since', type: 'date' });
    await made({ key: 'vip', type: 'boolean' });
    await made({ key: 'color', type: 'select', options: ['red', 'green'] });
    const reply = await invoice('N-1', { [key]: value });
    expect(reply.status).toBe(400);
    expect(errorPaths(reply)).toEqual([`body.customFields.${key}`]);
    await app.close();
  });

  it('CF-03 asks for a required key whenever customFields is sent, and refuses null for it', async () => {
    const { app, made, invoice } = await world();
    await made({ key: 'region', type: 'text', required: true });
    await made({ key: 'note', type: 'text' });
    const empty = await invoice('N-1', { note: 'x' });
    expect({ status: empty.status, paths: errorPaths(empty) }).toEqual({
      status: 400,
      paths: ['body.customFields.region'],
    });
    expect(errorPaths(await invoice('N-2', { region: null }))).toEqual(['body.customFields.region']);
    expect((await invoice('N-3', { region: 'north' })).status).toBe(201);
    await app.close();
  });

  it('SCH-09 white space is no value of a required key, and is left alone in one that is not', async () => {
    const { app, made, invoice } = await world();
    await made({ key: 'region', type: 'text', required: true });
    await made({ key: 'note', type: 'text' });
    expect(errorPaths(await invoice('N-1', { region: '  ' }))).toEqual(['body.customFields.region']);
    expect((await invoice('N-2', { region: 'north', note: '  ' })).status).toBe(201);
    await app.close();
  });

  it('CF-03 a create that leaves customFields out is not checked, which is a known limit: the check runs on a field that is sent', async () => {
    const { app, made, invoice } = await world();
    await made({ key: 'region', type: 'text', required: true });
    expect((await invoice('N-1')).status).toBe(201);
    await app.close();
  });

  it('CF-03 an update replaces the object, and a null for a key that is not required is stored as null, which reads as no value', async () => {
    const { app, made, invoice, read, manager } = await world();
    await made({ key: 'color', type: 'select', options: ['red', 'green'] });
    await made({ key: 'size', type: 'number' });
    const created = await invoice('N-1', { color: 'red', size: 3 });
    const id = String(dataOf(created)['id']);
    const url = `${INVOICES}/${id}`;
    let version = Number(dataOf(created)['version']);
    const replaced = await manager.patch(url, { customFields: { size: 9 } }, version);
    expect(replaced.status === 200 ? 200 : JSON.stringify(replaced.body)).toBe(200);
    expect((await read(id))['customFields']).toEqual({ size: 9 });
    version = Number(dataOf(replaced)['version']);
    const cleared = await manager.patch(url, { customFields: { size: null, color: 'green' } }, version);
    expect(cleared.status).toBe(200);
    expect((await read(id))['customFields']).toEqual({ size: null, color: 'green' });
    await app.close();
  });

  it('CF-03 a definition that is made at runtime applies to the next write, and one that is archived no longer asks for its key but still checks a value that is sent', async () => {
    const { app, made, invoice, manager } = await world();
    expect(errorPaths(await invoice('N-1', { late: 'x' }))).toEqual(['body.customFields.late']);
    const late = await made({ key: 'late', type: 'text' });
    expect((await invoice('N-2', { late: 'x' })).status).toBe(201);
    expect((await manager.delete(`${DEFINITIONS}/${String(late['id'])}`, Number(late['version']))).status).toBe(204);
    // The value that is stored may be sent back (an update replaces the object); a value of the wrong type is still refused.
    expect((await invoice('N-3', { late: 'x' })).status).toBe(201);
    expect(errorPaths(await invoice('N-4', { late: 5 }))).toEqual(['body.customFields.late']);
    await app.close();
  });

  it('CF-03 the definitions of another tenant do not apply here', async () => {
    const { app, made } = await world();
    await made({ key: 'color', type: 'text' });
    const other = app.withTenant(OTHER_TENANT);
    const theirs = await other.actingAs(other.newUser(), ['manager']);
    const reply = await theirs.post(INVOICES, { number: 'T-1', customFields: { color: 'red' } });
    expect(reply.status).toBe(400);
    expect(errorPaths(reply)).toEqual(['body.customFields.color']);
    await app.close();
  });

  it('CF-04 a caller without the permission of the field neither reads the values nor writes them', async () => {
    const { app, as, made, invoice } = await world();
    await made({ key: 'color', type: 'text' });
    const created = await invoice('N-1', { color: 'red' });
    const id = String(dataOf(created)['id']);
    const plain = await as('plain');
    const seen = dataOf(await plain.get(`${INVOICES}/${id}`));
    expect(seen['number']).toBe('N-1');
    expect(Object.keys(seen)).not.toContain('customFields');
    expect((await plain.post(INVOICES, { number: 'N-2', customFields: { color: 'x' } })).status).toBe(403);
    expect((await plain.post(INVOICES, { number: 'N-3' })).status).toBe(201);
    const blind = await as('reader');
    expect(Object.keys(dataOf(await blind.get(`${INVOICES}/${id}`)))).not.toContain('customFields');
    await app.close();
  });

  it('CF-06 archiving a definition keeps the stored values, lets them be sent back and refuses a wrong value for the key, and the manager still sees it as archived', async () => {
    const { app, made, invoice, read, manager } = await world();
    const color = await made({ key: 'color', type: 'text' });
    await made({ key: 'size', type: 'number' });
    const created = await invoice('N-1', { color: 'red', size: 4 });
    const id = String(dataOf(created)['id']);
    expect((await manager.delete(`${DEFINITIONS}/${String(color['id'])}`, Number(color['version']))).status).toBe(204);
    expect((await read(id))['customFields']).toEqual({ color: 'red', size: 4 });
    expect(listOf(await manager.get(`${DEFINITIONS}?entity=sales.Invoice`)).map((row) => row['key'])).toEqual(['size']);
    const all = listOf(await manager.get(`${DEFINITIONS}?entity=sales.Invoice&includeArchived=true`));
    expect(all.map((row) => [row['key'], row['archived']])).toEqual([
      ['color', true],
      ['size', false],
    ]);
    expect((await invoice('N-2', { color: 'x' })).status).toBe(201);
    expect(errorPaths(await invoice('N-3', { color: 3 }))).toEqual(['body.customFields.color']);
    await app.close();
  });

  it('CF-06 a purge removes the key from the records of the tenant and leaves the other keys and the other tenants alone, then removes the definition', async () => {
    const { app, made, invoice, read, manager, as } = await world();
    const color = await made({ key: 'color', type: 'text' });
    await made({ key: 'size', type: 'number' });
    const a = dataOf(await invoice('A', { color: 'red', size: 1 }))['id'];
    const b = dataOf(await invoice('B', { color: 'green' }))['id'];
    const other = app.withTenant(OTHER_TENANT);
    const theirs = await other.actingAs(other.newUser(), ['manager']);
    await theirs.post(DEFINITIONS, { entity: 'sales.Invoice', key: 'color', label: { en: 'Color' }, type: 'text' });
    const foreign = dataOf(await theirs.post(INVOICES, { number: 'T', customFields: { color: 'blue' } }))['id'];
    const url = `${DEFINITIONS}/${String(color['id'])}`;
    expect((await manager.post(`${url}/purge`, {})).body['code']).toBe('CUSTOM_FIELD_NOT_ARCHIVED');
    expect((await manager.delete(url, Number(color['version']))).status).toBe(204);
    expect((await (await as('editor')).post(`${url}/purge`, {})).status).toBe(403);
    expect((await manager.post(`${url}/purge`, {})).status).toBe(202);
    await app.queue.settle();
    expect((await read(a))['customFields']).toEqual({ size: 1 });
    expect((await read(b))['customFields']).toEqual({});
    expect((await read(foreign, theirs))['customFields']).toEqual({ color: 'blue' });
    const gone = listOf(await manager.get(`${DEFINITIONS}?entity=sales.Invoice&includeArchived=true`));
    expect(gone.map((row) => row['key'])).toEqual(['size']);
    await app.close();
  });

  it('CF-06 a purge that is asked twice does the work once, and the audit entry holds the key and the count and no value', async () => {
    const { app, made, invoice, manager } = await world();
    const color = await made({ key: 'color', type: 'text' });
    await invoice('A', { color: 'secret-red' });
    await invoice('B', { color: 'secret-green' });
    const url = `${DEFINITIONS}/${String(color['id'])}`;
    await manager.delete(url, Number(color['version']));
    await manager.post(`${url}/purge`, {});
    await manager.post(`${url}/purge`, {});
    await app.queue.settle();
    const rows = await runAsTenant(app.tenant, () =>
      app.db.fork().find(AuditLog, { action: 'custom-fields.purge' }, { orderBy: { id: 'asc' } }),
    );
    expect(rows).toHaveLength(1);
    const data = String(rows[0]?.data);
    expect(data).toContain('sales.Invoice');
    expect(data).toContain('color');
    expect(JSON.parse(data)).toMatchObject({ records: 2 });
    for (const value of ['secret-red', 'secret-green']) expect(data).not.toContain(value);
    await app.close();
  });

  it('CF-06 a purge works in batches, and the records of every batch lose the key', async () => {
    const { app, made, invoice, read, manager } = await world();
    const color = await made({ key: 'color', type: 'text' });
    const ids: string[] = [];
    for (const number of ['A', 'B', 'C', 'D', 'E']) {
      ids.push(String(dataOf(await invoice(number, { color: 'red' }))['id']));
    }
    await manager.delete(`${DEFINITIONS}/${String(color['id'])}`, Number(color['version']));
    await boundOf().runPurge({ id: String(color['id']), tenantId: app.tenant }, { batch: 2 });
    for (const id of ids) expect((await read(id))['customFields']).toEqual({});
    const rows = await runAsTenant(app.tenant, () => app.db.fork().find(AuditLog, { action: 'custom-fields.purge' }));
    expect(JSON.parse(String(rows[0]?.data))).toMatchObject({ records: 5 });
    await app.close();
  });

  it('CF-05 a filter that matches more records than the plugin looks at is CUSTOM_FIELD_FILTER_TOO_WIDE', async () => {
    const { app } = await stocked();
    const ask = (widest: number): Promise<unknown> =>
      runAsTenant(app.tenant, () =>
        boundOf().records(
          {
            entity: 'sales.Invoice',
            filters: [{ key: 'color', value: 'red' }],
            access: { allowed: true, readable: new Set(['number', 'customFields']) },
            pageSize: 10,
          },
          { widest },
        ),
      );
    await expect(ask(1)).rejects.toMatchObject({ code: 'CUSTOM_FIELD_FILTER_TOO_WIDE', status: 422 });
    await expect(ask(2)).resolves.toMatchObject({ rows: expect.any(Array) });
    await app.close();
  });
});
