/**
 * BieberKit
 *
 * @file        tools/tenant-isolation.test.ts
 * @description The net under tenant isolation: every route of the first-party plugins is declared here, and called by a person of another tenant who holds every permission there (DATA-09, DATA-19).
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

/**
 * A new route of a plugin fails the first case until it is declared below, either with a call from the other tenant or with the
 * reason why it holds nothing of a tenant. Declare it as `refused` when it names a row of a tenant, and `blind` when it lists or
 * reads: neither may show anything of tenant A, and nothing of tenant A may change.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { defineModule, defineSetting } from '../packages/core/src/index.ts';
import { createTestApp, TENANT_HEADER, USER_HEADER } from '../packages/testing/src/index.ts';
import type { Client, Reply, TestApp } from '../packages/testing/src/index.ts';
import audit from '../plugins/audit-log/src/index.ts';
import media from '../plugins/media/src/index.ts';
import notifications from '../plugins/notifications/src/index.ts';
import roles from '../plugins/roles/src/index.ts';
import settings from '../plugins/settings/src/index.ts';
import users from '../plugins/users/src/index.ts';

const NIL = '00000000-0000-0000-0000-000000000000';
const A = '01900000-0000-7000-8000-00000000000a';
const B = '01900000-0000-7000-8000-00000000000b';
const PASSWORD = 'correct horse battery staple';

const USERS = '/api/v1/users/users';
const ROLES = '/api/v1/roles/roles';
const SETTINGS = '/api/v1/settings/settings';
const NOTES = '/api/v1/notifications';
const MEDIA = '/api/v1/media/media';
const FOLDERS = '/api/v1/media/folders';
const AUDIT = '/api/v1/audit-log';

/** A one pixel PNG: only a picture that is uploaded has a thumbnail. */
const PNG = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  ),
);

/** A setting that a tenant has a value of its own for, so that the settings routes have something of a tenant to keep. */
const probe = defineModule({
  name: 'probe',
  settings: [defineSetting({ key: 'probe.note', type: 'string', default: '', scope: 'tenant', label: { en: 'Note' } })],
});

interface Ids {
  readonly victim: string;
  readonly role: string;
  readonly media: string;
  /** A picture that is uploaded, which `media` is not: that one is still waiting for its bytes. */
  readonly picture: string;
  readonly folder: string;
  readonly note: string;
  readonly entry: string;
  readonly hold: string;
  readonly transfer: string;
}

/** What a route of another tenant must do: refuse, or answer without showing anything of tenant A. */
type Case =
  | { readonly refused: (b: Client, ids: Ids) => Promise<Reply> }
  | { readonly blind: (b: Client, ids: Ids) => Promise<Reply> }
  | { readonly open: string };

const refused = (call: (b: Client, ids: Ids) => Promise<Reply>): Case => ({ refused: call });
const blind = (call: (b: Client, ids: Ids) => Promise<Reply>): Case => ({ blind: call });
const open = (why: string): Case => ({ open: why });

/** The routes that change an account. They are called for a person of tenant A, and for one who is in both tenants. */
const ACCOUNT_CHANGES: Readonly<Record<string, (b: Client, id: string) => Promise<Reply>>> = {
  'PATCH /api/v1/users/users/:id': (b, id) => b.patch(`${USERS}/${id}`, { email: 'taken@example.test' }, 1),
  'PUT /api/v1/users/users/:id/groups': (b, id) => b.put(`${USERS}/${id}/groups`, { groups: ['taken'] }),
  'POST /api/v1/users/users/:id/disable': (b, id) => b.post(`${USERS}/${id}/disable`, { reason: 'taken' }),
  'POST /api/v1/users/users/:id/enable': (b, id) => b.post(`${USERS}/${id}/enable`, {}),
  'DELETE /api/v1/users/users/:id': (b, id) => b.delete(`${USERS}/${id}`, 1),
  'POST /api/v1/users/users/:id/mfa/reset': (b, id) => b.post(`${USERS}/${id}/mfa/reset`, {}),
  'POST /api/v1/users/users/:id/reset-password': (b, id) => b.post(`${USERS}/${id}/reset-password`, {}),
  'POST /api/v1/users/users/:id/resend-invite': (b, id) => b.post(`${USERS}/${id}/resend-invite`, {}),
  'DELETE /api/v1/users/users/:id/sessions': (b, id) => b.delete(`${USERS}/${id}/sessions`, 1),
  'DELETE /api/v1/users/users/:id/sessions/:sessionId': (b, id) => b.delete(`${USERS}/${id}/sessions/${NIL}`, 1),
};

