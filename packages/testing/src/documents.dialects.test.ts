/**
 * BieberKit
 *
 * @file        packages/testing/src/documents.dialects.test.ts
 * @description Tests of the printable documents on the three dialects: who may ask, in which tenant, as whom the job runs, where the PDF is kept and who may read it (MOD-14, DOC-01 to DOC-08).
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
import { assignRole, createRole, revokeRole } from '@bieberkit/auth';
import { defineModule } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';
import { AuditLog, runAsTenant } from '@bieberkit/data/orm';
import { defineDocument, pruneRenders } from '@bieberkit/documents';
import { createReactPdf } from '@bieberkit/documents/react-pdf';
import { charactersOf, pdfText } from '@bieberkit/documents/testing';
import { createWorkerPool } from '@bieberkit/queue';
import type { DocumentRenderer, RenderTask } from '@bieberkit/documents';
import { createTestApp, describeDialects } from './index.ts';
import type { Client } from './index.ts';

const Invoice = defineEntity({
  name: 'sales.Invoice',
  table: 'sales_invoices',
  tenant: true,
  fields: {
    id: f.id(),
    number: f.string({ max: 20 }),
    customer: f.string({ max: 80 }),
    note: f.text({ max: 200 }).optional(),
  },
  permissions: { fields: { note: { read: 'sales.invoice.read-note' } } },
  api: { list: true, get: true, create: true, delete: true },
});

const invoice = defineDocument({
  name: 'sales.invoice',
  entity: 'sales.Invoice',
  permission: 'sales.invoice.print',
  template: new URL('file:///srv/app/documents/invoice.ts'),
  label: { en: 'Invoice', vi: 'Hóa đơn' },
});
const sales = defineModule({ name: 'sales', entities: [Invoice], documents: [invoice] });

const DOCUMENTS = '/api/v1/documents';
const OTHER_TENANT = '01900000-0000-7000-8000-0000000000bb';
const ROLES = {
  printer: ['sales.invoice.read', 'sales.invoice.read-note', 'sales.invoice.print'],
  plain: ['sales.invoice.read', 'sales.invoice.print'],
  reader: ['sales.invoice.read'],
  blind: ['sales.invoice.print'],
};

/** What the job gave the renderer, and a PDF that is only a few bytes: the renderer is tested by itself in `@bieberkit/documents`. */
function recorder(): { tasks: RenderTask[]; renderer: DocumentRenderer } {
  const tasks: RenderTask[] = [];
  return {
    tasks,
    renderer: {
      render: async (task) => {
        tasks.push(task);
        return new TextEncoder().encode(`%PDF-1.7 ${task.document}`);
      },
    },
  };
}

const idOf = (reply: { body: Record<string, unknown> }): string =>
  String(Reflect.get(Object(reply.body['data']), 'id'));
const dataOf = (reply: { body: Record<string, unknown> }): Record<string, unknown> => Object(reply.body['data']);

const print = (client: Client, id: string, language?: string) =>
  client.post(`${DOCUMENTS}/sales.invoice/${id}`, language === undefined ? {} : { language });

