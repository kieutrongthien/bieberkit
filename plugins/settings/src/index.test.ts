/**
 * BieberKit
 *
 * @file        plugins/settings/src/index.test.ts
 * @description Tests of the settings plugin: declared keys only, one way to write, secrets that never leave, tenant values with fallback, the typed and cached read, audit of each change, the public settings, paging and permissions (SET-01 to SET-07, BPL-05, BPL-06, AUTHZ-01).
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

import { expect, it, vi } from 'vitest';
import { defineModule, defineSetting } from '@bieberkit/core';
import type { Parser } from '@bieberkit/core';
import { AuditLog, OutboxEntry, runInUnitOfWork, runInTransaction } from '@bieberkit/data/orm';
import { createTestApp, describeDialects, TENANT_HEADER } from '@bieberkit/testing';
import type { TestApp } from '@bieberkit/testing';
import plugin, { siteName } from './index.ts';

const SETTINGS = '/api/v1/settings/settings';
const PUBLIC = '/api/v1/settings/public';
const SITE_POLICY = '/api/v1/settings/site-policy';
const NIL = '00000000-0000-0000-0000-000000000000';
const TENANT_A = '0190a0a0-0000-7000-8000-00000000000a';
const TENANT_B = '0190a0a0-0000-7000-8000-00000000000b';
const label = { en: 'A setting' } as const;

const colors: Parser<{ primary: string }> = {
  parse(input) {
    const primary: unknown = Reflect.get(Object(input), 'primary');
    if (typeof primary !== 'string' || !/^#[0-9a-f]{6}$/.test(primary)) throw new Error('primary must be a hex color');
    return { primary };
  },
};

/** The settings of a module of the project: not a plugin, so its keys have no prefix rule. */
const smtpPassword = defineSetting({ key: 'shop.smtp.password', type: 'string', default: '', label, secret: true });
const pageSize = defineSetting({ key: 'shop.page-size', type: 'number', default: 25, label, scope: 'tenant' });
const theme = defineSetting({
  key: 'shop.theme',
  type: 'json',
  parser: colors,
  default: { primary: '#000000' },
  label,
  public: true,
  group: 'look',
});
const uploadSize = defineSetting({
  key: 'shop.upload-mb',
  type: 'number',
  default: 25,
  min: 1,
  max: 500,
  env: 'SHOP_UPLOAD_MB',
  label,
});
const shop = defineModule({ name: 'shop', settings: [smtpPassword, pageSize, theme, uploadSize] });

interface Row {
  key: string;
  value: unknown;
  hasValue: boolean;
}

interface ImportRow {
  key: string;
  result: string;
  code?: string;
}

const resultsOf = (body: Readonly<Record<string, unknown>>): ImportRow[] => {
  const results = body['results'];
  return Array.isArray(results) ? results : [];
};

const rowsOf = (body: Readonly<Record<string, unknown>>): Row[] => {
  const data = body['data'];
  return Array.isArray(data) ? data : [];
};

async function auditOf(app: TestApp): Promise<{ action: string; data: unknown }[]> {
  return runInUnitOfWork(app.db, async (em) =>
    (await em.find(AuditLog, {}, { orderBy: { at: 'asc' } }))
      .filter((row) => row.action.startsWith('settings.'))
      .map((row) => ({ action: row.action, data: row.data == null ? null : JSON.parse(row.data) })),
  );
}

it('12 the plugin names its permissions and declares the settings of the site', () => {
  expect(plugin.name).toBe('@bieberkit/plugin-settings');
  expect(plugin.permissions).toEqual(['settings.read', 'settings.manage', 'settings.system']);
  expect(plugin.module.contributions['settings']).toEqual(expect.arrayContaining([siteName]));
  expect(siteName).toMatchObject({ key: 'settings.site.name', type: 'string', public: true });
});

