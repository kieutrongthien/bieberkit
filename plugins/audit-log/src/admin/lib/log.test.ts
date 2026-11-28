/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/lib/log.test.ts
 * @description Tests of what the audit log screen decides and calls: an entry, the filters, the export address and the holds (UI-32, AUD-01 to AUD-05).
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
import { changedFields, exportAddress, filterQuery, logApi, readEntry, readHold } from './log.ts';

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
  return { log: logApi(createAdminClient({ fetch: fetcher })), calls };
}

describe('UI-32 an entry of the log', () => {
  it('AUD-02 UI-39 names the actor by name, else by email, and never by their id', () => {
    const entry = { id: 'e1', at: '2026-01-01T00:00:00.000Z', action: 'users.user.created', actorId: 'u1' };
    expect(readEntry({ ...entry, actor: { id: 'u1', name: 'Ada', email: 'a@x.co' } })?.who).toBe('Ada');
    expect(readEntry({ ...entry, actor: { id: 'u1', name: '', email: 'a@x.co' } })?.who).toBe('a@x.co');
    expect(readEntry({ ...entry, actor: null })?.who).toBe('');
    expect(readEntry({ ...entry, actor: null })?.actorId).toBe('u1');
    expect(readEntry({ ...entry, actor: null, actorId: null })?.who).toBe('');
    expect(readEntry({ action: 'x' })).toBeUndefined();
  });

  it('AUD-02 lists the fields that the entry says changed', () => {
    expect(changedFields({ fields: ['name', 'email', 3] })).toEqual(['name', 'email']);
    expect(changedFields(null)).toEqual([]);
  });

  it('AUD-05 reads a hold, active until it is released', () => {
    expect(readHold({ id: 'h1', reason: 'Court', entity: 'users.User', createdAt: 'x' })).toMatchObject({
      id: 'h1',
      reason: 'Court',
      entity: 'users.User',
      recordId: '',
      actorId: '',
      released: false,
    });
    expect(readHold({ id: 'h1', releasedAt: '2026-01-01T00:00:00.000Z' })?.released).toBe(true);
  });
});

describe('UI-32 the filters', () => {
  it('AUD-04 sends only what is filled in, and times as the API takes them', () => {
    expect(filterQuery({ action: '', entity: ' users.User ' })).toEqual({ entity: 'users.User' });
    expect(filterQuery({ from: '2026-03-01T10:30' })).toEqual({ from: new Date('2026-03-01T10:30').toISOString() });
    expect(filterQuery({ to: 'not a time' })).toEqual({});
  });

  it('AUD-03 exports with the filters of the list', () => {
    expect(exportAddress('csv', { entity: 'users.User' })).toBe(
      '/api/v1/audit-log/export?format=csv&entity=users.User',
    );
    expect(exportAddress('ndjson', {})).toBe('/api/v1/audit-log/export?format=ndjson');
  });
});

describe('UI-32 the calls of the audit log screen', () => {
  it('AUD-01 AUD-05 reads an entry and the actions, and places and releases a hold, by routes of the plugin', async () => {
    const { log, calls } = api((path) => (path.endsWith('/actions') ? json({ data: ['a.b'] }) : json({ data: {} })));
    await log.entry('e1');
    expect(await log.actions()).toEqual(['a.b']);
    await log.place({ entity: 'users.User', recordId: '', actorId: '', reason: ' Court ' });
    await log.release('h1');
    expect(calls.map((call) => [call.method, call.path, call.body])).toEqual([
      ['GET', '/api/v1/audit-log/entries/e1', undefined],
      ['GET', '/api/v1/audit-log/actions', undefined],
      ['POST', '/api/v1/audit-log/holds', { entity: 'users.User', reason: 'Court' }],
      ['DELETE', '/api/v1/audit-log/holds/h1', undefined],
    ]);
    for (const call of calls) expect(call).toSatisfy(isRoute);
  });
});
