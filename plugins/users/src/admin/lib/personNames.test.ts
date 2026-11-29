/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/personNames.test.ts
 * @description Tests of the names that the users plugin gives for the ids of people: one call for a page, in parts of 100 (UI-35, UI-39).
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
import { personNames } from './personNames.ts';

const id = (n: number): string => `01900000-0000-7000-8000-${String(n).padStart(12, '0')}`;

function clientOf(people: Readonly<Record<string, { name: string; email: string }>>, calls: string[]) {
  const fetcher: typeof fetch = async (input) => {
    const path = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    calls.push(path);
    const asked = new URL(path, 'http://admin.test').searchParams.get('ids')?.split(',') ?? [];
    const data = asked.flatMap((one) => (people[one] === undefined ? [] : [{ id: one, ...people[one] }]));
    return new Response(JSON.stringify({ data, meta: { pageSize: 100, nextCursor: null } }), {
      headers: { 'content-type': 'application/json' },
    });
  };
  return createAdminClient({ fetch: fetcher });
}

describe('UI-39 the names of people by their ids', () => {
  it('UI-39 asks once for all of them, and gives the name, or the email of a person who has no name', async () => {
    const calls: string[] = [];
    const people = { [id(1)]: { name: 'An', email: 'an@example.vn' }, [id(2)]: { name: '', email: 'b@example.vn' } };
    const names = await personNames(clientOf(people, calls), [id(1), id(2), id(3), id(1), 'not-an-id']);
    expect(names).toEqual({ [id(1)]: 'An', [id(2)]: 'b@example.vn' });
    expect(calls).toEqual([`/api/v1/users/users?ids=${[id(1), id(2), id(3)].join(',')}&pageSize=100`]);
  });

  it('UI-39 asks in parts of 100, and not at all for nothing', async () => {
    const calls: string[] = [];
    const client = clientOf({}, calls);
    await personNames(
      client,
      Array.from({ length: 150 }, (_, n) => id(n)),
    );
    expect(calls.map((path) => new URL(path, 'http://admin.test').searchParams.get('ids')?.split(',').length)).toEqual([
      100, 50,
    ]);
    calls.length = 0;
    expect(await personNames(client, [])).toEqual({});
    expect(calls).toEqual([]);
  });
});