const CASES: Readonly<Record<string, Case>> = {
  'GET /api/v1/users/users': blind((b) => b.get(USERS)),
  'POST /api/v1/users/users': refused((b) =>
    b.post(USERS, { name: 'Nobody', email: 'nobody@example.test', password: PASSWORD }),
  ),
  'GET /api/v1/users/users/:id': refused((b, ids) => b.get(`${USERS}/${ids.victim}`)),
  'GET /api/v1/users/users/:id/sessions': refused((b, ids) => b.get(`${USERS}/${ids.victim}/sessions`)),
  'GET /api/v1/users/users/:id/permissions': refused((b, ids) => b.get(`${USERS}/${ids.victim}/permissions`)),
  ...Object.fromEntries(
    Object.entries(ACCOUNT_CHANGES).map(([route, call]) => [route, refused((b, ids) => call(b, ids.victim))]),
  ),
  'GET /api/v1/users/me': open('the account of the caller'),
  'PATCH /api/v1/users/me': open('the account of the caller'),

  'GET /api/v1/roles/roles': blind((b) => b.get(ROLES)),
  'GET /api/v1/roles/permissions': open('the permissions that the code declares'),
  'POST /api/v1/roles/roles': blind((b) => b.post(ROLES, { name: 'of-b', permissions: [] })),
  'GET /api/v1/roles/roles/:id': refused((b, ids) => b.get(`${ROLES}/${ids.role}`)),
  'GET /api/v1/roles/roles/:id/members': refused((b, ids) => b.get(`${ROLES}/${ids.role}/members`)),
  'PATCH /api/v1/roles/roles/:id': refused((b, ids) => b.patch(`${ROLES}/${ids.role}`, { name: 'taken' }, 1)),
  'DELETE /api/v1/roles/roles/:id': refused((b, ids) => b.delete(`${ROLES}/${ids.role}`, 1)),
  'POST /api/v1/roles/roles/:id/duplicate': refused((b, ids) =>
    b.post(`${ROLES}/${ids.role}/duplicate`, { name: 'copied' }),
  ),
  'POST /api/v1/roles/roles/:id/assign': refused((b, ids) =>
    b.post(`${ROLES}/${ids.role}/assign`, { userIds: [ids.victim] }),
  ),
  'POST /api/v1/roles/roles/:id/revoke': refused((b, ids) =>
    b.post(`${ROLES}/${ids.role}/revoke`, { userIds: [ids.victim] }),
  ),

  'GET /api/v1/settings/settings': blind((b) => b.get(SETTINGS)),
  'GET /api/v1/settings/settings/:key': blind((b) => b.get(`${SETTINGS}/probe.note`)),
  'PUT /api/v1/settings/settings/:key': blind((b) => b.put(`${SETTINGS}/probe.note`, { value: 'of-b' })),
  'DELETE /api/v1/settings/settings/:key': blind((b) => b.delete(`${SETTINGS}/probe.note`, 1)),
  'GET /api/v1/settings/export': blind((b) => b.get('/api/v1/settings/export')),
  'GET /api/v1/settings/system': refused((b) => b.get('/api/v1/settings/system')),
  'POST /api/v1/settings/system/test-mail': refused((b) => b.post('/api/v1/settings/system/test-mail', {})),
  'POST /api/v1/settings/import': blind((b) =>
    b.post('/api/v1/settings/import', { settings: [{ key: 'probe.note', value: 'of-b' }] }),
  ),
  'GET /api/v1/settings/public': open('the settings that every visitor reads'),
  'GET /api/v1/settings/look': open('how the admin looks, which the screen of the sign in is drawn with'),
  'GET /api/v1/settings/look/:name': open(
    'a picture of the look, which the screen of the sign in shows before anybody is known',
  ),
  'GET /api/v1/settings/site-policy': open('global maintenance status and public error messages for the site'),

  'GET /api/v1/notifications/me': blind((b) => b.get(`${NOTES}/me`)),
  'GET /api/v1/notifications/me/unread-count': open('a count of the own notifications of the caller'),
  'GET /api/v1/notifications/me/preferences': open('the choices of the caller'),
  'PUT /api/v1/notifications/me/preferences': open('the choices of the caller'),
  'POST /api/v1/notifications/me/read-all': open('the own notifications of the caller'),
  'POST /api/v1/notifications/me/:id/read': refused((b, ids) => b.post(`${NOTES}/me/${ids.note}/read`, {})),
  'DELETE /api/v1/notifications/me/:id': refused((b, ids) => b.delete(`${NOTES}/me/${ids.note}`, 1)),
  'POST /api/v1/notifications/send': refused((b, ids) =>
    b.post(`${NOTES}/send`, { to: [ids.victim], title: 'from-b' }),
  ),
  'GET /api/v1/notifications/notifications': blind((b) => b.get(`${NOTES}/notifications`)),
  'GET /api/v1/notifications/notifications/:id': refused((b, ids) => b.get(`${NOTES}/notifications/${ids.note}`)),
  'DELETE /api/v1/notifications/notifications/:id': refused((b, ids) =>
    b.delete(`${NOTES}/notifications/${ids.note}`, 1),
  ),

  // A bulk call answers 200 with an outcome for each row: it is a refusal when no row was changed.
  'POST /api/v1/notifications/notifications/bulk': refused(async (b, ids) => {
    const reply = await b.post(`${NOTES}/notifications/bulk`, {
      operation: 'delete',
      items: [{ id: ids.note, version: 1 }],
    });
    return rows(reply).some((row) => row['status'] === 'ok') ? reply : { ...reply, status: 404, body: {} };
  }),

  'GET /api/v1/media/media': blind((b) => b.get(MEDIA)),
  'GET /api/v1/media/limits': blind((b) => b.get('/api/v1/media/limits')),
  'GET /api/v1/media/media/thumbnails': blind((b, ids) => b.get(`${MEDIA}/thumbnails?ids=${ids.picture}`)),
  'POST /api/v1/media/media': refused((b, ids) =>
    b.post(MEDIA, { filename: 'in.png', contentType: 'image/png', size: 1, folderId: ids.folder }),
  ),
  'GET /api/v1/media/media/:id': refused((b, ids) => b.get(`${MEDIA}/${ids.media}`)),
  'PATCH /api/v1/media/media/:id': refused((b, ids) => b.patch(`${MEDIA}/${ids.media}`, { alt: 'taken' }, 1)),
  'DELETE /api/v1/media/media/:id': refused((b, ids) => b.delete(`${MEDIA}/${ids.media}`, 1)),
  'POST /api/v1/media/media/:id/upload-url': refused((b, ids) => b.post(`${MEDIA}/${ids.media}/upload-url`, {})),
  'POST /api/v1/media/media/:id/confirm': refused((b, ids) => b.post(`${MEDIA}/${ids.media}/confirm`, {})),
  'GET /api/v1/media/media/:id/url': refused((b, ids) => b.get(`${MEDIA}/${ids.media}/url`)),
  'GET /api/v1/media/media/:id/content': refused((b, ids) => b.get(`${MEDIA}/${ids.media}/content`)),
  'GET /api/v1/media/folders': blind((b, ids) => b.get(`${FOLDERS}?parentId=${ids.folder}`)),
  'POST /api/v1/media/folders': refused((b, ids) => b.post(FOLDERS, { name: 'inside', parentId: ids.folder })),
  'PATCH /api/v1/media/folders/:id': refused((b, ids) => b.patch(`${FOLDERS}/${ids.folder}`, { name: 'taken' }, 1)),
  'DELETE /api/v1/media/folders/:id': refused((b, ids) => b.delete(`${FOLDERS}/${ids.folder}`, 1)),

  'GET /api/v1/audit-log/entries': blind((b) => b.get(`${AUDIT}/entries`)),
  'GET /api/v1/audit-log/entries/:id': refused((b, ids) => b.get(`${AUDIT}/entries/${ids.entry}`)),
  'GET /api/v1/audit-log/actions': open('the names of actions, with no row of anyone'),
  // The export is a file and not JSON, so it is read as text.
  'GET /api/v1/audit-log/export': blind(async () => {
    const reply = await app.server.inject({
      method: 'GET',
      url: `${AUDIT}/export?format=ndjson`,
      headers: { [USER_HEADER]: intruderId, [TENANT_HEADER]: B },
    });
    return { status: reply.statusCode, headers: reply.headers, body: { text: reply.body } };
  }),
  'GET /api/v1/audit-log/holds': blind((b) => b.get(`${AUDIT}/holds`)),
  'POST /api/v1/audit-log/holds': blind((b) => b.post(`${AUDIT}/holds`, { entity: 'roles.Role', reason: 'of-b' })),
  'DELETE /api/v1/audit-log/holds/:id': refused((b, ids) => b.delete(`${AUDIT}/holds/${ids.hold}`, 1)),

  // The list of printable documents, which every server answers, with none when the project declares none (DOC-02). A project that
  // declares some lists only those that the caller may print of an entity that the caller may read, in the tenant of the request.
  'GET /api/v1/documents/definitions': blind((b) => b.get('/api/v1/documents/definitions')),

  // The exports of the framework, which every server has (IO-05). What a file holds is checked in transfer-security.
  'GET /api/v1/transfers/definitions': blind((b) => b.get('/api/v1/transfers/definitions')),
  'POST /api/v1/transfers/exports': blind((b, ids) =>
    b.post('/api/v1/transfers/exports', { definition: 'users.people', format: 'csv', ids: [ids.victim] }),
  ),
  'GET /api/v1/transfers': blind((b) => b.get('/api/v1/transfers')),
  'GET /api/v1/transfers/:id': refused((b, ids) => b.get(`/api/v1/transfers/${ids.transfer}`)),
  'DELETE /api/v1/transfers/:id': refused((b, ids) => b.delete(`/api/v1/transfers/${ids.transfer}`, 1)),
  'GET /api/v1/transfers/definitions/:name/template': open(
    'a file of the headers of the columns, with no row of anyone',
  ),
  'POST /api/v1/transfers/imports': blind((b) =>
    b.post('/api/v1/transfers/imports', { definition: 'users.people', filename: 'a.csv', size: 10 }),
  ),
  'POST /api/v1/transfers/imports/:id/uploaded': refused((b, ids) =>
    b.post(`/api/v1/transfers/imports/${ids.transfer}/uploaded`, {}),
  ),
  'POST /api/v1/transfers/imports/:id/check': refused((b, ids) =>
    b.post(`/api/v1/transfers/imports/${ids.transfer}/check`, { mapping: { name: 0 }, policy: 'fail' }),
  ),
  'POST /api/v1/transfers/imports/:id/run': refused((b, ids) =>
    b.post(`/api/v1/transfers/imports/${ids.transfer}/run`, {}),
  ),
};

