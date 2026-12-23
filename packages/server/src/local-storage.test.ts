/**
 * BieberKit
 *
 * @file        packages/server/src/local-storage.test.ts
 * @description Tests of an upload to the local disk of a booted process, over HTTP: signed, sent, confirmed and read back (S-01, S-04, ADR 0044).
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

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { boot } from './boot.ts';
import type { Running } from './boot.ts';
import { makeProject, testEnv } from './testing/project.ts';
import type { Fixture } from './testing/project.ts';

const fixtures: Fixture[] = [];
const running: Running[] = [];
afterEach(async () => {
  for (const one of running.splice(0)) await one.stop();
  for (const fixture of fixtures.splice(0)) fixture.cleanup();
});

const SIZE = 2 * 1024 * 1024;

/** A module as a plugin of files would be: it gives the URL of an upload, and confirms it. */
const FILES = `import { defineModule } from '@bieberkit/core';

const answer = { type: 'object', additionalProperties: true };
const sign = {
  method: 'GET',
  url: '/api/v1/files/sign',
  public: true,
  schema: { response: { 200: answer } },
  handler: async ({ services }) =>
    services.storage.signedUploadUrl('in/big.txt', { contentType: 'text/plain', size: ${SIZE} }),
};
const confirm = {
  method: 'GET',
  url: '/api/v1/files/confirm',
  public: true,
  schema: { response: { 200: answer } },
  handler: async ({ services }) => {
    const stored = await services.storage.confirmUpload('in/big.txt');
    return { size: stored.size, read: await services.storage.signedUrl('in/big.txt') };
  },
};

export default defineModule({ name: 'files', routes: [sign, confirm] });
`;

describe('S-01 an upload to the local disk', () => {
  it('S-01 S-04 a browser sends a file to the signed path of the API, larger than a JSON body may be, and reads it back', async () => {
    const fixture = makeProject({ 'apps/server/src/modules/files/module.ts': FILES });
    fixtures.push(fixture);
    const root = join(fixture.root, 'storage');
    const env = await testEnv(fixture.root, { STORAGE_DISK: 'local', STORAGE_LOCAL_ROOT: root });
    const one = await boot({ role: 'dev', cwd: fixture.root, env });
    running.push(one);
    const base = `http://127.0.0.1:${String(one.port)}`;
    const json = async (path: string): Promise<Record<string, unknown>> =>
      Object(await (await fetch(`${base}${path}`)).json());
    const signed = await json('/api/v1/files/sign');
    expect(String(signed['url'])).toMatch(/^\/api\/v1\/_storage\/private\/in\/big\.txt\?/);
    const bytes = new Uint8Array(SIZE).fill(97);
    const sent = await fetch(`${base}${String(signed['url'])}`, {
      method: 'PUT',
      headers: Object(signed['headers']),
      body: bytes,
    });
    expect([sent.status, await sent.text()]).toEqual([200, '']);
    const confirmed = await json('/api/v1/files/confirm');
    expect(confirmed['size']).toBe(SIZE);
    const read = await fetch(`${base}${String(confirmed['read'])}`);
    expect(read.status).toBe(200);
    expect((await read.arrayBuffer()).byteLength).toBe(SIZE);
    expect(read.headers.get('accept-ranges')).toBe('bytes');
    // S-07: a browser seeks a video with a Range, and gets those bytes with 206 and no more.
    const url = `${base}${String(confirmed['read'])}`;
    const part = await fetch(url, { headers: { range: 'bytes=1000-1999' } });
    expect([part.status, part.headers.get('content-range'), part.headers.get('content-length')]).toEqual([
      206,
      `bytes 1000-1999/${String(SIZE)}`,
      '1000',
    ]);
    expect((await part.arrayBuffer()).byteLength).toBe(1000);
    const tail = await fetch(url, { headers: { range: 'bytes=-10' } });
    expect([tail.status, (await tail.arrayBuffer()).byteLength]).toEqual([206, 10]);
    const past = await fetch(url, { headers: { range: `bytes=${String(SIZE)}-` } });
    expect([past.status, past.headers.get('content-range')]).toEqual([416, `bytes */${String(SIZE)}`]);
    // Without the signature there is nothing, and a refused upload leaves nothing.
    expect((await fetch(`${base}/api/v1/_storage/private/in/big.txt`)).status).toBe(403);
    const forged = await fetch(`${base}/api/v1/_storage/private/in/other.txt?exp=9999999999999&sig=x`, {
      method: 'PUT',
      headers: { 'content-type': 'text/plain' },
      body: bytes,
    });
    expect(forged.status).toBe(403);
    expect(readdirSync(join(root, 'private', 'in'))).toEqual(['big.txt']);
    expect(existsSync(join(root, '.uploads')) ? readdirSync(join(root, '.uploads')) : []).toEqual([]);
  }, 30_000);
});
