/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/lib/roles.test.ts
 * @description Tests of the calls of the roles screens against the routes of the roles plugin (UI-28, ROL-01 to ROL-09).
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
import { areasOf, byModule, changesOf, matching, readRole, rolesApi, same } from './roles.ts';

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

const ROLE = { id: 'r1', name: 'staff', system: true, requireMfa: false, ipRestricted: false, permissions: ['a.read'] };

function api(answer: (path: string) => Response = () => json(ROLE)) {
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
  return { roles: rolesApi(createAdminClient({ fetch: fetcher })), calls };
}

const asked = (calls: readonly Call[]): unknown[] => calls.map((call) => [call.method, call.path, call.body]);

describe('UI-28 a role as the screens hold it', () => {
  it('UI-28 reads its flags, its permissions and, of a detail, how many hold it', () => {
    expect(readRole({ ...ROLE, memberCount: 3 })).toEqual({ ...ROLE, memberCount: 3 });
    expect(readRole({ name: 'x' })).toBeUndefined();
  });

  it('ROL-02 groups the permissions by module, each in order', () => {
    expect(
      byModule([
        { name: 'b.write', module: 'b' },
        { name: 'a.read', module: 'a' },
        { name: 'b.read', module: 'b' },
      ]),
    ).toEqual([
      ['a', ['a.read']],
      ['b', ['b.read', 'b.write']],
    ]);
  });
});

describe('UI-39 what a role opens and how its permissions are found', () => {
  it('UI-28 names each area that a role opens once, in order', () => {
    expect(areasOf(['users.read', 'crm.deal.read', 'users.manage'])).toEqual(['crm', 'users']);
    expect(areasOf([])).toEqual([]);
  });

  const permissions = [
    { name: 'users.read', module: 'users' },
    { name: 'users.manage', module: 'users' },
    { name: 'media.upload', module: 'media' },
  ];
  const names: Readonly<Record<string, string>> = {
    'users.read': 'Xem người dùng',
    'users.manage': 'Thêm, sửa và xoá người dùng',
    'media.upload': 'Tải tệp lên',
  };
  const found = (q: string): string[] =>
    matching(permissions, q, (code) => names[code] ?? code).map((permission) => permission.name);

  it('UI-39 finds a permission by its name, whatever the case and the marks of the letters', () => {
    expect(found('xem nguoi')).toEqual(['users.read']);
    expect(found('XOÁ')).toEqual(['users.manage']);
    expect(found('tai tep')).toEqual(['media.upload']);
  });

  it('UI-39 finds it also by its code, which a developer knows it by, and keeps all with an empty search', () => {
    expect(found('media.up')).toEqual(['media.upload']);
    expect(found('  ')).toHaveLength(3);
    expect(found('nothing of this')).toEqual([]);
  });
});

describe('UI-40 whether a form of a role has changes', () => {
  const input = { name: 'ops', permissions: ['a.read', 'b.read'], requireMfa: false, ipRestricted: false };

  it('UI-28 sees no change in the same values, whatever the order of the permissions', () => {
    expect(same(input, { ...input, permissions: ['b.read', 'a.read'] })).toBe(true);
    // A built-in role has only its rule of the second factor in the form.
    expect(same(input, { requireMfa: false })).toBe(true);
  });

  it('UI-28 sees a change of each value', () => {
    expect(same(input, { ...input, name: 'ops2' })).toBe(false);
    expect(same(input, { ...input, permissions: ['a.read'] })).toBe(false);
    expect(same(input, { requireMfa: true })).toBe(false);
  });
});

describe('UI-28 what a save sends', () => {
  const input = { name: 'ops', permissions: ['a.read'], requireMfa: true, ipRestricted: true };

  it('ROL-06 of a system role, sends the second factor alone: anything else is refused', () => {
    expect(changesOf({ system: true }, input)).toEqual({ requireMfa: true });
  });

  it('ROL-03 of any other role, sends all of it', () => {
    expect(changesOf({ system: false }, input)).toEqual(input);
  });
});

describe('UI-28 the calls of the roles screens', () => {
  it('ROL-01 ROL-02 lists the roles, reads one and the permissions of the project', async () => {
    const { roles } = api((path) => {
      if (path.endsWith('/permissions')) return json({ data: [{ name: 'a.read', module: 'a' }] });
      if (path.endsWith('/roles')) return json({ data: [ROLE] });
      return json({ ...ROLE, memberCount: 1 });
    });
    expect((await roles.list()).map((role) => role.name)).toEqual(['staff']);
    expect((await roles.get('r1'))?.memberCount).toBe(1);
    expect(await roles.permissions()).toEqual([{ name: 'a.read', module: 'a' }]);
  });

  it('ROL-03 to ROL-06 creates, changes, copies and deletes with the role that takes its people', async () => {
    const { roles, calls } = api();
    const input = { name: 'ops', permissions: ['a.read'], requireMfa: true, ipRestricted: false };
    await roles.create(input);
    await roles.change('r1', input);
    await roles.duplicate('r1', 'ops copy');
    await roles.remove('r1');
    await roles.remove('r1', 'r2');
    expect(asked(calls)).toEqual([
      ['POST', '/api/v1/roles/roles', input],
      ['PATCH', '/api/v1/roles/roles/r1', input],
      ['POST', '/api/v1/roles/roles/r1/duplicate', { name: 'ops copy' }],
      ['DELETE', '/api/v1/roles/roles/r1', undefined],
      ['DELETE', '/api/v1/roles/roles/r1?reassignTo=r2', undefined],
    ]);
  });

  it('ROL-04 ROL-09 gives and takes a role for several people, in a group or not, with the answer for each', async () => {
    const { roles, calls } = api(() => json({ results: [{ userId: 'u1', result: 'refused', code: 'ROLES_X' }] }));
    expect(await roles.assign('r1', ['u1'])).toEqual([{ userId: 'u1', result: 'refused', code: 'ROLES_X' }]);
    await roles.revoke('r1', ['u1', 'u2'], 'sales');
    expect(asked(calls)).toEqual([
      ['POST', '/api/v1/roles/roles/r1/assign', { userIds: ['u1'] }],
      ['POST', '/api/v1/roles/roles/r1/revoke', { userIds: ['u1', 'u2'], groupId: 'sales' }],
    ]);
  });

  it('UI-28 finds people to give a role to, by name or email', async () => {
    const { roles, calls } = api(() => json({ data: [{ id: 'u1', name: 'Ada', email: 'ada@x.co' }] }));
    expect(await roles.findPeople('ad a')).toEqual([{ id: 'u1', name: 'Ada', email: 'ada@x.co' }]);
    expect(calls[0]?.path).toBe('/api/v1/users/users?q=ad+a&pageSize=10');
  });
});
