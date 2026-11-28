/**
 * BieberKit
 *
 * @file        packages/admin-core/src/cursor.test.ts
 * @description Tests of reading a list of the API page by page with its cursor, and of the query of its address (UI-25).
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

import { describe, expect, it } from 'vitest';
import { cursorOf, firstPage, listOf, nextPage, previousPage, queryOf } from './cursor.ts';

describe('UI-25 the pages of a list with a cursor', () => {
  it('UI-25 goes forward with the cursor of the answer and back to the ones before', () => {
    const second = nextPage(firstPage, 'c1');
    const third = nextPage(second, 'c2');
    expect([cursorOf(firstPage), cursorOf(second), cursorOf(third)]).toEqual([undefined, 'c1', 'c2']);
    expect(third.trail).toHaveLength(3);
    expect(cursorOf(previousPage(third))).toBe('c1');
    expect(previousPage(previousPage(third))).toEqual(firstPage);
  });

  it('UI-25 stays where it is without a next cursor, and before the first page', () => {
    expect(nextPage(firstPage, null)).toBe(firstPage);
    expect(nextPage(firstPage, undefined)).toBe(firstPage);
    expect(previousPage(firstPage)).toBe(firstPage);
  });

  it('UI-25 reads the rows, the next cursor and the total of an answer, and keeps the rows it can read', () => {
    const read = (row: Record<string, unknown>): string | undefined =>
      typeof row['name'] === 'string' ? row['name'] : undefined;
    expect(listOf({ data: [{ name: 'a' }, { other: 1 }, 'x'], meta: { nextCursor: 'n', total: 7 } }, read)).toEqual({
      rows: ['a'],
      nextCursor: 'n',
      total: 7,
    });
    expect(listOf({ data: [], meta: { nextCursor: null } }, read)).toEqual({ rows: [] });
    expect(listOf(undefined, read)).toEqual({ rows: [] });
  });

  it('UI-25 writes a query without what is empty, with its values escaped', () => {
    expect(queryOf({ q: 'a b&c', pageSize: 20, unread: true, role: '', cursor: undefined })).toBe(
      '?q=a+b%26c&pageSize=20&unread=true',
    );
    expect(queryOf({ q: '' })).toBe('');
  });
});