const record = (value: unknown): Record<string, unknown> => Object(value);
const data = (reply: Reply): Record<string, unknown> => record(reply.body['data']);
const rows = (reply: Reply): Record<string, unknown>[] => (Array.isArray(reply.body['data']) ? reply.body['data'] : []);

let app: TestApp;
let system: Client;
let owner: Client;
let intruder: Client;
let intruderId: string;
let ids: Ids;
let shared: string;

let accounts = 0;
async function account(name: string): Promise<string> {
  accounts += 1;
  const made = await app.services.auth.api.signUpEmail({
    body: { email: `${name}-${String(accounts)}@example.test`, password: PASSWORD, name },
  });
  return made.user.id;
}

const read = async (client: Client, url: string): Promise<unknown> => (await client.get(url)).body;

/** Everything of tenant A that a route could change, as those who may see it read it. */
async function ofA(): Promise<unknown> {
  return {
    victim: await read(system, `${USERS}/${ids.victim}`),
    shared: await read(system, `${USERS}/${shared}`),
    sessions: await read(system, `${USERS}/${ids.victim}/sessions`),
    role: await read(owner, `${ROLES}/${ids.role}`),
    media: await read(owner, `${MEDIA}/${ids.media}`),
    folders: await read(owner, FOLDERS),
    setting: await read(owner, `${SETTINGS}/probe.note`),
    holds: await read(owner, `${AUDIT}/holds`),
    transfers: await read(owner, '/api/v1/transfers'),
    notes: rows(await system.get(`${NOTES}/notifications?pageSize=100`))
      .filter((row) => String(row['title']).startsWith('zzmark'))
      .map((row) => [row['title'], row['readAt']]),
  };
}

