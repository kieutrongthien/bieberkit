/**
 * BieberKit
 *
 * @file        plugins/media/src/index.test.ts
 * @description Tests of the media plugin: the upload flow, fixed visibility, read URLs, deletion after commit, metadata, folders, filters and limits (S-01, S-02, MED-01 to MED-08).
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

import { createHash } from 'node:crypto';
import { crc32, deflateSync } from 'node:zlib';
import { readEnv } from '@bieberkit/core';
import { afterEach, expect, it, vi } from 'vitest';
import { addTag, AuditLog, entityOfSchema, listTags, runAsTenant, runInUnitOfWork } from '@bieberkit/data/orm';
import { createTestApp, describeDialects, TENANT_HEADER, USER_HEADER } from '@bieberkit/testing';
import type { Client, TestApp, TestAppOptions } from '@bieberkit/testing';
import plugin, { deleteObjectJob, Media, pathOf, prunePendingJob } from './index.ts';
import { mediaSettings } from './settings/library.ts';
import { en } from './admin/messages/en.ts';
import { vi as vi_ } from './admin/messages/vi.ts';
import { zh } from './admin/messages/zh.ts';

const MEDIA = '/api/v1/media/media';
const FOLDERS = '/api/v1/media/folders';
const HOUR = 3_600_000;
/** A one pixel PNG, which the storage recognises by its bytes and not by its name. */
const PNG = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  ),
);
const TEXT = new TextEncoder().encode('hello, world\n');

const dataOf = (body: Readonly<Record<string, unknown>>): Record<string, unknown> => Object(body['data']);
const listOf = (body: Readonly<Record<string, unknown>>): Record<string, unknown>[] => {
  const data = body['data'];
  return Array.isArray(data) ? data : [];
};

/** In one order, to compare two sets of ids. */
const byName = (list: readonly string[]): string[] => list.toSorted((a, b) => a.localeCompare(b));

const events = async (app: TestApp): Promise<{ event: string; payload: unknown }[]> =>
  (await app.db.orm.em.getConnection().execute('select event, payload from bk_outbox order by created_at')).map(
    (row: { event: string; payload: unknown }) => ({
      event: row.event,
      payload: typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload,
    }),
  );

const audits = async (app: TestApp): Promise<string[]> =>
  runInUnitOfWork(app.db, async (em) =>
    (await em.find(AuditLog, {}, { orderBy: { at: 'asc' } }))
      .map((row) => row.action)
      .filter((action) => action.startsWith('media.')),
  );

const keys = (app: TestApp): string[] => [...app.disk.files.keys()].toSorted();

interface NewFile {
  readonly filename: string;
  readonly contentType: string;
  readonly size?: number;
  readonly visibility?: 'private' | 'public';
  readonly folderId?: string;
  readonly alt?: string;
}

/** A record, a signed URL, the bytes sent as a browser would, and the confirmation. Answers the id. */
async function uploaded(app: TestApp, client: Client, file: NewFile, bytes: Uint8Array): Promise<string> {
  const made = await client.post(MEDIA, { size: bytes.length, ...file });
  expect(made.status).toBe(201);
  const id = String(dataOf(made.body)['id']);
  const signed = await client.post(`${MEDIA}/${id}/upload-url`, {});
  expect(signed.status).toBe(200);
  await app.disk.upload(String(signed.body['url']), Object(signed.body['headers']), bytes);
  const confirmed = await client.post(`${MEDIA}/${id}/confirm`, {});
  expect(confirmed.status).toBe(200);
  return id;
}

const declaredTypes = (text: string): unknown => readEnv(plugin.envSchema, { MEDIA_ALLOWED_TYPES: text });

const declaredWidths = (text: string): unknown =>
  Reflect.get(readEnv(plugin.envSchema, { MEDIA_IMAGE_WIDTHS: text }), 'MEDIA_IMAGE_WIDTHS');

/** One chunk of a PNG: its length, type, data and checksum. */
const chunk = (type: string, data: Buffer): Buffer => {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const framed = Buffer.alloc(body.length + 8);
  framed.writeUInt32BE(data.length, 0);
  body.copy(framed, 4);
  framed.writeUInt32BE(crc32(body), body.length + 4);
  return framed;
};

/** A real picture of one color, written as the PNG format says. */
function picture(width: number, height: number): Promise<Uint8Array> {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  // Eight bits for each of red, green and blue.
  header.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, 90)]);
  return Promise.resolve(
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}

async function variantsOf(app: TestApp, client: Client, id: string): Promise<Record<string, unknown>> {
  while ((await app.runOutbox()) > 0);
  return dataOf((await client.get(`${MEDIA}/${id}`)).body);
}

afterEach(() => {
  vi.useRealTimers();
});