describeDialects('SET-05 a setting that names a variable of the server', ({ open }) => {
  it('SET-05 CFG-01 is that variable until somebody sets it, and says where its value comes from', async () => {
    const app = await createTestApp({
      modules: [plugin.module, shop],
      open,
      tenant: NIL,
      pluginEnv: { SHOP_UPLOAD_MB: 80 },
      roles: { manager: ['settings.read', 'settings.manage'] },
    });
    const manager = await app.actingAs(app.newUser(), ['manager']);
    const url = `${SETTINGS}/shop.upload-mb`;
    const shown = async (): Promise<Record<string, unknown>> => (await manager.get(url)).body;
    const served = { env: 'SHOP_UPLOAD_MB', fromServer: true, min: 1, max: 500, default: 80 };
    expect(await shown()).toMatchObject({ ...served, value: 80, hasValue: false });
    expect(await app.services.settings.get(uploadSize)).toBe(80);
    const refused = await manager.put(url, { value: 501 });
    expect([refused.status, refused.body['code']]).toEqual([422, 'SETTINGS_INVALID_VALUE']);
    expect((await manager.put(url, { value: 200 })).status).toBe(200);
    expect(await shown()).toMatchObject({ ...served, value: 200, hasValue: true });
    expect(await app.services.settings.get(uploadSize)).toBe(200);
    // A reset goes back to what the server was started with.
    expect((await manager.delete(url, 1)).status).toBe(204);
    expect(await shown()).toMatchObject({ value: 80, hasValue: false });
    // A setting that names no variable, or one that the server was not given, comes from its declaration.
    const plain = (await manager.get(`${SETTINGS}/shop.theme`)).body;
    expect(plain).toMatchObject({ fromServer: false });
    expect(plain).not.toHaveProperty('env');
    await app.close();
  });

  it('SET-05 CFG-01 a variable that gives what the declaration gives is not said to come from the server', async () => {
    // A server reads its variables with the defaults of their own filled in, so one that nobody set looks the same as this.
    const app = await createTestApp({
      modules: [plugin.module, shop],
      open,
      tenant: NIL,
      pluginEnv: { SHOP_UPLOAD_MB: 25 },
      roles: { manager: ['settings.read'] },
    });
    const manager = await app.actingAs(app.newUser(), ['manager']);
    const shown = (await manager.get(`${SETTINGS}/shop.upload-mb`)).body;
    expect(shown).toMatchObject({ env: 'SHOP_UPLOAD_MB', fromServer: false, value: 25, default: 25 });
    await app.close();
  });
});

describeDialects('SET-05 a setting that is read while a caller holds a transaction', ({ open }) => {
  it('SET-05 NTF-01 is read in that transaction, so one connection is enough and nothing waits for itself', async () => {
    const app = await createTestApp({
      modules: [plugin.module, shop],
      open,
      tenant: NIL,
      roles: { manager: ['settings.manage'] },
    });
    const manager = await app.actingAs(app.newUser(), ['manager']);
    expect((await manager.put(`${SETTINGS}/shop.upload-mb`, { value: 70 })).status).toBe(200);
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<string>((resolve) => {
      timer = setTimeout(() => resolve('it waited for itself'), 4000);
    });
    const read = runInTransaction(app.db, async (em) => {
      // The transaction holds its connection from its first statement on.
      await em.getConnection().execute('select 1', [], 'all', em.getTransactionContext());
      return [await app.services.settings.get(uploadSize), await app.services.settings.get(theme)];
    });
    expect(await Promise.race([read, late])).toEqual([70, theme.default]);
    clearTimeout(timer);
    await app.close();
  }, 20_000);
});

describeDialects('CFG-05 what the server says about itself', ({ open }) => {
  const report = {
    application: {
      name: 'demo',
      version: '1.2.3',
      environment: 'test',
      url: 'http://localhost:3000',
      node: 'v24.12.0',
      roles: ['web'],
      startedAt: '2026-11-29T00:00:00.000Z',
    },
    services: [{ name: 'mail' as const, driver: 'log', status: 'ok' as const }],
    plugins: [{ name: '@bieberkit/plugin-settings', version: '1.0.0', permissions: ['settings.system'] }],
    variables: [{ key: 'SMTP_URL', description: 'SMTP connection URL', secret: true, set: false }],
  };
  const asked: string[] = [];
  const system = {
    report: async () => report,
    testMail: async (userId: string) => {
      asked.push(userId);
      return { sent: false, to: 'ada@example.test', problem: 'refused' };
    },
  };
  const roles = { operator: ['settings.system'], manager: ['settings.read', 'settings.manage'] };
  const SYSTEM = '/api/v1/settings/system';

  it('CFG-05 AUTHZ-01 is shown and the mail is tried only with settings.system', async () => {
    const app = await createTestApp({ modules: [plugin.module, shop], open, tenant: NIL, system, roles });
    const operator = app.newUser();
    const asOperator = await app.actingAs(operator, ['operator']);
    const shown = await asOperator.get(SYSTEM);
    expect([shown.status, shown.body['data']]).toEqual([200, report]);
    const tried = await asOperator.post(`${SYSTEM}/test-mail`, {});
    expect([tried.status, tried.body['data']]).toEqual([
      200,
      { sent: false, to: 'ada@example.test', problem: 'refused' },
    ]);
    expect(asked).toEqual([operator.id]);
    const manager = await app.actingAs(app.newUser(), ['manager']);
    expect([(await manager.get(SYSTEM)).status, (await manager.post(`${SYSTEM}/test-mail`, {})).status]).toEqual([
      403, 403,
    ]);
    expect((await app.anonymous().get(SYSTEM)).status).toBe(401);
    expect(asked).toHaveLength(1);
    await app.close();
  });

  it('SET-04 is of the whole server, so nobody inside a tenant is told, whatever their role there', async () => {
    const app = await createTestApp({ modules: [plugin.module, shop], open, system, roles });
    const inside = await app.actingAs(app.newUser(), ['operator']);
    for (const reply of [await inside.get(SYSTEM), await inside.post(`${SYSTEM}/test-mail`, {})]) {
      expect([reply.status, reply.body['code']]).toEqual([403, 'SETTINGS_SCOPE_REFUSED']);
    }
    await app.close();
  });
});