beforeAll(async () => {
  app = await createTestApp({
    modules: [users.module, roles.module, settings.module, notifications.module, media.module, audit.module, probe],
    tenant: NIL,
  });
  system = await app.actingAs(app.newUser(), ['admin']);
  const a = app.withTenant(A);
  const b = app.withTenant(B);
  owner = await a.actingAs(await account('owner'), ['admin']);
  intruderId = await account('intruder');
  intruder = await b.actingAs(intruderId, ['admin']);

  const role = String((await owner.post(ROLES, { name: 'zzmark-role', permissions: [] })).body['id']);
  const victim = await account('zzmark-victim');
  await owner.post(`${ROLES}/${role}/assign`, { userIds: [victim] });
  await owner.put(`${USERS}/${victim}/groups`, { groups: ['zzmark-group'] });
  // A person of both tenants.
  shared = await account('shared');
  await a.actingAs(shared, ['admin']);
  await b.actingAs(shared, ['admin']);

  const folder = String(data(await owner.post(FOLDERS, { name: 'zzmark-folder' }))['id']);
  await owner.post(FOLDERS, { name: 'zzmark-child', parentId: folder });
  const file = String(
    data(await owner.post(MEDIA, { filename: 'zzmark-file.png', contentType: 'image/png', size: 9 }))['id'],
  );
  const picture = String(
    data(await owner.post(MEDIA, { filename: 'zzmark-picture.png', contentType: 'image/png', size: PNG.length }))['id'],
  );
  const signed = await owner.post(`${MEDIA}/${picture}/upload-url`, {});
  await app.disk.upload(String(signed.body['url']), Object(signed.body['headers']), PNG);
  await owner.post(`${MEDIA}/${picture}/confirm`, {});
  await owner.post(`${NOTES}/send`, { to: [victim], title: 'zzmark-note' });
  await owner.put(`${SETTINGS}/probe.note`, { value: 'zzmark-setting' });
  const hold = String((await owner.post(`${AUDIT}/holds`, { recordId: role, reason: 'zzmark-hold' })).body['id']);
  const note = String(rows(await system.get(`${NOTES}/notifications?pageSize=100`))[0]?.['id']);
  const entry = String(rows(await owner.get(`${AUDIT}/entries`))[0]?.['id']);
  const transfer = String(
    data(await owner.post('/api/v1/transfers/exports', { definition: 'users.people', format: 'csv' }))['id'],
  );
  ids = { victim, role, media: file, picture, folder, note, entry, hold, transfer };
});