describeDialects('MED the media plugin', ({ open }) => {
  async function world(options: Partial<TestAppOptions> = {}) {
    const app = await createTestApp({
      modules: [plugin.module],
      open,
      roles: {
        uploader: ['media.upload', 'media.read'],
        reader: ['media.read'],
        manager: ['media.read', 'media.upload', 'media.manage'],
      },
      ...options,
    });
    const uploader = await app.actingAs(app.newUser(), ['uploader']);
    const manager = await app.actingAs(app.newUser(), ['manager']);
    return { app, uploader, manager };
  }

  it('S-01 the upload flow makes the file ready under the folder of its tenant, with the type that the bytes are', async () => {
    const { app, uploader } = await world();
    const id = await uploaded(app, uploader, { filename: 'logo.png', contentType: 'image/png' }, PNG);
    const row = dataOf((await uploader.get(`${MEDIA}/${id}`)).body);
    expect(row).toMatchObject({
      status: 'ready',
      size: PNG.length,
      contentType: 'image/png',
      kind: 'image',
      visibility: 'private',
    });
    expect(pathOf({ id, filename: 'logo.png', tenantId: app.tenant })).toBe(`${app.tenant}/media/${id}/logo.png`);
    expect(keys(app)).toEqual([`private/${app.tenant}/media/${id}/logo.png`]);
    await app.close();
  });

  it('MED-08 refused bytes leave a rejected record and no object; a good confirm emits media.file.confirmed', async () => {
    const { app, uploader } = await world();
    const made = await uploader.post(MEDIA, { filename: 'fake.png', contentType: 'image/png', size: 5 });
    const fake = String(dataOf(made.body)['id']);
    const signed = await uploader.post(`${MEDIA}/${fake}/upload-url`, {});
    await app.disk.upload(
      String(signed.body['url']),
      Object(signed.body['headers']),
      new TextEncoder().encode('hello'),
    );
    const refused = await uploader.post(`${MEDIA}/${fake}/confirm`, {});
    expect(refused.status).toBe(422);
    expect(refused.body['code']).toBe('STORAGE_UPLOAD_REJECTED');
    expect(dataOf((await uploader.get(`${MEDIA}/${fake}`)).body)['status']).toBe('rejected');
    expect(keys(app)).toEqual([]);
    expect((await uploader.post(`${MEDIA}/${fake}/confirm`, {})).body['code']).toBe('MEDIA_NOT_PENDING');

    const good = await uploaded(app, uploader, { filename: 'logo.png', contentType: 'image/png' }, PNG);
    expect((await events(app)).filter((row) => row.event === 'media.file.confirmed')).toEqual([
      { event: 'media.file.confirmed', payload: { id: good, path: `${app.tenant}/media/${good}/logo.png` } },
    ]);
    expect((await uploader.post(`${MEDIA}/${good}/confirm`, {})).status).toBe(409);
    expect((await uploader.post(`${MEDIA}/${good}/upload-url`, {})).body['code']).toBe('MEDIA_ALREADY_READY');
    await app.close();
  });

  it('MED-01 visibility is chosen when the record is made, is the key prefix, and never changes', async () => {
    const { app, uploader, manager } = await world();
    const id = await uploaded(
      app,
      uploader,
      { filename: 'banner.png', contentType: 'image/png', visibility: 'public' },
      PNG,
    );
    expect(keys(app)).toEqual([`public/${app.tenant}/media/${id}/banner.png`]);
    const changed = await manager.patch(`${MEDIA}/${id}`, { visibility: 'private' }, 1);
    expect(changed.status).toBe(400);
    expect(dataOf((await manager.get(`${MEDIA}/${id}`)).body)['visibility']).toBe('public');
    await app.close();
  });

  it('OPS-04 a download of a private file is audited when MEDIA_AUDIT_DOWNLOADS is on, a public one never, and by default none', async () => {
    const on = await world({
      pluginEnv: { MEDIA_AUDIT_DOWNLOADS: true },
      disk: { signing: true, publicBaseUrl: 'https://cdn.example.test' },
    });
    const secret = await uploaded(on.app, on.uploader, { filename: 'secret.png', contentType: 'image/png' }, PNG);
    const shown = await uploaded(
      on.app,
      on.uploader,
      { filename: 'open.png', contentType: 'image/png', visibility: 'public' },
      PNG,
    );
    await on.uploader.get(`${MEDIA}/${secret}/url`);
    await on.uploader.get(`${MEDIA}/${shown}/url`);
    expect((await audits(on.app)).filter((action) => action === 'media.file.downloaded')).toHaveLength(1);
    const [entry] = await runInUnitOfWork(on.app.db, (em) => em.find(AuditLog, { action: 'media.file.downloaded' }));
    expect(JSON.parse(String(entry?.data))).toMatchObject({ filename: 'secret.png', via: 'url' });
    await on.app.close();
    const off = await world({ disk: { signing: true, publicBaseUrl: 'https://cdn.example.test' } });
    const quiet = await uploaded(off.app, off.uploader, { filename: 'quiet.png', contentType: 'image/png' }, PNG);
    await off.uploader.get(`${MEDIA}/${quiet}/url`);
    expect((await audits(off.app)).filter((action) => action === 'media.file.downloaded')).toHaveLength(0);
    await off.app.close();
  });

  it('MED-02 a private file gets a signed URL and never a public one; a public file gets its public URL', async () => {
    const { app, uploader } = await world({ disk: { signing: true, publicBaseUrl: 'https://cdn.example.test' } });
    const secret = await uploaded(app, uploader, { filename: 'secret.png', contentType: 'image/png' }, PNG);
    const shown = await uploaded(
      app,
      uploader,
      { filename: 'open.png', contentType: 'image/png', visibility: 'public' },
      PNG,
    );
    const signed = await uploader.get(`${MEDIA}/${secret}/url`);
    expect(signed.status).toBe(200);
    expect(String(signed.body['url'])).toMatch(/^memory:\/\//);
    expect(signed.body['expiresAt']).toEqual(expect.any(Number));
    await expect(
      app.services.storage.url(pathOf({ id: secret, filename: 'secret.png', tenantId: app.tenant })),
    ).rejects.toMatchObject({ code: 'STORAGE_NOT_PUBLIC' });
    expect((await uploader.get(`${MEDIA}/${shown}/url`)).body).toEqual({
      url: `https://cdn.example.test/public/${app.tenant}/media/${shown}/open.png`,
      expiresAt: null,
    });
    const pending = String(
      dataOf((await uploader.post(MEDIA, { filename: 'later.png', contentType: 'image/png', size: 9 })).body)['id'],
    );
    expect((await uploader.get(`${MEDIA}/${pending}/url`)).body['code']).toBe('MEDIA_NOT_READY');
    const stranger = await app.actingAs(app.newUser());
    expect((await stranger.get(`${MEDIA}/${secret}/url`)).status).toBe(403);
    await app.close();
  });

  it('MED-02 on a disk that cannot sign, the URL is the content route, which streams the file after the permission check', async () => {
    const { app, uploader } = await world({ disk: { signing: false } });
    const made = await uploader.post(MEDIA, { filename: 'notes.txt', contentType: 'text/plain', size: TEXT.length });
    const id = String(dataOf(made.body)['id']);
    // No browser upload without signing: the bytes are put where a signed upload would have put them.
    await app.services.storage.put(pathOf({ id, filename: 'notes.txt', tenantId: app.tenant }), TEXT);
    expect((await uploader.post(`${MEDIA}/${id}/confirm`, {})).status).toBe(200);
    expect((await uploader.get(`${MEDIA}/${id}/url`)).body).toEqual({ url: `${MEDIA}/${id}/content`, expiresAt: null });
    const reader = app.newUser();
    await app.actingAs(reader, ['reader']);
    const reply = await app.server.inject({
      method: 'GET',
      url: `${MEDIA}/${id}/content`,
      headers: { [USER_HEADER]: reader.id, [TENANT_HEADER]: app.tenant },
    });
    expect(reply.statusCode).toBe(200);
    // The answer of inject is text, so the case streams a text file.
    expect(reply.body).toBe('hello, world\n');
    expect(reply.headers['content-type']).toBe('text/plain');
    expect(reply.headers['x-content-type-options']).toBe('nosniff');
    expect(String(reply.headers['content-disposition'])).toMatch(/^attachment; filename="notes.txt"/);
    const anonymous = await app.server.inject({
      method: 'GET',
      url: `${MEDIA}/${id}/content`,
      headers: { [TENANT_HEADER]: app.tenant },
    });
    expect(anonymous.statusCode).toBe(401);
    await app.close();
  });

  it('MED-02 S-07 the content route answers a Range with 206, 416 past the end, and audits a download once, not each seek', async () => {
    const { app, uploader } = await world({ disk: { signing: false }, pluginEnv: { MEDIA_AUDIT_DOWNLOADS: true } });
    const made = await uploader.post(MEDIA, { filename: 'notes.txt', contentType: 'text/plain', size: TEXT.length });
    const id = String(dataOf(made.body)['id']);
    await app.services.storage.put(pathOf({ id, filename: 'notes.txt', tenantId: app.tenant }), TEXT);
    expect((await uploader.post(`${MEDIA}/${id}/confirm`, {})).status).toBe(200);
    const reader = app.newUser();
    await app.actingAs(reader, ['reader']);
    const get = (range?: string, extra: Record<string, string> = {}) =>
      app.server.inject({
        method: 'GET',
        url: `${MEDIA}/${id}/content`,
        headers: {
          [USER_HEADER]: reader.id,
          [TENANT_HEADER]: app.tenant,
          ...(range === undefined ? {} : { range }),
          ...extra,
        },
      });
    const whole = await get();
    expect([whole.statusCode, whole.headers['accept-ranges'], whole.body]).toEqual([200, 'bytes', 'hello, world\n']);
    const middle = await get('bytes=7-11');
    expect([middle.statusCode, middle.headers['content-range'], middle.headers['content-length'], middle.body]).toEqual(
      [206, 'bytes 7-11/13', '5', 'world'],
    );
    expect(middle.headers['content-type']).toBe('text/plain');
    expect(middle.headers['x-content-type-options']).toBe('nosniff');
    expect(String(middle.headers['content-disposition'])).toMatch(/^attachment; filename="notes.txt"/);
    const tail = await get('bytes=-6');
    expect([tail.statusCode, tail.headers['content-range'], tail.body]).toEqual([206, 'bytes 7-12/13', 'world\n']);
    const past = await get('bytes=13-');
    expect([past.statusCode, past.headers['content-range'], past.body]).toEqual([416, 'bytes */13', '']);
    // A header that cannot be read, and a request that waits on a validator, get the whole file.
    expect((await get('bytes=0-1,4-5')).body).toBe('hello, world\n');
    expect((await get('bytes=0-1', { 'if-range': '"x"' })).body).toBe('hello, world\n');
    // The permission holds for a Range.
    const anonymous = await app.server.inject({
      method: 'GET',
      url: `${MEDIA}/${id}/content`,
      headers: { [TENANT_HEADER]: app.tenant, range: 'bytes=0-1' },
    });
    expect(anonymous.statusCode).toBe(401);
    // Each read from the first byte counts once: the whole file, and the two answers that fell back to it. A seek into the file, a
    // tail and a refused range do not.
    expect((await audits(app)).filter((action) => action === 'media.file.downloaded')).toHaveLength(3);
    const start = await get('bytes=0-3');
    expect([start.statusCode, start.body]).toEqual([206, 'hell']);
    expect((await audits(app)).filter((action) => action === 'media.file.downloaded')).toHaveLength(4);
    await app.close();
  });

  it('SEC-23 a filename with a quote, a semicolon, a line break or a path is refused when the record is made', async () => {
    const { app, uploader } = await world({ disk: { signing: false } });
    for (const filename of [
      "a\"; filename*=UTF-8''evil.txt",
      'a;b.txt',
      'a\r\nb.txt',
      '../a.txt',
      'a/b.txt',
      'a\\b.txt',
    ]) {
      const made = await uploader.post(MEDIA, { filename, contentType: 'text/plain', size: TEXT.length });
      expect([filename, made.status, made.body['code']]).toEqual([filename, 400, 'HTTP_VALIDATION_FAILED']);
    }
    await app.close();
  });

  it('MED-03 deleting a record removes its object only after commit, through the outbox', async () => {
    const { app, uploader, manager } = await world();
    const id = await uploaded(app, uploader, { filename: 'logo.png', contentType: 'image/png' }, PNG);
    expect((await uploader.delete(`${MEDIA}/${id}`, 1)).status).toBe(403);
    expect((await manager.delete(`${MEDIA}/${id}`, 1)).status).toBe(204);
    expect((await manager.get(`${MEDIA}/${id}`)).status).toBe(404);
    expect((await events(app)).filter((row) => row.event === 'media.file.deleted')).toEqual([
      { event: 'media.file.deleted', payload: { path: `${app.tenant}/media/${id}/logo.png` } },
    ]);
    // The row is gone, the object waits for the worker.
    expect(keys(app)).toHaveLength(1);
    while ((await app.runOutbox()) > 0);
    expect(keys(app)).toEqual([]);
    expect(plugin.module.contributions['subscriptions']).toContainEqual({
      event: 'media.file.deleted',
      job: deleteObjectJob,
    });
    await app.close();
  });

  it('MED-03 a record still pending after MEDIA_PENDING_TTL_HOURS is deleted with its object by a scheduled job', async () => {
    const { app, uploader } = await world({ pluginEnv: { MEDIA_PENDING_TTL_HOURS: 2 } });
    const stale = String(
      dataOf((await uploader.post(MEDIA, { filename: 'stale.png', contentType: 'image/png', size: PNG.length })).body)[
        'id'
      ],
    );
    const signed = await uploader.post(`${MEDIA}/${stale}/upload-url`, {});
    await app.disk.upload(String(signed.body['url']), Object(signed.body['headers']), PNG);
    const ready = await uploaded(app, uploader, { filename: 'kept.png', contentType: 'image/png' }, PNG);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 3 * HOUR);
    const fresh = String(
      dataOf((await uploader.post(MEDIA, { filename: 'fresh.png', contentType: 'image/png', size: 9 })).body)['id'],
    );
    await app.queue.dispatch(prunePendingJob, {});
    while ((await app.runOutbox()) > 0);
    expect((await uploader.get(`${MEDIA}/${stale}`)).status).toBe(404);
    expect((await uploader.get(`${MEDIA}/${fresh}`)).status).toBe(200);
    expect((await uploader.get(`${MEDIA}/${ready}`)).status).toBe(200);
    expect(keys(app)).toEqual([`private/${app.tenant}/media/${ready}/kept.png`]);
    expect(await audits(app)).toContain('media.file.expired');
    expect(plugin.module.contributions['schedules']).toEqual([{ job: prunePendingJob, cron: '41 * * * *' }]);
    await app.close();
  });

  it('MED-04 confirm stores the SHA-256 of the bytes; PATCH changes alt, description and folder only', async () => {
    const { app, uploader, manager } = await world();
    const id = await uploaded(app, uploader, { filename: 'logo.png', contentType: 'image/png', alt: 'A dot' }, PNG);
    expect(dataOf((await manager.get(`${MEDIA}/${id}`)).body)).toMatchObject({
      alt: 'A dot',
      checksum: createHash('sha256').update(PNG).digest('hex'),
    });
    const folder = String(dataOf((await manager.post(FOLDERS, { name: 'Logos' })).body)['id']);
    const changed = await manager.patch(
      `${MEDIA}/${id}`,
      { alt: 'The logo', description: 'Used in the header', folderId: folder },
      1,
    );
    expect(changed.status).toBe(200);
    expect(dataOf(changed.body)).toMatchObject({
      alt: 'The logo',
      description: 'Used in the header',
      folderId: folder,
    });
    for (const field of [{ filename: 'other.png' }, { size: 1 }, { contentType: 'text/plain' }, { checksum: 'x' }])
      expect((await manager.patch(`${MEDIA}/${id}`, field, 1)).status).toBe(400);
    expect(
      (await manager.patch(`${MEDIA}/${id}`, { folderId: '0190f6b2-7c4e-7000-8000-0000000000c1' }, 1)).body['code'],
    ).toBe('MEDIA_FOLDER_NOT_FOUND');
    expect((await uploader.patch(`${MEDIA}/${id}`, { alt: 'x' }, 1)).status).toBe(403);
    await app.close();
  });

  it('MED-05 folders nest to a depth of 8, names are unique in a parent, and only an empty folder is deleted', async () => {
    const { app, uploader, manager } = await world();
    const root = String(dataOf((await manager.post(FOLDERS, { name: 'Brand' })).body)['id']);
    expect((await manager.post(FOLDERS, { name: 'Brand' })).body['code']).toBe('MEDIA_FOLDER_NAME_TAKEN');
    expect((await manager.post(FOLDERS, { name: 'Brand', parentId: root })).status).toBe(201);
    let parent = root;
    for (let depth = 2; depth <= 8; depth += 1)
      parent = String(
        dataOf((await manager.post(FOLDERS, { name: `Level ${String(depth)}`, parentId: parent })).body)['id'],
      );
    const tooDeep = await manager.post(FOLDERS, { name: 'Level 9', parentId: parent });
    expect(tooDeep.status).toBe(422);
    expect(tooDeep.body['code']).toBe('MEDIA_FOLDER_TOO_DEEP');
    const children = listOf((await manager.get(`${FOLDERS}?parentId=${root}`)).body).map((row) => row['name']);
    expect(children.toSorted((a, b) => String(a).localeCompare(String(b)))).toEqual(['Brand', 'Level 2']);
    expect(listOf((await manager.get(FOLDERS)).body).map((row) => row['name'])).toEqual(['Brand']);

    const renamed = await manager.patch(`${FOLDERS}/${root}`, { name: 'Brand assets' }, 1);
    expect(dataOf(renamed.body)['name']).toBe('Brand assets');
    const leaf = String(dataOf((await manager.post(FOLDERS, { name: 'Leaf' })).body)['id']);
    await uploaded(app, uploader, { filename: 'logo.png', contentType: 'image/png', folderId: leaf }, PNG);
    expect((await manager.delete(`${FOLDERS}/${leaf}`, 1)).body['code']).toBe('MEDIA_FOLDER_NOT_EMPTY');
    expect((await manager.delete(`${FOLDERS}/${root}`, 1)).status).toBe(409);
    const empty = String(dataOf((await manager.post(FOLDERS, { name: 'Empty' })).body)['id']);
    expect((await manager.delete(`${FOLDERS}/${empty}`, 1)).status).toBe(204);
    expect((await manager.delete(`${FOLDERS}/${empty}`, 1)).body['code']).toBe('MEDIA_FOLDER_NOT_FOUND');
    expect((await uploader.post(FOLDERS, { name: 'Mine' })).status).toBe(403);
    await app.close();
  });

  it('MED-05 UI-31 a folder is moved with what it holds, and never into itself, too deep or onto a name', async () => {
    const { app, manager, uploader } = await world();
    const make = async (name: string, parentId?: string): Promise<string> => {
      const reply = await manager.post(FOLDERS, { name, ...(parentId === undefined ? {} : { parentId }) });
      expect(reply.status).toBe(201);
      return String(dataOf(reply.body)['id']);
    };
    const move = async (id: string, change: object): Promise<[number, unknown]> => {
      const reply = await manager.patch(`${FOLDERS}/${id}`, change, 1);
      return [reply.status, reply.status === 200 ? dataOf(reply.body) : reply.body['code']];
    };
    const at = async (parentId?: string): Promise<[string, number][]> =>
      listOf((await manager.get(`${FOLDERS}${parentId === undefined ? '' : `?parentId=${parentId}`}`)).body)
        .map((row): [string, number] => [String(row['name']), Number(row['depth'])])
        .toSorted(([a], [b]) => a.localeCompare(b));
    const photos = await make('photos');
    const trips = await make('trips', photos);
    const rome = await make('rome', trips);
    const archive = await make('archive');
    const old = await make('old', archive);

    expect(await move(trips, { parentId: old })).toMatchObject([200, { parentId: old, depth: 3 }]);
    expect(await at(photos)).toEqual([]);
    expect(await at(old)).toEqual([['trips', 3]]);
    // What it holds goes with it, as deep as it now is.
    expect(await at(trips)).toEqual([['rome', 4]]);
    expect(await move(trips, { parentId: null })).toMatchObject([200, { parentId: null, depth: 1 }]);
    expect(await at(trips)).toEqual([['rome', 2]]);

    for (const target of [archive, old]) {
      expect(await move(archive, { parentId: target }), 'into itself').toEqual([422, 'MEDIA_FOLDER_CYCLE']);
    }
    await make('photos', trips);
    expect(await move(photos, { parentId: trips })).toEqual([409, 'MEDIA_FOLDER_NAME_TAKEN']);
    // A move and a new name at once: the name is checked where the folder goes.
    expect(await move(photos, { parentId: trips, name: 'photos two' })).toMatchObject([
      200,
      { name: 'photos two', parentId: trips },
    ]);
    expect(await move(trips, { parentId: '0190a0a0-0000-7000-8000-00000000dead' })).toEqual([
      404,
      'MEDIA_FOLDER_NOT_FOUND',
    ]);

    // Eight deep is the most, for the deepest folder that goes along too.
    let chain = await make('d1');
    for (let depth = 2; depth <= 7; depth += 1) chain = await make(`d${String(depth)}`, chain);
    expect(await move(trips, { parentId: chain })).toEqual([422, 'MEDIA_FOLDER_TOO_DEEP']);
    expect(await at(trips)).toEqual([
      ['photos', 2],
      ['photos two', 2],
      ['rome', 2],
    ]);
    expect(await move(rome, { parentId: chain })).toMatchObject([200, { depth: 8 }]);

    expect((await uploader.patch(`${FOLDERS}/${photos}`, { parentId: null }, 1)).status).toBe(403);
    expect((await manager.patch(`${FOLDERS}/${trips}`, {}, 1)).status).toBe(400);
    expect(await audits(app)).toContain('media.folder.moved');
    await app.close();
  });

  it('MED-05 two moves at once never make a ring of folders', async () => {
    const { app, manager } = await world();
    const make = async (name: string): Promise<string> =>
      String(dataOf((await manager.post(FOLDERS, { name })).body)['id']);
    const [a, b] = [await make('a'), await make('b')];
    const replies = await Promise.all([
      manager.patch(`${FOLDERS}/${a}`, { parentId: b }, 1),
      manager.patch(`${FOLDERS}/${b}`, { parentId: a }, 1),
    ]);
    const roots = listOf((await manager.get(FOLDERS)).body);
    // One of the two stays at the top, whatever the order and whatever the second was told.
    expect(roots).toHaveLength(1);
    expect(replies.filter((reply) => reply.status === 200)).toHaveLength(1);
    await app.close();
  });

  it('MED-06 UI-31 sorts by age, name and size, pages through all of it, and gives the files that are in no folder', async () => {
    const { app, manager, uploader } = await world();
    const folder = String(dataOf((await manager.post(FOLDERS, { name: 'kept' })).body)['id']);
    // Two names and two sizes are the same, so that a page ends between equals.
    const files: readonly [string, number, string?][] = [
      ['b.txt', 30],
      ['a.txt', 10],
      ['C.txt', 20, folder],
      ['a.txt', 20],
      ['d.txt', 40],
    ];
    const ids: string[] = [];
    for (const [filename, size, folderId] of files) {
      const reply = await uploader.post(MEDIA, {
        filename,
        contentType: 'text/plain',
        size,
        ...(folderId === undefined ? {} : { folderId }),
      });
      expect(reply.status).toBe(201);
      ids.push(String(dataOf(reply.body)['id']));
    }
    /** Every row of the list, two at a time. */
    const all = async (query: string): Promise<string[]> => {
      const found: string[] = [];
      let cursor: unknown;
      for (let turn = 0; turn < 10; turn += 1) {
        const reply = await uploader.get(
          `${MEDIA}?pageSize=2&${query}${typeof cursor === 'string' ? `&cursor=${cursor}` : ''}`,
        );
        expect(reply.status, `it answered ${JSON.stringify(reply.body)}`).toBe(200);
        found.push(...listOf(reply.body).map((row) => `${String(row['filename'])}:${String(row['size'])}`));
        cursor = Reflect.get(Object(reply.body['meta']), 'nextCursor');
        if (cursor === null) break;
      }
      return found;
    };
    const added = files.map(([name, size]) => `${name}:${String(size)}`);
    expect(await all('')).toEqual(added.toReversed());
    expect(await all('sort=newest')).toEqual(added.toReversed());
    expect(await all('sort=oldest')).toEqual(added);
    // A name is compared without case, and equals keep the order in which they were added.
    expect(await all('sort=name')).toEqual(['a.txt:10', 'a.txt:20', 'b.txt:30', 'C.txt:20', 'd.txt:40']);
    expect(await all('sort=largest')).toEqual(['d.txt:40', 'b.txt:30', 'a.txt:20', 'C.txt:20', 'a.txt:10']);
    expect(await all('sort=name&unfiled=true')).toEqual(['a.txt:10', 'a.txt:20', 'b.txt:30', 'd.txt:40']);
    expect(await all(`folderId=${folder}`)).toEqual(['C.txt:20']);
    // The cursor of one order is not taken by another, which would skip rows with no word.
    const first = await uploader.get(`${MEDIA}?pageSize=2&sort=name`);
    const cursor = String(Reflect.get(Object(first.body['meta']), 'nextCursor'));
    expect((await uploader.get(`${MEDIA}?sort=largest&cursor=${cursor}`)).body['code']).toBe('DATA_CURSOR_INVALID');
    expect((await uploader.get(`${MEDIA}?cursor=${cursor}`)).body['code']).toBe('DATA_CURSOR_INVALID');
    expect((await uploader.get(`${MEDIA}?sort=colour`)).status).toBe(400);
    expect((await uploader.get(`${MEDIA}?unfiled=true&folderId=${folder}`)).status).toBe(400);
    await app.close();
  });

  it('MED-05 tags use the tags feature of the entity', async () => {
    const { app, uploader } = await world();
    const id = await uploaded(app, uploader, { filename: 'logo.png', contentType: 'image/png' }, PNG);
    expect(Media.features).toEqual(['tags']);
    const schema = app.schemas.find((each) => entityOfSchema(each).name === Media.name);
    if (schema === undefined) throw new Error('The media entity did not compile.');
    const tags = await runAsTenant(app.tenant, () =>
      runInUnitOfWork(app.db, async (em) => {
        await addTag(em, schema, id, 'brand');
        await em.flush();
        return (await listTags(em, schema, id)).rows.map((row) => row.tag);
      }),
    );
    expect(tags).toEqual(['brand']);
    await app.close();
  });

  it('MED-06 the list filters by name prefix, kind, folder, status, visibility, size and creation', async () => {
    const { app, uploader, manager } = await world();
    const folder = String(dataOf((await manager.post(FOLDERS, { name: 'Docs' })).body)['id']);
    const logo = await uploaded(app, uploader, { filename: 'Logo.png', contentType: 'image/png' }, PNG);
    const notes = await uploaded(
      app,
      uploader,
      { filename: 'notes.txt', contentType: 'text/plain', folderId: folder, visibility: 'public' },
      TEXT,
    );
    const pending = String(
      dataOf((await uploader.post(MEDIA, { filename: 'logo-2.png', contentType: 'image/png', size: 500 })).body)['id'],
    );
    const ids = async (query: string): Promise<unknown[]> =>
      listOf((await uploader.get(`${MEDIA}?${query}`)).body).map((row) => row['id']);
    expect(await ids('')).toEqual([pending, notes, logo]);
    expect(await ids('q=logo')).toEqual([pending, logo]);
    expect(await ids('q=LOGO-')).toEqual([pending]);
    expect(await ids('q=%25')).toEqual([]);
    expect(await ids('kind=image')).toEqual([pending, logo]);
    expect(await ids('kind=document')).toEqual([notes]);
    expect(await ids(`folderId=${folder}`)).toEqual([notes]);
    expect(await ids('status=pending')).toEqual([pending]);
    expect(await ids('visibility=public')).toEqual([notes]);
    expect(await ids(`sizeMin=${String(TEXT.length + 1)}&sizeMax=${String(PNG.length)}`)).toEqual([logo]);
    const now = Date.now();
    expect(await ids(`createdFrom=${new Date(now - HOUR).toISOString()}`)).toHaveLength(3);
    expect(await ids(`createdTo=${new Date(now - HOUR).toISOString()}`)).toEqual([]);
    expect((await uploader.get(`${MEDIA}?kind=spreadsheet`)).status).toBe(400);
    await app.close();
  });

  it('BPL-06 the list pages with a keyset cursor of at most 100 rows and counts with withTotal', async () => {
    const { app, uploader } = await world();
    for (let index = 0; index < 3; index += 1)
      await uploader.post(MEDIA, { filename: `f${String(index)}.png`, contentType: 'image/png', size: 9 });
    const first = await uploader.get(`${MEDIA}?pageSize=2&withTotal=true`);
    expect(listOf(first.body)).toHaveLength(2);
    expect(first.body['meta']).toMatchObject({ pageSize: 2, total: 3, nextCursor: expect.any(String) });
    const meta: Record<string, unknown> = Object(first.body['meta']);
    const second = await uploader.get(`${MEDIA}?pageSize=2&cursor=${encodeURIComponent(String(meta['nextCursor']))}`);
    expect(listOf(second.body)).toHaveLength(1);
    expect(second.body['meta']).toMatchObject({ nextCursor: null });
    // A larger page is clamped to 100 (DATA-06).
    expect((await uploader.get(`${MEDIA}?pageSize=101`)).body['meta']).toMatchObject({ pageSize: 100 });
    await app.close();
  });

  it('MED-07 size, type and the quota of the tenant are checked before a signed URL is given', async () => {
    const { app, uploader } = await world({
      pluginEnv: { MEDIA_MAX_SIZE_MB: 1, MEDIA_ALLOWED_TYPES: ['image/png', 'text/plain'], MEDIA_TENANT_QUOTA_MB: 2 },
    });
    const MB = 1024 * 1024;
    const big = await uploader.post(MEDIA, { filename: 'big.png', contentType: 'image/png', size: MB + 1 });
    expect(big.status).toBe(413);
    expect(big.body['code']).toBe('MEDIA_TOO_LARGE');
    const pdf = await uploader.post(MEDIA, { filename: 'doc.pdf', contentType: 'application/pdf', size: 10 });
    expect(pdf.status).toBe(422);
    expect(pdf.body['code']).toBe('MEDIA_TYPE_REFUSED');
    expect((await uploader.post(MEDIA, { filename: 'a.png', contentType: 'image/png', size: MB })).status).toBe(201);
    const second = String(
      dataOf((await uploader.post(MEDIA, { filename: 'b.png', contentType: 'image/png', size: MB })).body)['id'],
    );
    const over = await uploader.post(MEDIA, { filename: 'c.png', contentType: 'image/png', size: 1 });
    expect(over.status).toBe(422);
    expect(over.body['code']).toBe('MEDIA_QUOTA_EXCEEDED');
    // Another tenant has its own quota.
    const other = app.withTenant('0190a0a0-0000-7000-8000-000000000001');
    const elsewhere = await other.actingAs(other.newUser(), ['uploader']);
    expect((await elsewhere.post(MEDIA, { filename: 'c.png', contentType: 'image/png', size: 1 })).status).toBe(201);
    // Before the URL the quota counts the other files only, so a file inside the quota is signed.
    expect((await uploader.post(`${MEDIA}/${second}/upload-url`, {})).status).toBe(200);
    await app.close();
  });

  it('MED-07 two records that were made at the same moment and pass the quota together get no upload URL', async () => {
    const queries: string[] = [];
    const { app, uploader, manager } = await world({
      pluginEnv: { MEDIA_MAX_SIZE_MB: 2, MEDIA_TENANT_QUOTA_MB: 2 },
      open: (schemas) => open(schemas, { queryLog: (text) => void queries.push(text) }),
    });
    const made: string[] = [];
    for (const filename of ['a.png', 'b.png'])
      made.push(
        String(dataOf((await uploader.post(MEDIA, { filename, contentType: 'image/png', size: 1 })).body)['id']),
      );
    // What two requests leave that each counted before the other was committed: 3 MB of a quota of 2.
    await app.db.orm.em.getConnection().execute(`update bk_media set size = ${String(1.5 * 1024 * 1024)}`);
    for (const id of made) {
      const refused = await uploader.post(`${MEDIA}/${id}/upload-url`, {});
      expect([refused.status, refused.body['code']]).toEqual([422, 'MEDIA_QUOTA_EXCEEDED']);
    }
    // Once one of them is gone, the other fits.
    expect((await manager.delete(`${MEDIA}/${String(made[0])}`, 1)).status).toBe(204);
    queries.length = 0;
    expect((await uploader.post(`${MEDIA}/${String(made[1])}/upload-url`, {})).status).toBe(200);
    // The count is made in a transaction, so on the primary database: a replica that is behind may not have the other record.
    const begin = queries.findIndex((text) => /^(begin|start transaction)/i.test(text));
    const sum = queries.findIndex((text) => /\bsum\s*\(/i.test(text));
    const end = queries.findIndex((text, index) => index > begin && /^commit/i.test(text));
    expect(begin).toBeGreaterThanOrEqual(0);
    expect(sum).toBeGreaterThan(begin);
    expect(end).toBeGreaterThan(sum);
    await app.close();
  });

  it('MED-07 UI-31 the limits say the largest file, the types, the quota of the tenant and what it holds', async () => {
    const { app, uploader } = await world({
      pluginEnv: { MEDIA_MAX_SIZE_MB: 1, MEDIA_ALLOWED_TYPES: ['image/png', 'text/plain'], MEDIA_TENANT_QUOTA_MB: 2 },
    });
    const LIMITS = '/api/v1/media/limits';
    const MB = 1024 * 1024;
    const limits = {
      maxBytes: MB,
      allowedTypes: ['image/png', 'text/plain'],
      quotaBytes: 2 * MB,
      usedBytes: 0,
    };
    expect(dataOf((await uploader.get(LIMITS)).body)).toEqual(limits);
    // A file that waits for its upload holds its place in the quota, as the check of a new file counts it.
    await uploader.post(MEDIA, { filename: 'later.png', contentType: 'image/png', size: 900 });
    await uploaded(app, uploader, { filename: 'logo.png', contentType: 'image/png' }, PNG);
    expect(dataOf((await uploader.get(LIMITS)).body)).toEqual({ ...limits, usedBytes: 900 + PNG.length });
    const other = app.withTenant('0190a0a0-0000-7000-8000-000000000003');
    const elsewhere = await other.actingAs(other.newUser(), ['uploader']);
    expect(dataOf((await elsewhere.get(LIMITS)).body)['usedBytes']).toBe(0);
    const reader = await app.actingAs(app.newUser(), ['reader']);
    expect((await reader.get(LIMITS)).status).toBe(403);
    await app.close();
  });

  it('SET-05 MED-07 what an administrator stored holds from the next request, over the variables of the server', async () => {
    const stored: Record<string, unknown> = {};
    const { app, uploader } = await world({
      pluginEnv: { MEDIA_MAX_SIZE_MB: 1, MEDIA_TENANT_QUOTA_MB: 2 },
      settingValues: stored,
    });
    const limits = async (): Promise<unknown> => dataOf((await uploader.get('/api/v1/media/limits')).body);
    const MB = 1024 * 1024;
    const large = { filename: 'large.png', contentType: 'image/png', size: MB + 1 };
    expect(await limits()).toMatchObject({ maxBytes: MB, quotaBytes: 2 * MB });
    expect((await uploader.post(MEDIA, large)).body['code']).toBe('MEDIA_TOO_LARGE');
    stored['media.upload.max-size-mb'] = 3;
    // A quota of 0 is none, whatever the server was started with.
    stored['media.quota.tenant-mb'] = 0;
    stored['media.upload.allowed-types'] = ['image/png'];
    expect(await limits()).toMatchObject({ maxBytes: 3 * MB, quotaBytes: null, allowedTypes: ['image/png'] });
    expect((await uploader.post(MEDIA, large)).status).toBe(201);
    const text = await uploader.post(MEDIA, { filename: 'a.txt', contentType: 'text/plain', size: 5 });
    expect(text.body['code']).toBe('MEDIA_TYPE_REFUSED');
    await app.close();
  });

  it('SET-01 the options of the library are settings that start from the variables of the server', () => {
    const contributions: unknown = plugin.module.contributions['settings'];
    const declared = new Map(
      mediaSettings
        .filter((setting) => Array.isArray(contributions) && contributions.includes(setting))
        .map((setting) => [setting.key, setting]),
    );
    expect(Object.fromEntries([...declared].map(([key, setting]) => [key, setting.env]))).toEqual({
      'media.upload.max-size-mb': 'MEDIA_MAX_SIZE_MB',
      'media.upload.allowed-types': 'MEDIA_ALLOWED_TYPES',
      'media.quota.tenant-mb': 'MEDIA_TENANT_QUOTA_MB',
      'media.upload.pending-hours': 'MEDIA_PENDING_TTL_HOURS',
      'media.images.widths': 'MEDIA_IMAGE_WIDTHS',
      'media.images.format': 'MEDIA_IMAGE_FORMAT',
      'media.audit.downloads': 'MEDIA_AUDIT_DOWNLOADS',
    });
    // A tenant never raises what the whole server takes.
    expect([...declared.values()].map((setting) => setting.scope)).toEqual(Array.from({ length: 7 }, () => 'global'));
    // Each type that may be chosen has a name in each language, so no screen shows the code of a type (UI-39).
    for (const texts of [en, vi_, zh])
      for (const type of declared.get('media.upload.allowed-types')?.values ?? [])
        expect(texts, `the name of ${type}`).toHaveProperty([`media.codes.value.${type}`]);
    const check = (key: string, value: unknown) => () => declared.get(key)?.check(value);
    for (const types of [[], ['text/html'], ['image/png', 'image/svg+xml'], 'image/png']) {
      expect(check('media.upload.allowed-types', types)).toThrow(/media.upload.allowed-types/);
    }
    for (const widths of [[15], [8193], [320.5], [16, 17, 18, 19, 20, 21, 22, 23, 24]]) {
      expect(check('media.images.widths', widths)).toThrow(/media.images.widths/);
    }
    expect(check('media.upload.max-size-mb', 5121)).toThrow(/at most 5120/);
    // A screen that takes one width to a line sends texts: they are kept as numbers.
    expect(check('media.images.widths', ['320', '640'])()).toEqual([320, 640]);
    expect(check('media.images.widths', ['wide'])).toThrow(/media.images.widths/);
  });

  it('MED-07 UI-31 without a quota, the limits say that there is none', async () => {
    const { app, uploader } = await world();
    expect(dataOf((await uploader.get('/api/v1/media/limits')).body)).toMatchObject({ quotaBytes: null });
    await app.close();
  });

  it('SEO-08 the declared variants of a picture are made after the upload, and only those are served', async () => {
    const { app, uploader, manager } = await world({
      pluginEnv: { MEDIA_IMAGE_WIDTHS: [16, 32, 4000] },
      disk: { signing: true, publicBaseUrl: 'https://cdn.example.test' },
    });
    const bytes = await picture(64, 32);
    const id = await uploaded(
      app,
      uploader,
      { filename: 'hero.png', contentType: 'image/png', visibility: 'public' },
      bytes,
    );
    // 4000 is wider than the picture, so no copy of that width is made.
    expect(await variantsOf(app, uploader, id)).toMatchObject({
      width: 64,
      height: 32,
      variants: [
        { width: 16, height: 8 },
        { width: 32, height: 16 },
      ],
    });
    const base = `public/${app.tenant}/media/${id}`;
    expect(keys(app)).toEqual([`${base}/hero.png`, `${base}/variants/16.webp`, `${base}/variants/32.webp`]);
    expect((await uploader.get(`${MEDIA}/${id}/url?width=16`)).body['url']).toBe(
      `https://cdn.example.test/${base}/variants/16.webp`,
    );
    for (const width of [20, 64, 4000]) {
      const answer = await uploader.get(`${MEDIA}/${id}/url?width=${String(width)}`);
      expect([width, answer.status, answer.body['code']]).toEqual([width, 404, 'MEDIA_VARIANT_NOT_FOUND']);
    }
    expect(await audits(app)).toContain('media.file.resized');

    // The variants go with the file.
    expect((await manager.delete(`${MEDIA}/${id}`, 1)).status).toBe(204);
    while ((await app.runOutbox()) > 0);
    expect(keys(app)).toEqual([]);
    await app.close();
  });

  it('SEO-08 without declared widths, or for a file that is no picture, nothing is made', async () => {
    const off = await world();
    const plain = await uploaded(
      off.app,
      off.uploader,
      { filename: 'a.png', contentType: 'image/png' },
      await picture(64, 32),
    );
    expect(await variantsOf(off.app, off.uploader, plain)).toMatchObject({ width: null, variants: [] });
    expect(keys(off.app)).toHaveLength(1);
    await off.app.close();
    const on = await world({ pluginEnv: { MEDIA_IMAGE_WIDTHS: [16] } });
    const notes = await uploaded(on.app, on.uploader, { filename: 'n.txt', contentType: 'text/plain' }, TEXT);
    expect(await variantsOf(on.app, on.uploader, notes)).toMatchObject({ width: null, variants: [] });
    expect(keys(on.app)).toHaveLength(1);
    await on.app.close();
  });

  it('SEO-08 a private file on a disk that cannot sign serves its variant by the content route', async () => {
    const { app, uploader } = await world({ pluginEnv: { MEDIA_IMAGE_WIDTHS: [16] }, disk: { signing: false } });
    const bytes = await picture(64, 32);
    const made = await uploader.post(MEDIA, { filename: 'p.png', contentType: 'image/png', size: bytes.length });
    const id = String(dataOf(made.body)['id']);
    await app.services.storage.put(pathOf({ id, filename: 'p.png', tenantId: app.tenant }), bytes);
    expect((await uploader.post(`${MEDIA}/${id}/confirm`, {})).status).toBe(200);
    while ((await app.runOutbox()) > 0);
    expect((await uploader.get(`${MEDIA}/${id}/url?width=16`)).body).toEqual({
      url: `${MEDIA}/${id}/content?width=16`,
      expiresAt: null,
    });
    await app.close();
  });

  it('SEO-08 makes AVIF copies when the project asks for them', async () => {
    const { app, uploader } = await world({ pluginEnv: { MEDIA_IMAGE_WIDTHS: [16], MEDIA_IMAGE_FORMAT: 'avif' } });
    const id = await uploaded(app, uploader, { filename: 'a.png', contentType: 'image/png' }, await picture(64, 32));
    expect(await variantsOf(app, uploader, id)).toMatchObject({ variants: [{ width: 16, height: 8 }] });
    expect(keys(app)).toContain(`private/${app.tenant}/media/${id}/variants/16.avif`);
    await app.close();
  });

  it('SEO-08 reads the declared widths from the env, and refuses what could not be widths', () => {
    expect(declaredWidths('320, 640')).toEqual([320, 640]);
    for (const bad of ['8', '640,huge', '16,17,18,19,20,21,22,23,24', '9000'])
      expect(() => declaredWidths(bad)).toThrow(/MEDIA_IMAGE_WIDTHS/);
  });

  it('MED-07 MEDIA_MAX_SIZE_MB above the 25 MB of the storage is the limit of an upload, from the record to the confirm', async () => {
    const { app, uploader } = await world({ pluginEnv: { MEDIA_MAX_SIZE_MB: 27 } });
    const bytes = new Uint8Array(26 * 1024 * 1024).fill(97);
    const id = await uploaded(app, uploader, { filename: 'large.txt', contentType: 'text/plain' }, bytes);
    expect(dataOf((await uploader.get(`${MEDIA}/${id}`)).body)).toMatchObject({ status: 'ready', size: bytes.length });
    const over = await uploader.post(MEDIA, {
      filename: 'over.txt',
      contentType: 'text/plain',
      size: 28 * 1024 * 1024,
    });
    expect(over.body['code']).toBe('MEDIA_TOO_LARGE');
    await app.close();
  }, 30_000);

  it('MED-07 S-02 refuses at start a type that the storage has no way to check, such as SVG, which can run script', () => {
    expect(() => declaredTypes('image/png,video/mp4,application/zip')).not.toThrow();
    for (const unchecked of ['image/png,image/svg+xml', 'text/html', 'audio/wav'])
      expect(() => declaredTypes(unchecked)).toThrow(/MEDIA_ALLOWED_TYPES/);
  });

  it('BPL-05 each change writes its audit entry in its transaction', async () => {
    const { app, uploader, manager } = await world();
    const folder = String(dataOf((await manager.post(FOLDERS, { name: 'One' })).body)['id']);
    await manager.patch(`${FOLDERS}/${folder}`, { name: 'Two' }, 1);
    const id = await uploaded(app, uploader, { filename: 'logo.png', contentType: 'image/png' }, PNG);
    await manager.patch(`${MEDIA}/${id}`, { alt: 'x' }, 1);
    await manager.delete(`${MEDIA}/${id}`, 1);
    await manager.delete(`${FOLDERS}/${folder}`, 1);
    expect(await audits(app)).toEqual([
      'media.folder.created',
      'media.folder.renamed',
      'media.file.created',
      'media.file.confirmed',
      'media.file.updated',
      'media.file.deleted',
      'media.folder.deleted',
    ]);
    await app.close();
  });

  it('UI-31 gives the thumbnails of many pictures in one call: the smallest copy, and nothing for what is not a ready picture', async () => {
    const { app, uploader } = await world({
      pluginEnv: { MEDIA_IMAGE_WIDTHS: [16, 32] },
      disk: { signing: true, publicBaseUrl: 'https://cdn.example.test' },
    });
    const wide = await uploaded(
      app,
      uploader,
      { filename: 'wide.png', contentType: 'image/png', visibility: 'public' },
      await picture(64, 32),
    );
    await variantsOf(app, uploader, wide);
    const small = await uploaded(app, uploader, { filename: 'small.png', contentType: 'image/png' }, PNG);
    const text = await uploaded(app, uploader, { filename: 'notes.txt', contentType: 'text/plain' }, TEXT);
    const pending = String(
      dataOf((await uploader.post(MEDIA, { filename: 'later.png', contentType: 'image/png', size: 9 })).body)['id'],
    );
    const other = app.withTenant('0190a0a0-0000-7000-8000-000000000002');
    const stranger = await other.actingAs(other.newUser(), ['uploader']);
    const theirs = await uploaded(other, stranger, { filename: 'theirs.png', contentType: 'image/png' }, PNG);
    const ids = [wide, small, text, pending, theirs, '0190a0a0-0000-7000-8000-00000000dead'];
    const answer = await uploader.get(`${MEDIA}/thumbnails?ids=${ids.join(',')}`);
    expect(answer.status, `it said ${JSON.stringify(answer.body)}`).toBe(200);
    const found = new Map(listOf(answer.body).map((row) => [String(row['id']), row]));
    expect(byName([...found.keys()])).toEqual(byName([wide, small]));
    expect(found.get(wide)).toEqual({
      id: wide,
      url: `https://cdn.example.test/public/${app.tenant}/media/${wide}/variants/16.webp`,
      expiresAt: null,
    });
    // A picture with no copy is itself, by a signed address as it is private.
    expect(String(found.get(small)?.['url'])).toMatch(/^memory:\/\/.*small\.png/);
    expect(found.get(small)?.['expiresAt']).toEqual(expect.any(Number));
    await app.close();
  });

  it('UI-31 asks for the right to read, and takes at most 100 ids', async () => {
    const { app, uploader } = await world();
    const id = await uploaded(app, uploader, { filename: 'logo.png', contentType: 'image/png' }, PNG);
    const stranger = await app.actingAs(app.newUser());
    expect((await stranger.get(`${MEDIA}/thumbnails?ids=${id}`)).status).toBe(403);
    const many = Array.from({ length: 101 }, () => '0190a0a0-0000-7000-8000-00000000dead').join(',');
    expect((await uploader.get(`${MEDIA}/thumbnails?ids=${many}`)).status).toBe(400);
    expect((await uploader.get(`${MEDIA}/thumbnails?ids=not-an-id`)).status).toBe(400);
    expect((await uploader.get(`${MEDIA}/thumbnails`)).status).toBe(400);
    await app.close();
  });

  it('OPS-04 a private thumbnail is audited as a download when downloads are, and a public one never', async () => {
    const { app, uploader } = await world({
      pluginEnv: { MEDIA_AUDIT_DOWNLOADS: true },
      disk: { signing: true, publicBaseUrl: 'https://cdn.example.test' },
    });
    const secret = await uploaded(app, uploader, { filename: 'secret.png', contentType: 'image/png' }, PNG);
    const shown = await uploaded(
      app,
      uploader,
      { filename: 'open.png', contentType: 'image/png', visibility: 'public' },
      PNG,
    );
    await uploader.get(`${MEDIA}/thumbnails?ids=${secret},${shown}`);
    const entries = await runInUnitOfWork(app.db, (em) => em.find(AuditLog, { action: 'media.file.downloaded' }));
    expect(entries.map((entry) => [entry.recordId, JSON.parse(String(entry.data))])).toEqual([
      [secret, { filename: 'secret.png', via: 'thumbnail' }],
    ]);
    await app.close();
  });

  it('DATA-09 a file or folder of another tenant is not found', async () => {
    const { app, uploader, manager } = await world();
    const id = await uploaded(app, uploader, { filename: 'logo.png', contentType: 'image/png' }, PNG);
    const folder = String(dataOf((await manager.post(FOLDERS, { name: 'Mine' })).body)['id']);
    const other = app.withTenant('0190a0a0-0000-7000-8000-000000000002');
    const stranger = await other.actingAs(other.newUser(), ['manager']);
    expect((await stranger.get(`${MEDIA}/${id}`)).status).toBe(404);
    expect((await stranger.get(`${MEDIA}/${id}/url`)).status).toBe(404);
    expect((await stranger.delete(`${MEDIA}/${id}`, 1)).status).toBe(404);
    expect((await stranger.delete(`${FOLDERS}/${folder}`, 1)).status).toBe(404);
    // Neither is moved from another tenant, nor taken into one of its folders.
    const theirs = String(dataOf((await stranger.post(FOLDERS, { name: 'Theirs' })).body)['id']);
    expect((await stranger.patch(`${FOLDERS}/${folder}`, { parentId: theirs }, 1)).status).toBe(404);
    expect((await stranger.patch(`${FOLDERS}/${theirs}`, { parentId: folder }, 1)).body['code']).toBe(
      'MEDIA_FOLDER_NOT_FOUND',
    );
    expect(listOf((await stranger.get(MEDIA)).body)).toEqual([]);
    expect(keys(app)).toHaveLength(1);
    await app.close();
  });
});
