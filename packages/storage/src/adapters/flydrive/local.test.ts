/**
 * BieberKit
 *
 * @file        packages/storage/src/adapters/flydrive/local.test.ts
 * @description Tests of the signed URLs of the local disk and of the handler that takes and gives the bytes: what is signed, what is refused, and what is never written or read (S-01, S-04, S-05, S-06).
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

import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { FILES } from '../../testing/fixtures.ts';
import { createLocalFiles } from './index.ts';
import type { StorageConfig } from './index.ts';

const base = mkdtempSync(join(tmpdir(), 'bk-local-'));
afterAll(() => rmSync(base, { recursive: true, force: true }));

const PREFIX = '/api/v1/_storage';
const SECRET = 'k'.repeat(44);
const PNG: Uint8Array = FILES['png'] ?? new Uint8Array();
let folders = 0;

/** The storage of a local disk that signs, and its handler, as a server holds them. */
function local(options: { readonly secret?: string; readonly root?: string; readonly now?: () => number } = {}) {
  const root = options.root ?? join(base, String((folders += 1)));
  const config: StorageConfig = {
    STORAGE_DISK: 'local',
    STORAGE_LOCAL_ROOT: root,
    S3_BUCKET: undefined,
    S3_REGION: undefined,
    S3_ENDPOINT: undefined,
    S3_ACCESS_KEY_ID: undefined,
    S3_SECRET_ACCESS_KEY: undefined,
    S3_FORCE_PATH_STYLE: false,
  };
  const files = createLocalFiles(config, {
    secret: options.secret ?? SECRET,
    prefix: PREFIX,
    ...(options.now === undefined ? {} : { now: options.now }),
  });
  const send = (
    url: string,
    init: { method?: string; headers?: Record<string, string>; body?: Uint8Array } = {},
  ): Promise<Response> => files.handler(new Request(`http://app.test${url}`, init));
  const put = (url: string, bytes: Uint8Array, type = 'image/png'): Promise<Response> =>
    send(url, { method: 'PUT', headers: { 'content-type': type }, body: bytes });
  const signed = async (path: string, size = PNG.length): Promise<string> =>
    (await files.storage.signedUploadUrl(path, { contentType: 'image/png', size })).url;
  return { root, files, send, put, signed, storage: files.storage };
}

const codeOf = async (response: Response): Promise<[number, unknown]> => [
  response.status,
  Reflect.get(Object(await response.json()), 'code'),
];

/** Every file under a folder, as paths from it. */
const filesUnder = (folder: string): string[] =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1))
        .toSorted()
    : [];

describe('S-01 the upload to the local disk', () => {
  it('S-01 takes the bytes at the signed URL, a path of the same origin, and the storage confirms them', async () => {
    const { put, signed, storage, root } = local();
    const url = await signed('a/dot.png');
    expect(url.startsWith(`${PREFIX}/private/a/dot.png?`)).toBe(true);
    expect((await put(url, PNG)).status).toBe(200);
    expect(await storage.confirmUpload('a/dot.png')).toMatchObject({ size: PNG.length, contentType: 'image/png' });
    expect(filesUnder(root)).toEqual(['private/a/dot.png']);
    expect(readFileSync(join(root, 'private/a/dot.png')).equals(Buffer.from(PNG))).toBe(true);
  });

  it('S-06 refuses anything that was not signed: another path, size, type, time or secret', async () => {
    const one = local();
    const url = await one.signed('a/dot.png');
    const changed = [
      url.replace('dot.png', 'other.png'),
      url.replace(`size=${String(PNG.length)}`, 'size=999999'),
      url.replace('type=image%2Fpng', 'type=text%2Fhtml'),
      url.replace(/exp=\d+/, 'exp=9999999999999'),
      url.replace(/sig=[^&]+/, 'sig=AAAA'),
      url.split('?')[0] ?? '',
    ];
    for (const bad of changed)
      expect([bad, ...(await codeOf(await one.put(bad, PNG)))]).toEqual([bad, 403, 'STORAGE_URL_INVALID']);
    const other = local({ secret: 'x'.repeat(44), root: one.root });
    expect(await codeOf(await other.put(url, PNG))).toEqual([403, 'STORAGE_URL_INVALID']);
    expect(filesUnder(one.root)).toEqual([]);
  });

  it('S-01 takes a text file, whose signed type carries a character set', async () => {
    const { send, storage } = local();
    const bytes = new TextEncoder().encode('hello\n');
    const signed = await storage.signedUploadUrl('a/notes.txt', { contentType: 'text/plain', size: bytes.length });
    const answer = await send(signed.url, { method: 'PUT', headers: { ...signed.headers }, body: bytes });
    expect(answer.status).toBe(200);
    expect(await storage.confirmUpload('a/notes.txt')).toMatchObject({ size: bytes.length });
  });

  it('S-01 a signed URL stops working when it expires', async () => {
    let time = Date.now();
    const { put, signed, root } = local({ now: () => time });
    const url = await signed('a/dot.png');
    time += 6 * 60_000;
    expect(await codeOf(await put(url, PNG))).toEqual([403, 'STORAGE_URL_INVALID']);
    expect(filesUnder(root)).toEqual([]);
  });

  it('S-06 refuses another content type, or more or fewer bytes than were signed, and leaves nothing behind', async () => {
    const { put, signed, root } = local();
    expect(await codeOf(await put(await signed('a/1.png'), PNG, 'text/html'))).toEqual([
      415,
      'STORAGE_TYPE_NOT_ALLOWED',
    ]);
    const more = new Uint8Array([...PNG, 0]);
    expect(await codeOf(await put(await signed('a/2.png'), more))).toEqual([400, 'STORAGE_SIZE_MISMATCH']);
    expect(await codeOf(await put(await signed('a/3.png'), PNG.slice(0, -1)))).toEqual([400, 'STORAGE_SIZE_MISMATCH']);
    expect(filesUnder(root)).toEqual([]);
  });

  it('S-06 a URL writes once: the bytes of a file are not replaced, before or after it is confirmed', async () => {
    const { put, signed, storage, root } = local();
    const url = await signed('a/dot.png');
    const swapped = new Uint8Array(PNG.length).fill(1);
    expect((await put(url, PNG)).status).toBe(200);
    expect(await codeOf(await put(url, swapped))).toEqual([409, 'STORAGE_ALREADY_UPLOADED']);
    await storage.confirmUpload('a/dot.png', { visibility: 'public' });
    // The confirmed file moved to public/: the URL must not make a private one that would be read in its place.
    expect(await codeOf(await put(url, swapped))).toEqual([409, 'STORAGE_ALREADY_UPLOADED']);
    expect(filesUnder(root)).toEqual(['public/a/dot.png']);
  });
});