afterAll(async () => {
  await app.close();
});

describe('DATA-19 no route of a plugin reaches another tenant', () => {
  it('DATA-19 every route of the server is declared here, and nothing that is declared is gone', () => {
    // The cases below mean something only when tenant A holds a row of each kind.
    expect(Object.values(ids).filter((id) => !/^[0-9a-f-]{36}$/.test(id))).toEqual([]);
    const served = app.server.routes().map((route) => `${route.method} ${route.url}`);
    expect(served.filter((route) => CASES[route] === undefined).toSorted()).toEqual([]);
    expect(Object.keys(CASES).filter((route) => !served.includes(route))).toEqual([]);
    // A route that changes an account is also tried against a person who is in both tenants.
    const changes = served.filter((route) => route.includes(`${USERS}/:id`) && !route.startsWith('GET '));
    expect(changes.filter((route) => ACCOUNT_CHANGES[route] === undefined)).toEqual([]);
  });

  it('DATA-09 a person with every permission in tenant B sees and changes nothing of tenant A', async () => {
    const before = await ofA();
    const mails = app.mailbox.length;
    const marks = ['zzmark', ids.victim, ids.role, ids.media, ids.picture, ids.note, ids.hold, ids.transfer];
    const failures: string[] = [];
    for (const [route, one] of Object.entries(CASES)) {
      if ('open' in one) continue;
      const must = 'refused' in one;
      const reply = await ('refused' in one ? one.refused : one.blind)(intruder, ids);
      const body = JSON.stringify(reply.body);
      // A refusal for a malformed request would prove nothing, so only these count.
      if (must && ![403, 404, 422].includes(reply.status)) failures.push(`${route}: ${String(reply.status)} ${body}`);
      // The id that the caller sent may come back in a refusal; a name or a value of tenant A may not.
      const shown = must ? ['zzmark'] : marks;
      if (shown.some((mark) => body.includes(mark))) failures.push(`${route} shows tenant A: ${body.slice(0, 200)}`);
    }
    expect(failures).toEqual([]);
    expect(await ofA()).toEqual(before);
    expect(app.mailbox.length).toBe(mails);
  });

  it('DATA-09 asking for people by their ids gives nothing of another tenant', async () => {
    const asked = `${USERS}?ids=${ids.victim}`;
    expect(rows(await intruder.get(asked))).toEqual([]);
    // The same call finds the person in their own tenant, so the empty answer means something.
    expect(rows(await owner.get(asked)).map((row) => row['id'])).toEqual([ids.victim]);
  });

  it('DATA-19 a person of both tenants is not changed from inside one of them', async () => {
    const before = await ofA();
    const mails = app.mailbox.length;
    const failures: string[] = [];
    for (const [route, call] of Object.entries(ACCOUNT_CHANGES)) {
      const reply = await call(intruder, shared);
      if (reply.status !== 403 || reply.body['code'] !== 'USERS_SHARED_ACCOUNT')
        failures.push(`${route}: ${String(reply.status)} ${String(reply.body['code'])}`);
    }
    expect(failures).toEqual([]);
    expect(await ofA()).toEqual(before);
    expect(app.mailbox.length).toBe(mails);
  });

  it('DATA-19 a refused request writes nothing: no account is left by a create without a role', async () => {
    expect(rows(await system.get(`${USERS}?q=nobody%40example.test`))).toEqual([]);
  });

  it('DATA-19 what is allowed stays allowed: in the own tenant, and for the whole system', async () => {
    // The picture has a thumbnail for its own tenant, so the empty answer to the other one means something.
    expect(rows(await owner.get(`${MEDIA}/thumbnails?ids=${ids.picture}`)).map((row) => row['id'])).toEqual([
      ids.picture,
    ]);
    // Its own person, whose account is of tenant A alone.
    const own = await owner.put(`${USERS}/${ids.victim}/groups`, { groups: ['zzmark-other'] });
    expect([own.status, own.body['code']]).toEqual([200, undefined]);
    const sent = await owner.post(`${NOTES}/send`, { to: [ids.victim], title: 'zzmark-again' });
    expect(sent.status).toBe(202);
    const made = await owner.post(USERS, {
      name: 'Added',
      email: 'added@example.test',
      password: PASSWORD,
      roles: [ids.role],
    });
    expect([made.status, made.body['code']]).toEqual([201, undefined]);
    // The whole system changes a person of two tenants, and reads the support list.
    const changed = await system.put(`${USERS}/${shared}/groups`, { groups: ['by-system'] });
    expect([changed.status, changed.body['code']]).toEqual([200, undefined]);
    expect(rows(await system.get(`${NOTES}/notifications?pageSize=100`)).length).toBeGreaterThan(0);
  });
});