describeDialects('SET the settings plugin', ({ open }) => {
  async function world() {
    const app = await createTestApp({
      modules: [plugin.module, shop],
      open,
      tenant: NIL,
      roles: { reader: ['settings.read'], manager: ['settings.read', 'settings.manage'] },
    });
    const manager = await app.actingAs(app.newUser(), ['manager']);
    return { app, manager };
  }

  it('SET-01 an undeclared key is SETTINGS_UNKNOWN_KEY (404) on every route and in the service', async () => {
    const { app, manager } = await world();
    for (const reply of [
      await manager.get(`${SETTINGS}/shop.nothing`),
      await manager.put(`${SETTINGS}/shop.nothing`, { value: 1 }),
      await manager.delete(`${SETTINGS}/shop.nothing`, 0),
    ]) {
      expect([reply.status, reply.body['code']]).toEqual([404, 'SETTINGS_UNKNOWN_KEY']);
    }
    await expect(app.services.settings.set('shop.nothing', 1, { actorId: null })).rejects.toMatchObject({
      code: 'SETTINGS_UNKNOWN_KEY',
    });
    await app.close();
  });

  it('SET-01 a key declared by two modules stops the boot with SETTINGS_DUPLICATE_KEY', async () => {
    const again = defineModule({
      name: 'again',
      settings: [defineSetting({ key: 'shop.page-size', type: 'number', default: 10, label })],
    });
    await expect(createTestApp({ modules: [plugin.module, shop, again], open })).rejects.toMatchObject({
      code: 'SETTINGS_DUPLICATE_KEY',
    });
  });

  it('SET-02 the generated entity routes are gone, a value is checked, and DELETE goes back to the default', async () => {
    const { app, manager } = await world();
    expect((await manager.post(SETTINGS, { key: 'shop.page-size', value: '10' })).status).toBe(404);
    const bad = await manager.put(`${SETTINGS}/shop.page-size`, { value: 'ten' });
    expect([bad.status, bad.body['code']]).toEqual([422, 'SETTINGS_INVALID_VALUE']);
    const badJson = await manager.put(`${SETTINGS}/shop.theme`, { value: { primary: 'red' } });
    expect(JSON.stringify(badJson.body)).toMatch(/hex color/);
    const set = await manager.put(`${SETTINGS}/shop.page-size`, { value: 50 });
    expect(set.body).toMatchObject({ key: 'shop.page-size', value: 50, hasValue: true, default: 25 });
    expect((await manager.delete(`${SETTINGS}/shop.page-size`, 0)).status).toBe(204);
    expect((await manager.get(`${SETTINGS}/shop.page-size`)).body).toMatchObject({ value: 25, hasValue: false });
    await app.close();
  });

  it('SET-03 a secret is encrypted, never returned and never in the audit data', async () => {
    const { app, manager } = await world();
    const written = await manager.put(`${SETTINGS}/shop.smtp.password`, { value: 'hunter2-secret' });
    expect(written.body).toMatchObject({ value: '********', hasValue: true, secret: true });
    expect((await manager.get(`${SETTINGS}/shop.smtp.password`)).body['value']).toBe('********');
    const listed = rowsOf((await manager.get(`${SETTINGS}?pageSize=100`)).body);
    expect(listed.find((row) => row.key === 'shop.smtp.password')?.value).toBe('********');
    const everything = JSON.stringify([listed, await auditOf(app)]);
    expect(everything).not.toContain('hunter2-secret');
    const stored = await app.db.orm.em.getConnection().execute('select * from bk_settings');
    expect(JSON.stringify(stored)).not.toContain('hunter2-secret');
    // The service gives the clear value to code, which is what the secret is for.
    expect(await app.services.settings.get(smtpPassword)).toBe('hunter2-secret');
    await app.close();
  });

  it('SET-04 a tenant value wins, then the global value, then the default, and tenants do not see each other', async () => {
    const { app, manager } = await world();
    await manager.put(`${SETTINGS}/shop.page-size`, { value: 40 });
    const inA = await app.withTenant(TENANT_A).actingAs(app.newUser(), ['manager']);
    const inB = await app.withTenant(TENANT_B).actingAs(app.newUser(), ['manager']);
    await inA.put(`${SETTINGS}/shop.page-size`, { value: 10 });
    expect((await inA.get(`${SETTINGS}/shop.page-size`)).body['value']).toBe(10);
    expect((await inB.get(`${SETTINGS}/shop.page-size`)).body['value']).toBe(40);
    expect(await app.services.settings.get(pageSize, { tenantId: TENANT_A })).toBe(10);
    expect(await app.services.settings.get(pageSize, { tenantId: TENANT_B })).toBe(40);
    await manager.delete(`${SETTINGS}/shop.page-size`, 0);
    expect(await app.services.settings.get(pageSize, { tenantId: TENANT_B })).toBe(25);
    await app.close();
  });

  it('SET-04 a global setting is changed only outside a tenant (SETTINGS_SCOPE_REFUSED)', async () => {
    const { app } = await world();
    const inA = await app.withTenant(TENANT_A).actingAs(app.newUser(), ['manager']);
    const refused = await inA.put(`${SETTINGS}/shop.theme`, { value: { primary: '#ffffff' } });
    expect([refused.status, refused.body['code']]).toEqual([403, 'SETTINGS_SCOPE_REFUSED']);
    expect((await inA.get(`${SETTINGS}/shop.theme`)).status).toBe(200);
    await app.close();
  });

  it('SET-05 the read is typed, sees a change after commit, and falls back when the cache fails', async () => {
    const { app } = await world();
    const settings = app.services.settings;
    expect(await settings.get(theme)).toEqual({ primary: '#000000' });
    await settings.set(theme, { primary: '#111111' }, { actorId: null });
    expect(await settings.get(theme)).toEqual({ primary: '#111111' });
    await settings.set(theme, { primary: '#222222' }, { actorId: null });
    expect(await settings.get(theme)).toEqual({ primary: '#222222' });
    const down = vi.spyOn(app.services.cache, 'tags').mockImplementation(() => {
      throw new Error('the cache is down');
    });
    expect(await settings.get(theme)).toEqual({ primary: '#222222' });
    down.mockRestore();
    await app.close();
  });

  it('SET-06 each change and reset is audited with the old and new value, and a failed audit changes nothing', async () => {
    const { app, manager } = await world();
    await manager.put(`${SETTINGS}/shop.page-size`, { value: 30 });
    await manager.put(`${SETTINGS}/shop.page-size`, { value: 31 });
    await manager.delete(`${SETTINGS}/shop.page-size`, 0);
    await manager.put(`${SETTINGS}/shop.smtp.password`, { value: 'second-secret' });
    expect(await auditOf(app)).toEqual([
      { action: 'settings.setting.updated', data: { key: 'shop.page-size', old: null, new: 30 } },
      { action: 'settings.setting.updated', data: { key: 'shop.page-size', old: 30, new: 31 } },
      { action: 'settings.setting.reset', data: { key: 'shop.page-size', old: 31, new: null } },
      { action: 'settings.setting.updated', data: { key: 'shop.smtp.password' } },
    ]);
    await app.db.orm.em.getConnection().execute('drop table bk_audit_log');
    expect((await manager.put(`${SETTINGS}/shop.page-size`, { value: 99 })).status).toBe(500);
    expect(await app.services.settings.get(pageSize)).toBe(25);
    await app.close();
  });

  it('OPS-03 an export carries the stored values and a hole for a secret, and an import in dry run changes nothing', async () => {
    const { app, manager } = await world();
    await manager.put(`${SETTINGS}/shop.page-size`, { value: 50 });
    await manager.put(`${SETTINGS}/shop.smtp.password`, { value: 'hunter2' });
    const out = await manager.get('/api/v1/settings/export');
    expect(out.status).toBe(200);
    expect(out.body).toEqual({
      version: 1,
      scope: 'global',
      settings: expect.arrayContaining([
        { key: 'shop.page-size', value: 50 },
        { key: 'shop.smtp.password', secret: true },
      ]),
    });
    expect(JSON.stringify(out.body)).not.toContain('hunter2');
    const staging = await world();
    const dry = await staging.manager.post('/api/v1/settings/import?dryRun=true', { settings: out.body['settings'] });
    expect(dry.body).toMatchObject({ dryRun: true });
    expect(resultsOf(dry.body).map((item) => [item.key, item.result])).toEqual(
      expect.arrayContaining([
        ['shop.page-size', 'created'],
        ['shop.smtp.password', 'skipped'],
      ]),
    );
    expect((await staging.manager.get(`${SETTINGS}/shop.page-size`)).body).toMatchObject({ hasValue: false });
    const applied = await staging.manager.post('/api/v1/settings/import', { settings: out.body['settings'] });
    expect(applied.status).toBe(200);
    expect((await staging.manager.get(`${SETTINGS}/shop.page-size`)).body).toMatchObject({ value: 50, hasValue: true });
    expect((await staging.manager.get(`${SETTINGS}/shop.smtp.password`)).body).toMatchObject({ hasValue: false });
    const again = await staging.manager.post('/api/v1/settings/import', { settings: out.body['settings'] });
    expect(resultsOf(again.body).find((item) => item.key === 'shop.page-size')?.result).toBe('unchanged');
    await app.close();
    await staging.app.close();
  });

  it('OPS-03 an import with one invalid entry applies none of them and says which', async () => {
    const { app, manager } = await world();
    const refused = await manager.post('/api/v1/settings/import', {
      settings: [
        { key: 'shop.page-size', value: 70 },
        { key: 'shop.theme', value: { primary: 'red' } },
        { key: 'shop.unknown', value: 1 },
      ],
    });
    expect([refused.status, refused.body['code']]).toEqual([422, 'SETTINGS_IMPORT_INVALID']);
    const results = resultsOf(refused.body);
    expect(results.filter((item) => item.result === 'invalid').map((item) => item.code)).toEqual([
      'SETTINGS_INVALID_VALUE',
      'SETTINGS_UNKNOWN_KEY',
    ]);
    expect((await manager.get(`${SETTINGS}/shop.page-size`)).body).toMatchObject({ hasValue: false });
    await app.close();
  });

  it('OPS-03 export and import need the permissions of reading and managing', async () => {
    const { app } = await world();
    const reader = await app.actingAs(app.newUser(), ['reader']);
    expect((await reader.get('/api/v1/settings/export')).status).toBe(200);
    expect((await reader.post('/api/v1/settings/import', { settings: [] })).status).toBe(403);
    await app.close();
  });

  it('SET-07 the public settings need no session, list only public ones and are cacheable', async () => {
    const { app, manager } = await world();
    await manager.put(`${SETTINGS}/settings.site.name`, { value: 'Demo' });
    const reply = await app.anonymous().get(PUBLIC);
    expect(reply.status).toBe(200);
    const keys = rowsOf(reply.body).map((row) => row.key);
    expect(keys).toEqual(expect.arrayContaining(['settings.site.name', 'shop.theme']));
    expect(keys).not.toContain('shop.smtp.password');
    expect(keys).not.toContain('shop.page-size');
    expect(rowsOf(reply.body).find((row) => row.key === 'settings.site.name')?.value).toBe('Demo');
    expect(String(reply.headers['cache-control'])).toMatch(/public/);
    await app.close();
  });

  it('SITE-17 serves the site policy without a session and reflects edits without shared caching', async () => {
    const { app, manager } = await world();
    try {
      const anonymous = app.anonymous();
      const defaults = await anonymous.get(SITE_POLICY);
      expect(defaults.status).toBe(200);
      expect(defaults.headers['cache-control']).toBe('private, no-store');
      expect(defaults.body).toEqual({
        data: { maintenance: false, retryAfter: 300, notFound: {}, serverError: {}, maintenanceMessage: {} },
      });

      const set = (key: string, value: unknown) => manager.put(`${SETTINGS}/settings.site.${key}`, { value });
      expect((await set('maintenance', true)).status).toBe(200);
      expect((await set('retry-after', 900)).status).toBe(200);
      expect((await set('not-found', { en: 'Nothing here', vi: 'Không có trang' })).status).toBe(200);
      expect((await set('server-error', { 'zh-Hant': '請稍後再試' })).status).toBe(200);
      expect((await set('maintenance-message', { en: 'Planned maintenance' })).status).toBe(200);
      expect((await anonymous.get(SITE_POLICY)).body).toEqual({
        data: {
          maintenance: true,
          retryAfter: 900,
          notFound: { en: 'Nothing here', vi: 'Không có trang' },
          serverError: { 'zh-Hant': '請稍後再試' },
          maintenanceMessage: { en: 'Planned maintenance' },
        },
      });
      const publicKeys = rowsOf((await anonymous.get(PUBLIC)).body).map((row) => row.key);
      expect(publicKeys).not.toContain('settings.site.maintenance');

      expect((await manager.delete(`${SETTINGS}/settings.site.maintenance`, 1)).status).toBe(204);
      expect((await anonymous.get(SITE_POLICY)).body).toMatchObject({ data: { maintenance: false } });
      const purgeEvents = await runInUnitOfWork(app.db, async (em) => em.find(OutboxEntry, { event: 'site.purge' }));
      expect(purgeEvents.map((entry) => JSON.parse(entry.payload))).toEqual(
        Array.from({ length: 6 }, () => ({ tags: ['site:policy'] })),
      );
    } finally {
      await app.close();
    }
  });

  it('SITE-17 validates policy edits using the generic settings endpoint', async () => {
    const { app, manager } = await world();
    try {
      for (const [key, value] of [
        ['maintenance', 'true'],
        ['retry-after', 0],
        ['retry-after', 86401],
        ['retry-after', 1.5],
        ['not-found', ['Not found']],
        ['server-error', { en: 500 }],
        ['maintenance-message', { 'not a language': 'Under maintenance' }],
      ] as const) {
        const reply = await manager.put(`${SETTINGS}/settings.site.${key}`, { value });
        expect([key, reply.status, reply.body['code']]).toEqual([key, 422, 'SETTINGS_INVALID_VALUE']);
      }
      const reader = await app.actingAs(app.newUser(), ['reader']);
      expect((await reader.put(`${SETTINGS}/settings.site.maintenance`, { value: true })).status).toBe(403);
      expect((await app.anonymous().get(SITE_POLICY)).body).toMatchObject({
        data: { maintenance: false, retryAfter: 300, notFound: {}, serverError: {}, maintenanceMessage: {} },
      });
    } finally {
      await app.close();
    }
  });

  it('UI-33 SET-07 the look of the admin is only what was stored, and needs no session', async () => {
    const { app, manager } = await world();
    const look = async (): Promise<unknown> => (await app.anonymous().get('/api/v1/settings/look')).body['data'];
    // The defaults of the declarations are not an answer: the config of the project holds until somebody stores a value.
    expect(await look()).toEqual({});
    const set = async (key: string, value: unknown) => manager.put(`${SETTINGS}/settings.site.${key}`, { value });
    expect((await set('name', 'Acme Works')).status).toBe(200);
    expect((await set('locale', 'vi')).status).toBe(200);
    expect((await set('color', '#0a7d55')).status).toBe(200);
    expect((await set('appearance', 'system')).status).toBe(200);
    expect(await look()).toEqual({ name: 'Acme Works', locale: 'vi', primary: '#0a7d55', mode: 'auto' });
    // An empty text, and the appearance of the project, are as if nothing was stored.
    await set('name', '');
    await set('appearance', 'project');
    await set('color', '');
    expect(await look()).toEqual({ locale: 'vi' });
    await app.close();
  });

  it('UI-33 SET-07 the look carries the dark logo, the favicon and the tagline by language', async () => {
    const { app, manager } = await world();
    const look = async (): Promise<Record<string, unknown>> =>
      Object((await app.anonymous().get('/api/v1/settings/look')).body['data']);
    const set = async (key: string, value: unknown) => manager.put(`${SETTINGS}/settings.site.${key}`, { value });
    expect((await set('logo-dark', '/brand/logo-dark.svg')).status).toBe(200);
    expect((await set('favicon', 'data:image/png;base64,iVBORw0KGgo=')).status).toBe(200);
    expect((await set('tagline', { en: 'Run the shop', vi: 'Quản lý cửa hàng' })).status).toBe(200);
    const said = await look();
    // A path is answered as it is; a picture in the setting is answered as the address of its own route, with its version.
    expect(said['logoDark']).toBe('/brand/logo-dark.svg');
    expect(said['favicon']).toMatch(/^\/api\/v1\/settings\/look\/favicon\?v=[A-Za-z0-9_-]{8}$/);
    expect(said['tagline']).toEqual({ en: 'Run the shop', vi: 'Quản lý cửa hàng' });
    // An empty text and an empty object are as if nothing was stored.
    await set('logo-dark', '');
    await set('favicon', '');
    await set('tagline', {});
    expect(await look()).toEqual({});
    await app.close();
  });

  it('UI-33 SET-07 a stored picture is served by its own route, cached for ever under its version, and the look stays small', async () => {
    const { app, manager } = await world();
    const set = async (key: string, value: unknown) => manager.put(`${SETTINGS}/settings.site.${key}`, { value });
    // The answer of inject is text, so the case serves an SVG, which is text too.
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4"/></svg>';
    const picture = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
    await set('logo', picture);
    const asked = async (url: string, headers: Record<string, string> = {}) =>
      app.server.inject({ method: 'GET', url, headers: { [TENANT_HEADER]: app.tenant, ...headers } });
    const said = (await app.anonymous().get('/api/v1/settings/look')).body['data'];
    const address = String(Object(said)['logo']);
    expect(address).toMatch(/^\/api\/v1\/settings\/look\/logo\?v=/);
    expect(JSON.stringify(said)).not.toContain('data:');
    // Nobody is signed in, and the bytes are the picture.
    const reply = await asked(address);
    expect(reply.statusCode).toBe(200);
    expect(reply.body).toBe(svg);
    expect(reply.headers['content-type']).toBe('image/svg+xml');
    expect(reply.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    expect(reply.headers['x-content-type-options']).toBe('nosniff');
    expect(String(reply.headers['content-security-policy'])).toContain("default-src 'none'");
    // A second ask with the tag of the first is not answered with the bytes.
    const tag = String(reply.headers['etag']);
    expect((await asked(address, { 'if-none-match': tag })).statusCode).toBe(304);
    // Another picture has another version, so the address of the old one is not the address of the new one.
    await set('logo', `data:image/png;base64,${Buffer.from('iVBORw0KGgo=', 'base64').toString('base64')}`);
    const next = String(Object(Object((await app.anonymous().get('/api/v1/settings/look')).body)['data'])['logo']);
    expect(next).not.toBe(address);
    // The list of public settings has the short address too.
    const listed = Object((await app.anonymous().get(PUBLIC)).body)['data'];
    const logo = Array.isArray(listed) ? listed.find((row) => Object(row)['key'] === 'settings.site.logo') : undefined;
    expect(String(Object(logo)['value'])).toMatch(/^\/api\/v1\/settings\/look\/logo\?v=/);
    // A setting that holds a path or nothing has no picture to serve; an unknown name is not a route.
    await set('logo', '/brand/logo.svg');
    expect((await asked('/api/v1/settings/look/logo')).statusCode).toBe(404);
    expect((await asked('/api/v1/settings/look/name')).statusCode).toBe(404);
    await app.close();
  });

  it('UI-33 SET-01 a picture is an empty text, a path, an https address or a small data: picture, and a tagline is short text by language', async () => {
    const { app, manager } = await world();
    const put = async (key: string, value: unknown) => manager.put(`${SETTINGS}/settings.site.${key}`, { value });
    const room = 'A'.repeat(60_000 - 'data:image/png;base64,'.length);
    for (const key of ['logo', 'logo-dark', 'favicon']) {
      for (const value of [
        '',
        '/logo.svg',
        'https://cdn.example.test/logo.png',
        'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      ]) {
        expect([key, value, (await put(key, value)).status]).toEqual([key, value, 200]);
      }
      expect((await put(key, `data:image/png;base64,${room}`)).status).toBe(200);
      for (const value of [
        'javascript:alert(1)',
        '//evil.example/x.png',
        'http://cdn.example.test/logo.png',
        'logo.png',
        'data:text/html;base64,PGI+',
        `data:image/png;base64,${room}AA`,
        7,
      ]) {
        const refused = await put(key, value);
        expect([key, String(value).slice(0, 30), refused.status, refused.body['code']]).toEqual([
          key,
          String(value).slice(0, 30),
          422,
          'SETTINGS_INVALID_VALUE',
        ]);
      }
    }
    for (const value of ['text', ['x'], { 'not a tag': 'x' }, { en: '' }, { en: 'x'.repeat(121) }, { en: 7 }]) {
      const refused = await put('tagline', value);
      expect([JSON.stringify(value), refused.status, refused.body['code']]).toEqual([
        JSON.stringify(value),
        422,
        'SETTINGS_INVALID_VALUE',
      ]);
    }
    await app.close();
  });

  it('UI-07 SET-01 a main colour is #rrggbb, dark enough for the white text of a button', async () => {
    const { app, manager } = await world();
    for (const value of ['#ffee00', '#ffffff', 'red', '#123', 'url(x)']) {
      const refused = await manager.put(`${SETTINGS}/settings.site.color`, { value });
      expect([value, refused.status, refused.body['code']]).toEqual([value, 422, 'SETTINGS_INVALID_VALUE']);
    }
    await app.close();
  });

  it('BPL-06 the list pages by key with a cursor and a page of at most 100', async () => {
    const { app, manager } = await world();
    const first = await manager.get(`${SETTINGS}?pageSize=2`);
    const meta = Object(first.body['meta']);
    expect(rowsOf(first.body)).toHaveLength(2);
    const rest = await manager.get(`${SETTINGS}?pageSize=100&cursor=${encodeURIComponent(String(meta['nextCursor']))}`);
    const keys = [...rowsOf(first.body), ...rowsOf(rest.body)].map((row) => row.key);
    expect(keys).toEqual(keys.toSorted((a, b) => a.localeCompare(b)));
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toEqual(expect.arrayContaining(['settings.site.name', 'shop.page-size', 'shop.theme']));
    expect(Object((await manager.get(`${SETTINGS}?pageSize=500`)).body['meta'])['pageSize']).toBe(100);
    await app.close();
  });

  it('AUTHZ-01 reading needs settings.read and writing needs settings.manage', async () => {
    const { app } = await world();
    const reader = await app.actingAs(app.newUser(), ['reader']);
    expect((await reader.get(SETTINGS)).status).toBe(200);
    expect((await reader.put(`${SETTINGS}/shop.page-size`, { value: 1 })).status).toBe(403);
    expect((await reader.delete(`${SETTINGS}/shop.page-size`, 0)).status).toBe(403);
    expect((await (await app.actingAs(app.newUser())).get(SETTINGS)).status).toBe(403);
    expect((await app.anonymous().get(SETTINGS)).status).toBe(401);
    await app.close();
  });
});

// Settings with the keys and the guard of the security policies, declared here because a plugin does not import `@bieberkit/auth`.
const requiredForAll = defineSetting({
  key: 'security.mfa.required-for-all',
  type: 'boolean',
  default: false,
  label,
  guard: (value, actor) => value === true && !actor.mfa,
});
const requiredSince = defineSetting({ key: 'security.mfa.required-since', type: 'string', default: '', label });
const secure = defineModule({ name: 'secure', settings: [requiredForAll, requiredSince] });

describeDialects('POL-05 the settings service refuses a change that locks the person out', ({ open }) => {
  async function world() {
    const app = await createTestApp({
      modules: [plugin.module, secure],
      open,
      tenant: NIL,
      roles: { manager: ['settings.read', 'settings.manage'] },
    });
    return { app, manager: await app.actingAs(app.newUser(), ['manager']) };
  }

  it('POL-05 a guard that says lock-out gives SETTINGS_SELF_LOCKOUT (409) and changes nothing', async () => {
    const { app, manager } = await world();
    const refused = await manager.put(`${SETTINGS}/security.mfa.required-for-all`, { value: true });
    expect([refused.status, refused.body['code']]).toEqual([409, 'SETTINGS_SELF_LOCKOUT']);
    expect((await manager.get(`${SETTINGS}/security.mfa.required-for-all`)).body).toMatchObject({
      value: false,
      hasValue: false,
    });
    expect((await auditOf(app)).filter((entry) => entry.action === 'settings.setting.updated')).toHaveLength(0);
    await app.close();
  });

  it('POL-05 the same value is allowed when it does not lock the person out, and turning it off is never refused', async () => {
    const { app, manager } = await world();
    const service = app.services.settings;
    await service.set(requiredForAll, true, { actorId: null });
    expect((await manager.put(`${SETTINGS}/security.mfa.required-for-all`, { value: false })).status).toBe(200);
    await app.close();
  });

  it('POL-02 turning the rule on stamps required-since, and turning it off clears it', async () => {
    const { app } = await world();
    const service = app.services.settings;
    await service.set(requiredForAll, true, { actorId: null });
    const since = await service.get(requiredSince);
    expect(Number.isNaN(Date.parse(since))).toBe(false);
    await service.set(requiredForAll, false, { actorId: null });
    expect(await service.get(requiredSince)).toBe('');
    await app.close();
  });
});
