/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/people.test.ts
 * @description Tests of the calls of the users screens against the routes of the users plugin (UI-27, USR-01 to USR-11).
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
import { peopleApi, readPerson } from './people.ts';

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

const PERSON = {
  id: 'u1',
  name: 'Ada',
  email: 'ada@example.com',
  status: 'active',
  source: 'local',
  mfaEnabled: false,
  lastSignInAt: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  roles: [{ id: 'r1', name: 'staff' }],
};

function api(answer: (path: string) => Response = () => json(PERSON)) {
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
  return { people: peopleApi(createAdminClient({ fetch: fetcher })), calls };
}

const asked = (calls: readonly Call[]): unknown[] => calls.map((call) => [call.method, call.path, call.body]);

describe('UI-24 the numbers of the home page', () => {
  it('UI-24 counts the people and those who wait for their invitation, by the totals of the list', async () => {
    const { people, calls } = api((path) =>
      json({ data: [], meta: { pageSize: 1, nextCursor: null, total: path.includes('status=invited') ? 2 : 41 } }),
    );
    expect(await people.counts()).toEqual({ total: 41, invited: 2 });
    expect(asked(calls)).toEqual([
      ['GET', '/api/v1/users/users?pageSize=1&withTotal=true', undefined],
      ['GET', '/api/v1/users/users?pageSize=1&withTotal=true&status=invited', undefined],
    ]);
  });
});

describe('UI-27 a person as the list and the detail hold them', () => {
  it('UI-27 reads what a screen shows, with the roles, the sessions and the groups of a detail', () => {
    expect(readPerson({ ...PERSON, activeSessions: 2, groups: ['sales'] })).toEqual({
      id: 'u1',
      name: 'Ada',
      email: 'ada@example.com',
      status: 'active',
      source: 'local',
      mfaEnabled: false,
      lastSignInAt: undefined,
      createdAt: '2026-11-01T00:00:00.000Z',
      roles: [{ id: 'r1', name: 'staff' }],
      activeSessions: 2,
      groups: ['sales'],
    });
    expect(readPerson({ nothing: true })).toBeUndefined();
  });
});

describe('UI-27 the calls of the users screens', () => {
  it('USR-02 USR-04 reads a person, and creates one with a password or with an invitation', async () => {
    const { people, calls } = api();
    expect((await people.get('u1'))?.name).toBe('Ada');
    await people.create({ name: 'Bo', email: 'bo@x.co', password: 'long-enough', roles: ['r1'], groups: [] });
    await people.create({ name: 'Cy', email: 'cy@x.co', invite: true, roles: [], groups: ['a'] });
    expect(asked(calls)).toEqual([
      ['GET', '/api/v1/users/users/u1', undefined],
      [
        'POST',
        '/api/v1/users/users',
        { name: 'Bo', email: 'bo@x.co', password: 'long-enough', roles: ['r1'], groups: [] },
      ],
      ['POST', '/api/v1/users/users', { name: 'Cy', email: 'cy@x.co', invite: true, roles: [], groups: ['a'] }],
    ]);
  });

  it('USR-05 to USR-07 changes, sets the groups, disables with a reason, enables and deletes', async () => {
    const { people, calls } = api((path) => (path.endsWith('/u1') ? json(PERSON) : json(PERSON)));
    await people.change('u1', { name: 'Ada L' });
    await people.setGroups('u1', ['ops']);
    await people.disable('u1', 'Left the company');
    await people.enable('u1');
    await people.remove('u1');
    expect(asked(calls)).toEqual([
      ['PATCH', '/api/v1/users/users/u1', { name: 'Ada L' }],
      ['PUT', '/api/v1/users/users/u1/groups', { groups: ['ops'] }],
      ['POST', '/api/v1/users/users/u1/disable', { reason: 'Left the company' }],
      ['POST', '/api/v1/users/users/u1/enable', {}],
      ['DELETE', '/api/v1/users/users/u1', undefined],
    ]);
  });

  it('USR-09 to USR-11 sends a link, an invitation, resets the second factor and ends sessions', async () => {
    const { people, calls } = api(() => json({}, 202));
    await people.resetPassword('u1');
    await people.resendInvite('u1');
    await people.resetSecondFactor('u1');
    await people.endSession('u1', 's1');
    await people.endSessions('u1');
    expect(asked(calls)).toEqual([
      ['POST', '/api/v1/users/users/u1/reset-password', {}],
      ['POST', '/api/v1/users/users/u1/resend-invite', {}],
      ['POST', '/api/v1/users/users/u1/mfa/reset', {}],
      ['DELETE', '/api/v1/users/users/u1/sessions/s1', undefined],
      ['DELETE', '/api/v1/users/users/u1/sessions', undefined],
    ]);
  });

  it('USR-09 ROL-05 ROL-09 reads the sessions, the effective permissions and the roles that may be chosen', async () => {
    const { people } = api((path) => {
      if (path.endsWith('/sessions'))
        return json({
          data: [{ id: 's1', ipAddress: null, userAgent: 'Firefox', createdAt: 'a', lastUsedAt: 'b' }],
        });
      if (path.endsWith('/permissions'))
        return json({ data: [{ permission: 'crm.read', roles: [{ id: 'r1', name: 'staff' }] }] });
      return json({ data: [{ id: 'r1', name: 'staff', permissions: [] }] });
    });
    expect(await people.sessions('u1')).toEqual([
      { id: 's1', ip: '', userAgent: 'Firefox', createdAt: 'a', lastUsedAt: 'b' },
    ]);
    expect(await people.permissions('u1')).toEqual([{ permission: 'crm.read', roles: ['staff'] }]);
    expect(await people.roles()).toEqual([{ id: 'r1', name: 'staff' }]);
  });
});