describe('S-05 reading from the local disk', () => {
  it('S-03 gives a private file only to its signed URL, as it is and never as a page', async () => {
    const { send, storage } = local();
    await storage.put('a/dot.png', PNG);
    const url = await storage.signedUrl('a/dot.png');
    const answer = await send(url);
    expect(answer.status).toBe(200);
    expect(Buffer.from(await answer.arrayBuffer()).equals(Buffer.from(PNG))).toBe(true);
    expect(Object.fromEntries(answer.headers)).toMatchObject({
      'content-type': 'image/png',
      'content-length': String(PNG.length),
      'content-disposition': 'inline',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "sandbox; default-src 'none'",
      'cache-control': 'private, no-store',
    });
    const head = await send(url, { method: 'HEAD' });
    expect([head.status, (await head.arrayBuffer()).byteLength]).toEqual([200, 0]);
    expect(await codeOf(await send(`${PREFIX}/private/a/dot.png`))).toEqual([403, 'STORAGE_URL_INVALID']);
    // A URL that reads does not write.
    expect(await codeOf(await send(url, { method: 'PUT', body: PNG }))).toEqual([403, 'STORAGE_URL_INVALID']);
  });

  it('S-07 answers a Range of a file with 206 and only those bytes, so a video can be sought', async () => {
    const { send, storage } = local();
    await storage.put('a/dot.png', PNG);
    const url = await storage.signedUrl('a/dot.png');
    const size = PNG.length;
    const whole = await send(url);
    expect(whole.headers.get('accept-ranges')).toBe('bytes');
    const part = async (range: string, method = 'GET'): Promise<[number, string | null, string | null, Buffer]> => {
      const answer = await send(url, { method, headers: { range } });
      return [
        answer.status,
        answer.headers.get('content-range'),
        answer.headers.get('content-length'),
        Buffer.from(await answer.arrayBuffer()),
      ];
    };
    const bytes = Buffer.from(PNG);
    expect(await part('bytes=2-9')).toEqual([206, `bytes 2-9/${String(size)}`, '8', bytes.subarray(2, 10)]);
    expect(await part('bytes=5-')).toEqual([
      206,
      `bytes 5-${String(size - 1)}/${String(size)}`,
      String(size - 5),
      bytes.subarray(5),
    ]);
    expect(await part('bytes=-4')).toEqual([
      206,
      `bytes ${String(size - 4)}-${String(size - 1)}/${String(size)}`,
      '4',
      bytes.subarray(size - 4),
    ]);
    // An end past the file is the end of the file, and a suffix longer than the file is the whole file.
    expect((await part(`bytes=3-${String(size + 500)}`))[1]).toBe(`bytes 3-${String(size - 1)}/${String(size)}`);
    expect((await part(`bytes=-${String(size + 500)}`))[1]).toBe(`bytes 0-${String(size - 1)}/${String(size)}`);
    // The headers of a whole answer stay on a part.
    const answer = await send(url, { headers: { range: 'bytes=0-3' } });
    expect(Object.fromEntries(answer.headers)).toMatchObject({
      'content-type': 'image/png',
      'content-disposition': 'inline',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "sandbox; default-src 'none'",
      'cache-control': 'private, no-store',
      'accept-ranges': 'bytes',
    });
    // HEAD says what GET would say, with no body.
    expect(await part('bytes=2-9', 'HEAD')).toEqual([206, `bytes 2-9/${String(size)}`, '8', Buffer.alloc(0)]);
  });

  it('S-07 refuses a Range that starts past the file with 416, and serves the whole file for one it cannot read', async () => {
    const { send, storage } = local();
    await storage.put('a/dot.png', PNG);
    const url = await storage.signedUrl('a/dot.png');
    const size = PNG.length;
    for (const range of [`bytes=${String(size)}-`, `bytes=${String(size + 10)}-${String(size + 20)}`, 'bytes=-0']) {
      const answer = await send(url, { headers: { range } });
      expect([range, answer.status, answer.headers.get('content-range')]).toEqual([
        range,
        416,
        `bytes */${String(size)}`,
      ]);
    }
    // Another unit, a bad number, an end before the start, several ranges and a Range that waits on a validator: no partial answer.
    for (const range of ['items=0-1', 'bytes=a-b', 'bytes=9-2', 'bytes=0-1,4-5', 'bytes=', 'bytes=-', 'bytes=1-2-3']) {
      const answer = await send(url, { headers: { range } });
      expect([range, answer.status, answer.headers.get('content-length')]).toEqual([range, 200, String(size)]);
    }
    const guarded = await send(url, { headers: { range: 'bytes=0-1', 'if-range': '"x"' } });
    expect([guarded.status, guarded.headers.get('content-length')]).toEqual([200, String(size)]);
    // A signature still holds for a Range.
    expect((await send(`${PREFIX}/private/a/dot.png`, { headers: { range: 'bytes=0-1' } })).status).toBe(403);
  });

  it('S-07 serves a Range of a public file too, with the cache time of a public file', async () => {
    const { send, storage } = local();
    await storage.put('a/open.png', PNG, { visibility: 'public' });
    const answer = await send(await storage.url('a/open.png'), { headers: { range: 'bytes=0-7' } });
    expect([answer.status, answer.headers.get('content-range'), answer.headers.get('cache-control')]).toEqual([
      206,
      `bytes 0-7/${String(PNG.length)}`,
      'public, max-age=300',
    ]);
  });

  it('S-05 gives a public file at an address with no signature, and no private file through public/', async () => {
    const { send, storage } = local();
    await storage.put('a/open.png', PNG, { visibility: 'public' });
    await storage.put('a/secret.png', PNG);
    const url = await storage.url('a/open.png');
    expect(url).toBe(`${PREFIX}/public/a/open.png`);
    const answer = await send(url);
    expect([answer.status, answer.headers.get('cache-control')]).toEqual([200, 'public, max-age=300']);
    for (const bad of [
      `${PREFIX}/public/a/secret.png`,
      `${PREFIX}/public/../private/a/secret.png`,
      `${PREFIX}/public/%2e%2e/private/a/secret.png`,
      `${PREFIX}/public/..%2Fprivate%2Fa%2Fsecret.png`,
      `${PREFIX}/.uploads/x`,
      `${PREFIX}/public/`,
    ]) {
      expect([bad, (await send(bad)).status >= 400]).toEqual([bad, true]);
    }
    expect((await send(`${PREFIX}/public/a/none.png`)).status).toBe(404);
  });

  it('SEC-01 a file that a browser could run is a download, under the name that was signed', async () => {
    const { send, storage } = local();
    await storage.put('a/notes.txt', new TextEncoder().encode('hello\n'));
    const answer = await send(await storage.signedUrl('a/notes.txt', { download: 'my notes.txt' }));
    expect(answer.headers.get('content-disposition')).toBe('attachment; filename="my notes.txt"');
  });

  it('SEC-23 a download name with a quote or a line break cannot reach the header around it', async () => {
    const { send, storage } = local();
    await storage.put('a/notes.txt', new TextEncoder().encode('hello\n'));
    const answer = await send(await storage.signedUrl('a/notes.txt', { download: 'x".html\r\nSet-Cookie: a=b' }));
    const header = answer.headers.get('content-disposition') ?? '';
    // The adapter cleans the name that came in the URL, and the header is one value, whatever was left.
    expect(header).toMatch(/^attachment; filename="[^"\\\r\n]*"(; filename\*=UTF-8''[A-Za-z0-9%._~!$&+-]*)?$/);
    expect(answer.headers.get('set-cookie')).toBeNull();
  });
});
