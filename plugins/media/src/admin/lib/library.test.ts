/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/lib/library.test.ts
 * @description Tests of what the media screen decides and calls: a file, the limits before an upload, the folders that are open (UI-31, MED-01 to MED-07).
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

import { createAdminClient } from '@bieberkit/admin-core';
import { describe, expect, it } from 'vitest';
import pkg from '../../../package.json' with { type: 'json' };
import { extensionOf, libraryApi, readItem, readUsage, trailOf, typeNames, uploadProblem } from './library.ts';

interface Call {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

const json = (body: unknown, status = 200): Response =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

const isRoute = (call: Call): boolean =>
  pkg.bieberkit.routes.some((route) => {
    const [method, path] = route.split(' ');
    const pattern = new RegExp(`^${(path ?? '').replaceAll(/:[a-z]+/gi, '[^/?]+')}(\\?.*)?$`);
    return method === call.method && pattern.test(call.path);
  });

function api(answer: (path: string) => Response = () => json({ data: {} })) {
  const calls: Call[] = [];
  const fetcher: typeof fetch = async (input, init) => {
    const path = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    calls.push({
      method: init?.method ?? 'GET',
      path,
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    });
    return answer(path);
  };
  return { library: libraryApi(createAdminClient({ fetch: fetcher })), calls };
}

const MB = 1024 * 1024;
const usage = { maxBytes: MB, allowedTypes: ['image/png', 'text/plain'], quotaBytes: 2 * MB, usedBytes: MB };

const picked = (size: number, type = 'image/png') => ({ size, type });

describe('UI-31 the pictures of the grid', () => {
  const ids = ['01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-000000000002'];

  it('UI-31 asks for the thumbnails of a page in one call, by a route of the plugin', async () => {
    const { library, calls } = api(() => json({ data: [{ id: ids[0], url: 'https://files/a', expiresAt: null }] }));
    expect(await library.thumbnails(ids)).toEqual(new Map([[ids[0], 'https://files/a']]));
    expect(calls.map((call) => [call.method, call.path])).toEqual([
      ['GET', `/api/v1/media/media/thumbnails?ids=${encodeURIComponent(ids.join(','))}`],
    ]);
    for (const call of calls) expect(call).toSatisfy(isRoute);
  });

  it('UI-31 asks for nothing when a page has no picture', async () => {
    const { library, calls } = api();
    expect(await library.thumbnails([])).toEqual(new Map());
    expect(calls).toEqual([]);
  });

  it('UI-31 marks a file that is no picture by the ending of its name', () => {
    expect(extensionOf('report.final.PDF')).toBe('PDF');
    expect(extensionOf('notes.markdown')).toBe('MARK');
    expect(extensionOf('no-ending')).toBe('FILE');
  });
});

describe('UI-31 a file of the library', () => {
  it('MED-04 reads what the screen shows of it', () => {
    expect(
      readItem({ id: 'm1', filename: 'a.png', contentType: 'image/png', kind: 'image', size: 3, status: 'ready' }),
    ).toMatchObject({ id: 'm1', filename: 'a.png', size: 3, alt: '', description: '', checksum: '' });
    expect(readItem({ filename: 'x' })).toBeUndefined();
  });

  it('MED-07 reads the limits, with and without a quota', () => {
    expect(readUsage({ data: usage })).toEqual(usage);
    expect(readUsage({ data: { ...usage, quotaBytes: null } })).toMatchObject({ quotaBytes: null });
  });

  it('MED-07 says why a file would be refused, before it is sent', () => {
    expect(uploadProblem(usage, picked(10))).toBeUndefined();
    expect(uploadProblem(usage, picked(0))).toBe('empty');
    expect(uploadProblem(usage, picked(10, 'application/pdf'))).toBe('type');
    expect(uploadProblem(usage, picked(MB + 1))).toBe('size');
    expect(uploadProblem({ ...usage, usedBytes: 2 * MB - 5 }, picked(10))).toBe('quota');
    expect(uploadProblem({ ...usage, quotaBytes: null }, picked(10))).toBeUndefined();
    // A browser gives no type for a file that it does not know: the server decides from the bytes.
    expect(uploadProblem(usage, picked(10, ''))).toBeUndefined();
  });

  it('UI-31 names the types that may be sent as people name files, each once', () => {
    expect(
      typeNames([
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/pdf',
        'text/plain',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/msword',
      ]),
    ).toBe('JPG, PNG, WebP, PDF, TXT, Word, Excel, PowerPoint');
    // A type that is not known is said as it is, so that nothing is hidden.
    expect(typeNames(['application/x-thing', 'video/mp4'])).toBe('application/x-thing, MP4');
  });

  it('MED-05 keeps the folders that are open in the address', () => {
    expect(trailOf(undefined)).toEqual([]);
    expect(trailOf('')).toEqual([]);
    expect(trailOf('a.b')).toEqual(['a', 'b']);
  });
});

describe('UI-31 the calls of the media screen', () => {
  it('MED-05 reads every page of the folders in a folder', async () => {
    const { library, calls } = api((path) =>
      path.includes('cursor=')
        ? json({ data: [{ id: 'b', name: 'B' }], meta: { nextCursor: null } })
        : json({ data: [{ id: 'a', name: 'A' }], meta: { nextCursor: 'n' } }),
    );
    expect((await library.folders()).map((folder) => folder.name)).toEqual(['A', 'B']);
    await library.folders('p1');
    expect(calls[0]?.path).toBe('/api/v1/media/folders?pageSize=100');
    expect(calls[2]?.path).toBe('/api/v1/media/folders?parentId=p1&pageSize=100');
  });

  it('MED-01 to MED-07 changes folders and files by routes that the plugin has', async () => {
    const { library, calls } = api();
    await library.limits();
    await library.get('m1');
    await library.createFolder('Docs');
    await library.createFolder('Old', 'p1');
    await library.renameFolder('f1', 'New name');
    await library.removeFolder('f1');
    await library.update('m1', { alt: 'A dot', description: null, folderId: null });
    await library.remove('m1');
    await library.address('m1');
    expect(calls.map((call) => [call.method, call.path, call.body])).toEqual([
      ['GET', '/api/v1/media/limits', undefined],
      ['GET', '/api/v1/media/media/m1', undefined],
      ['POST', '/api/v1/media/folders', { name: 'Docs' }],
      ['POST', '/api/v1/media/folders', { name: 'Old', parentId: 'p1' }],
      ['PATCH', '/api/v1/media/folders/f1', { name: 'New name' }],
      ['DELETE', '/api/v1/media/folders/f1', undefined],
      ['PATCH', '/api/v1/media/media/m1', { alt: 'A dot', description: null, folderId: null }],
      ['DELETE', '/api/v1/media/media/m1', undefined],
      ['GET', '/api/v1/media/media/m1/url', undefined],
    ]);
    // The limits route is new with this screen; the manifest is written by the build.
    for (const call of calls) expect(call).toSatisfy(isRoute);
  });
});
