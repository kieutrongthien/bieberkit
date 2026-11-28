/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/bulk.test.ts
 * @description Tests of an action on many rows and of reading every row of a list (UI-40).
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

import { AdminApiError } from '@bieberkit/admin-core';
import { describe, expect, it } from 'vitest';
import { chosenAfter, readAll, runForEach } from './bulk.ts';

interface Row {
  readonly id: string;
}
const row = (id: string): Row => ({ id });
const idOf = (item: Row): string => item.id;

describe('UI-40 the choice of rows', () => {
  it('UI-40 keeps what was chosen on other pages, and takes the choice of this page as it is now', () => {
    const first = chosenAfter([], [row('a'), row('b')], ['a', 'b'], idOf);
    const second = chosenAfter(first, [row('c'), row('d')], ['d'], idOf);
    expect(second.map(idOf)).toEqual(['a', 'b', 'd']);
    expect(chosenAfter(second, [row('a'), row('b')], ['b'], idOf).map(idOf)).toEqual(['d', 'b']);
  });
});

describe('UI-40 an action on many rows', () => {
  it('UI-40 does each, and names every one that was refused with the reason of the server', async () => {
    const asked: string[] = [];
    const outcome = await runForEach(
      [row('a'), row('b'), row('c')],
      async (item) => {
        asked.push(item.id);
        if (item.id === 'b')
          throw new AdminApiError(409, 'USERS_LAST_ADMIN', 'The last administrator stays.', 'Add another.');
        if (item.id === 'c') throw new TypeError('fetch failed');
      },
      (item) => item.id.toUpperCase(),
      'No answer.',
    );
    expect(asked).toEqual(['a', 'b', 'c']);
    expect(outcome).toEqual({
      done: 1,
      failed: [
        { name: 'B', message: 'The last administrator stays.' },
        { name: 'C', message: 'No answer.' },
      ],
    });
  });
});

describe('UI-40 every row of a list', () => {
  const pages: Record<string, { rows: Row[]; nextCursor?: string }> = {
    '': { rows: [row('a'), row('b')], nextCursor: '2' },
    '2': { rows: [row('c'), row('d')], nextCursor: '3' },
    '3': { rows: [row('e')] },
  };
  const read = async (cursor: string | undefined): Promise<{ rows: Row[]; nextCursor?: string }> =>
    pages[cursor ?? ''] ?? { rows: [] };

  it('UI-40 follows the cursor to the end', async () => {
    const all = await readAll(read, 100);
    expect([all.rows.map(idOf), all.truncated]).toEqual([['a', 'b', 'c', 'd', 'e'], false]);
  });

  it('UI-40 stops at the limit, and says that there is more', async () => {
    const some = await readAll(read, 3);
    expect([some.rows.map(idOf), some.truncated]).toEqual([['a', 'b', 'c'], true]);
    expect((await readAll(read, 5)).truncated).toBe(false);
  });
});