describeDialects('MOD-14 printable documents', ({ open }) => {
  async function boot(extra: { renderer?: DocumentRenderer } = {}) {
    const seen = recorder();
    const app = await createTestApp({
      modules: [sales],
      open,
      roles: ROLES,
      documents: { renderer: extra.renderer ?? seen.renderer },
    });
    const [row] = await app
      .factory(Invoice)
      .createMany(1, { number: 'INV-1', customer: 'Nguyễn Thị Hà', note: 'secret note' });
    const as = (role: string): Promise<Client> => app.actingAs(app.newUser(), [role]);
    return { app, seen, id: String(row?.['id']), as };
  }

  it('DOC-01 the permission of a document is one of the permissions of the app', async () => {
    const { app } = await boot();
    expect(app.services.permissions).toContain('sales.invoice.print');
    await app.close();
  });

  it('DOC-01 two documents of one name, or a document of an entity that no module declares, stop the boot with DOCUMENT_DEF_INVALID', async () => {
    const twice = defineModule({ name: 'again', documents: [invoice] });
    await expect(createTestApp({ modules: [sales, twice], open })).rejects.toMatchObject({
      code: 'DOCUMENT_DEF_INVALID',
    });
    const lost = defineDocument({
      name: 'sales.receipt',
      entity: 'sales.Receipt',
      permission: 'sales.receipt.print',
      template: new URL('file:///srv/app/documents/receipt.ts'),
      label: { en: 'Receipt' },
    });
    await expect(
      createTestApp({ modules: [defineModule({ name: 'sales', entities: [Invoice], documents: [lost] })], open }),
    ).rejects.toMatchObject({ code: 'DOCUMENT_DEF_INVALID' });
  });

  it('DOC-02 the list of documents has only those that the caller may print, and none for a caller who may not', async () => {
    const { app, as } = await boot();
    const listed = async (role: string): Promise<string[]> => {
      const reply = await (await as(role)).get(`${DOCUMENTS}/definitions`);
      expect(reply.status).toBe(200);
      const data: unknown = reply.body['data'];
      return Array.isArray(data) ? data.map((item: unknown) => String(Reflect.get(Object(item), 'name'))) : [];
    };
    expect(await listed('printer')).toEqual(['sales.invoice']);
    expect(await listed('reader')).toEqual([]);
    await app.close();
  });

  it('DOC-02 a project that declares no document still answers the list, with none, so the form of an entity has no 404 to read', async () => {
    const app = await createTestApp({
      modules: [defineModule({ name: 'sales', entities: [Invoice] })],
      open,
      roles: ROLES,
    });
    const reply = await (await app.actingAs(app.newUser(), ['printer'])).get(`${DOCUMENTS}/definitions`);
    expect([reply.status, reply.body]).toEqual([200, { data: [] }]);
    await app.close();
  });

  it('DOC-02 a caller without the permission is refused with 403 and nothing is queued', async () => {
    const { app, seen, id, as } = await boot();
    const reply = await print(await as('reader'), id);
    expect(reply.status).toBe(403);
    await app.runOutbox();
    expect(seen.tasks).toEqual([]);
    expect((await app.anonymous().post(`${DOCUMENTS}/sales.invoice/${id}`, {})).status).toBe(401);
    await app.close();
  });

  it('DOC-02 a document that does not exist is 404 with DOCUMENT_UNKNOWN', async () => {
    const { app, id, as } = await boot();
    const reply = await (await as('printer')).post(`${DOCUMENTS}/sales.nothing/${id}`, {});
    expect(reply.status).toBe(404);
    expect(reply.body['code']).toBe('DOCUMENT_UNKNOWN');
    await app.close();
  });

  it('DOC-02 a record that does not exist, a record that is no id, and a record of another tenant are all 404', async () => {
    const { app, id, as } = await boot();
    const printer = await as('printer');
    for (const missing of ['01900000-0000-7000-8000-000000000001', 'not-an-id']) {
      expect((await print(printer, missing)).status).toBe(404);
    }
    const other = app.withTenant(OTHER_TENANT);
    const foreign = await other.actingAs(other.newUser(), ['printer']);
    expect((await print(foreign, id)).status).toBe(404);
    await app.close();
  });

  it('DOC-02 a caller who may print but may not read the entity gets 404, as an entity route answers', async () => {
    const { app, id, as } = await boot();
    expect((await print(await as('blind'), id)).status).toBe(404);
    await app.close();
  });

  it('DOC-03 the request answers 202 with an id and the render is queued after the commit, not run in the request', async () => {
    const { app, seen, id, as } = await boot();
    const printer = await as('printer');
    const reply = await print(printer, id);
    expect(reply.status).toBe(202);
    expect(seen.tasks).toEqual([]);
    expect(dataOf(await printer.get(`${DOCUMENTS}/renders/${idOf(reply)}`))['state']).toBe('rendering');
    await app.runOutbox();
    expect(seen.tasks).toHaveLength(1);
    expect(dataOf(await printer.get(`${DOCUMENTS}/renders/${idOf(reply)}`))['state']).toBe('done');
    await app.close();
  });

  it('DOC-03 a language that is no language code is refused with 400, and a language that is asked for reaches the template', async () => {
    const { app, seen, id, as } = await boot();
    const printer = await as('printer');
    for (const language of ['', 'x', '__proto__', 'english'])
      expect((await print(printer, id, language)).status).toBe(400);
    expect((await print(printer, id, 'vi')).status).toBe(202);
    expect((await print(printer, id)).status).toBe(202);
    await app.runOutbox();
    expect(seen.tasks.map((task) => task.language).toSorted((a, b) => a.localeCompare(b))).toEqual(['en', 'vi']);
    await app.close();
  });

  it('DOC-04 the template gets the record with only the fields that the person may read', async () => {
    const { app, seen, id, as } = await boot();
    await print(await as('printer'), id);
    await print(await as('plain'), id);
    await app.runOutbox();
    // The jobs of one batch may run in any order.
    expect(seen.tasks).toHaveLength(2);
    const full = seen.tasks.find((task) => Object.hasOwn(task.data, 'note'));
    const limited = seen.tasks.find((task) => !Object.hasOwn(task.data, 'note'));
    expect(full?.data).toMatchObject({ number: 'INV-1', customer: 'Nguyễn Thị Hà', note: 'secret note' });
    expect(limited?.data).toMatchObject({ number: 'INV-1', customer: 'Nguyễn Thị Hà' });
    expect(limited?.data).not.toHaveProperty('note');
    expect(JSON.stringify(limited)).not.toContain('secret note');
    expect(full).toMatchObject({ document: 'sales.invoice', template: invoice.template });
    await app.close();
  });

  it('DOC-04 a right that was taken away while the job waited ends the render as DOCUMENT_FORBIDDEN, with no file', async () => {
    const { app, seen, id } = await boot();
    const user = app.newUser();
    const roleId = await createRole(app.db, { tenantId: app.tenant, name: 'brief', permissions: ROLES.printer });
    await assignRole(app.db, { tenantId: app.tenant, userId: user.id, roleId });
    const client = await app.actingAs(user);
    const reply = await print(client, id);
    expect(reply.status).toBe(202);
    await revokeRole(app.db, { tenantId: app.tenant, userId: user.id, roleId });
    await app.runOutbox();
    const done = dataOf(await client.get(`${DOCUMENTS}/renders/${idOf(reply)}`));
    expect(done['state']).toBe('failed');
    expect(Object(done['error'])['code']).toBe('DOCUMENT_FORBIDDEN');
    expect(seen.tasks).toEqual([]);
    expect([...app.disk.files.keys()].filter((key) => key.includes('documents/'))).toEqual([]);
    await app.close();
  });

  it('DOC-04 a record that was deleted while the job waited ends the render as failed, and the renderer is not called', async () => {
    const { app, seen, as } = await boot();
    const [gone] = await app.factory(Invoice).createMany(1, { number: 'INV-2', customer: 'Lê Văn B' });
    const printer = await as('printer');
    const reply = await print(printer, String(gone?.['id']));
    const admin = await app.actingAs(app.newUser(), ['admin']);
    const url = `/api/v1/sales/invoices/${String(gone?.['id'])}`;
    const version = Number(Object(Object((await admin.get(url)).body)['data'])['version']);
    expect((await admin.delete(url, version)).status).toBe(204);
    await app.runOutbox();
    const done = dataOf(await printer.get(`${DOCUMENTS}/renders/${idOf(reply)}`));
    expect(done['state']).toBe('failed');
    expect(seen.tasks).toEqual([]);
    await app.close();
  });

  it('DOC-05 a render that fails says its code and not its reason, and the PDF is not kept', async () => {
    const failing: DocumentRenderer = {
      render: async () => {
        throw Object.assign(new Error('the password is hunter2'), { code: 'DOCUMENT_RENDER_FAILED' });
      },
    };
    const { app, id, as } = await boot({ renderer: failing });
    const printer = await as('printer');
    const reply = await print(printer, id);
    await app.runOutbox();
    const done = dataOf(await printer.get(`${DOCUMENTS}/renders/${idOf(reply)}`));
    expect(done['state']).toBe('failed');
    expect(Object(done['error'])['code']).toBe('DOCUMENT_RENDER_FAILED');
    expect(JSON.stringify(done)).not.toContain('hunter2');
    await app.close();
  });

  it('DOC-06 the PDF is kept private in the folder of the tenant, and the link is signed and lives 5 minutes', async () => {
    const { app, id, as } = await boot();
    const printer = await as('printer');
    const reply = await print(printer, id);
    await app.runOutbox();
    const done = dataOf(await printer.get(`${DOCUMENTS}/renders/${idOf(reply)}`));
    const key = `private/t/${app.tenant}/documents/${idOf(reply)}.pdf`;
    expect(app.disk.files.has(key)).toBe(true);
    const link = new URL(String(Object(done['file'])['url']));
    expect(decodeURIComponent(link.pathname.replace(/^\//, ''))).toBe(key);
    const left = Number(link.searchParams.get('expires')) - Date.now();
    expect(left).toBeGreaterThan(4 * 60_000);
    expect(left).toBeLessThanOrEqual(5 * 60_000);
    expect(Buffer.from(app.disk.files.get(key)?.bytes ?? new Uint8Array()).toString('latin1')).toContain('%PDF-');
    expect(String(Object(done['file'])['name'])).toMatch(/^sales-invoice-.*\.pdf$/);
    await app.close();
  });

  it('DOC-06 a render is read only by its owner in its tenant: for anyone else it is 404, even for an administrator', async () => {
    const { app, id, as } = await boot();
    const reply = await print(await as('printer'), id);
    await app.runOutbox();
    const url = `${DOCUMENTS}/renders/${idOf(reply)}`;
    expect((await (await as('printer')).get(url)).status).toBe(404);
    expect((await (await app.actingAs(app.newUser(), ['admin'])).get(url)).status).toBe(404);
    const other = app.withTenant(OTHER_TENANT);
    expect((await (await other.actingAs(other.newUser(), ['admin'])).get(url)).status).toBe(404);
    await app.close();
  });

  it('DOC-06 the link is not given again to an owner who has lost the permission', async () => {
    const { app, id } = await boot();
    const user = app.newUser();
    const roleId = await createRole(app.db, { tenantId: app.tenant, name: 'brief', permissions: ROLES.printer });
    await assignRole(app.db, { tenantId: app.tenant, userId: user.id, roleId });
    const client = await app.actingAs(user);
    const reply = await print(client, id);
    await app.runOutbox();
    expect(dataOf(await client.get(`${DOCUMENTS}/renders/${idOf(reply)}`))['file']).toBeDefined();
    await revokeRole(app.db, { tenantId: app.tenant, userId: user.id, roleId });
    const after = await client.get(`${DOCUMENTS}/renders/${idOf(reply)}`);
    expect(after.status === 404 || dataOf(after)['file'] === undefined).toBe(true);
    await app.close();
  });

  it('DOC-06 a person has at most 5 renders that are not done, and the sixth is 429 with DOCUMENT_TOO_MANY', async () => {
    const { app, id, as } = await boot();
    const printer = await as('printer');
    for (let count = 0; count < 5; count += 1) expect((await print(printer, id)).status).toBe(202);
    const sixth = await print(printer, id);
    expect(sixth.status).toBe(429);
    expect(sixth.body['code']).toBe('DOCUMENT_TOO_MANY');
    expect((await print(await as('plain'), id)).status).toBe(202);
    await app.runOutbox();
    expect((await print(printer, id)).status).toBe(202);
    await app.close();
  });

  it('DOC-06 the owner may cancel a render: its record and its file are removed', async () => {
    const { app, id, as } = await boot();
    const printer = await as('printer');
    const reply = await print(printer, id);
    await app.runOutbox();
    expect((await printer.delete(`${DOCUMENTS}/renders/${idOf(reply)}`, 0)).status).toBe(204);
    expect((await printer.get(`${DOCUMENTS}/renders/${idOf(reply)}`)).status).toBe(404);
    expect([...app.disk.files.keys()].filter((key) => key.includes('documents/'))).toEqual([]);
    await app.close();
  });

  it('DOC-07 the prune removes the file and the record of a render after its time, and keeps one that is still within it', async () => {
    const { app, id, as } = await boot();
    const printer = await as('printer');
    const reply = await print(printer, id);
    await app.runOutbox();
    expect(
      await pruneRenders({ db: app.db, storage: app.services.storage, now: new Date(Date.now() + 60 * 60_000) }),
    ).toBe(0);
    expect((await printer.get(`${DOCUMENTS}/renders/${idOf(reply)}`)).status).toBe(200);
    expect(
      await pruneRenders({ db: app.db, storage: app.services.storage, now: new Date(Date.now() + 25 * 60 * 60_000) }),
    ).toBe(1);
    expect((await printer.get(`${DOCUMENTS}/renders/${idOf(reply)}`)).status).toBe(404);
    expect([...app.disk.files.keys()].filter((key) => key.includes('documents/'))).toEqual([]);
    await app.close();
  });

  it('DOC-08 the audit log says who printed which document of which record, and holds no value of the record', async () => {
    const { app, id } = await boot();
    const user = app.newUser();
    const printer = await app.actingAs(user, ['printer']);
    const reply = await print(printer, id);
    await app.runOutbox();
    const rows = await runAsTenant(app.tenant, () =>
      app.db.fork().find(AuditLog, { action: 'documents.render' }, { orderBy: { id: 'asc' } }),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ entity: 'sales.Invoice', recordId: id, actorId: user.id });
    const data = String(rows[0]?.data);
    expect(data).toContain('sales.invoice');
    expect(data).toContain(idOf(reply));
    for (const value of ['INV-1', 'Nguyễn Thị Hà', 'secret note']) expect(data).not.toContain(value);
    await app.close();
  });

  it('MOD-14 a person gets a real PDF of the record, rendered on a thread, with the Vietnamese name in it', async () => {
    const pool = createWorkerPool({ size: 1 });
    const real = defineDocument({
      name: 'sales.invoice',
      entity: 'sales.Invoice',
      permission: 'sales.invoice.print',
      template: new URL('../../documents/src/adapters/react-pdf/fixtures/invoice.ts', import.meta.url),
      label: { en: 'Invoice' },
    });
    const app = await createTestApp({
      modules: [defineModule({ name: 'sales', entities: [Invoice], documents: [real] })],
      open,
      roles: ROLES,
      documents: { renderer: createReactPdf({ pool }) },
    });
    const [row] = await app.factory(Invoice).createMany(1, { number: 'INV-9', customer: 'Nguyễn Thị Hà' });
    const printer = await app.actingAs(app.newUser(), ['printer']);
    const reply = await print(printer, String(row?.['id']), 'vi');
    await app.runOutbox();
    const done = dataOf(await printer.get(`${DOCUMENTS}/renders/${idOf(reply)}`));
    expect(done['state']).toBe('done');
    const bytes = app.disk.files.get(`private/t/${app.tenant}/documents/${idOf(reply)}.pdf`)?.bytes ?? new Uint8Array();
    expect(Buffer.from(bytes.slice(0, 5)).toString('latin1')).toBe('%PDF-');
    expect(charactersOf(pdfText(bytes))).toBe(charactersOf('Nguyễn Thị Hà'));
    await app.close();
    await pool.close();
  });
});
