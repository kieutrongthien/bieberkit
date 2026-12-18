/**
 * BieberKit
 *
 * @file        plugins/privacy/src/admin/lib/read.test.ts
 * @description Tests of the rows of the requests screen: what is read from the answer, who is overdue and which actions a state offers (PDP-03).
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

import { expect, it } from 'vitest';
import { actionsOf, isOverdue, readRequests } from './read.ts';
import type { RequestRow } from './read.ts';

const row = (extra: Partial<RequestRow> = {}): RequestRow => ({
  id: 'a',
  kind: 'deletion',
  subject: 'ann@example.test',
  status: 'open',
  dueAt: '2026-01-10T00:00:00.000Z',
  completedAt: null,
  note: null,
  file: null,
  unmatched: [],
  unreadable: [],
  held: [],
  ...extra,
});

it('PDP-03 reads a request with its lists, and drops a row that is not one', () => {
  const read = readRequests({
    data: [
      { id: 'a', kind: 'access', subject: 's', status: 'completed', dueAt: 'd', file: 'f', held: ['x', 1] },
      { id: 'b', kind: 'access', subject: 's', status: 'nonsense', dueAt: 'd' },
      { id: 'c' },
      null,
    ],
  });
  expect(read).toEqual([
    expect.objectContaining({ id: 'a', status: 'completed', file: 'f', held: ['x'], unmatched: [], note: null }),
  ]);
  expect(readRequests(undefined)).toEqual([]);
});

it('PDP-03 a request is overdue when it is not finished and its due date has passed', () => {
  const after = new Date('2026-01-11T00:00:00Z').getTime();
  expect(isOverdue(row(), after)).toBe(true);
  expect(isOverdue(row({ status: 'in_progress' }), after)).toBe(true);
  expect(isOverdue(row({ status: 'completed' }), after)).toBe(false);
  expect(isOverdue(row({ status: 'rejected' }), after)).toBe(false);
  expect(isOverdue(row(), new Date('2026-01-09T00:00:00Z').getTime())).toBe(false);
});

it('PDP-03 a state offers the moves that the API allows, and an access request is not started by hand', () => {
  expect(actionsOf(row())).toEqual(['start', 'reject']);
  expect(actionsOf(row({ kind: 'access' }))).toEqual(['reject']);
  expect(actionsOf(row({ status: 'in_progress' }))).toEqual(['complete', 'reject']);
  expect(actionsOf(row({ status: 'completed' }))).toEqual([]);
  expect(actionsOf(row({ status: 'rejected' }))).toEqual([]);
});
