/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/lib/sentence.test.ts
 * @description Tests of what makes an entry of the audit log read as a sentence: who, the record, what changed, the day and the period (UI-32, UI-39).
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
import { byDay, changesOf, periodOf, recordNameOf, unnamedActor, verbOf } from './sentence.ts';

const ID = '01900000-0000-7000-8000-0000000000aa';

describe('UI-32 who did it, when no name is known', () => {
  it('UI-32 is the system for an entry with no actor', () => {
    expect(unnamedActor({ action: 'audit.pruned', actorId: '' })).toBe('system');
  });

  it('UI-32 is someone for a sign in that was refused, and for an actor whose account tells no name', () => {
    expect(unnamedActor({ action: 'auth.signin.failed', actorId: '' })).toBe('someone');
    expect(unnamedActor({ action: 'auth.mfa.failed', actorId: '' })).toBe('someone');
    expect(unnamedActor({ action: 'users.user.created', actorId: ID })).toBe('someone');
  });
});

describe('UI-39 an action of an entity of a project', () => {
  it('UI-39 is known as a create, a change or a delete of that entity', () => {
    expect(verbOf('shop.Item.create', 'shop.Item')).toBe('create');
    expect(verbOf('shop.Item.update', 'shop.Item')).toBe('update');
    expect(verbOf('shop.Item.delete', 'shop.Item')).toBe('delete');
  });

  it('UI-39 is not taken for one that another entity or a transition names', () => {
    expect(verbOf('shop.Item.approve', 'shop.Item')).toBeUndefined();
    expect(verbOf('users.user.created', 'authUser')).toBeUndefined();
    expect(verbOf('shop.Item.create', 'shop.Order')).toBeUndefined();
  });
});

describe('UI-32 the name of the record, where the data of the entry holds it', () => {
  it('UI-32 is its name, the name of a file, a title, or the new name', () => {
    expect(recordNameOf({ name: 'Sales', permissions: [] })).toBe('Sales');
    expect(recordNameOf({ filename: 'a.png', size: 2 })).toBe('a.png');
    expect(recordNameOf({ title: 'Hello' })).toBe('Hello');
    expect(recordNameOf({ from: 'Old', to: 'New' })).toBe('New');
  });

  it('UI-39 is nothing for data without one, and never an id', () => {
    expect(recordNameOf(null)).toBeUndefined();
    expect(recordNameOf({ count: 3 })).toBeUndefined();
    expect(recordNameOf({ name: ID })).toBeUndefined();
    expect(recordNameOf({ name: '  ' })).toBeUndefined();
  });

  it('UI-32 a move of a record from one state to another has no name of its own', () => {
    expect(recordNameOf({ from: 'draft', to: 'sent' }, true)).toBeUndefined();
  });
});

describe('UI-32 what an entry changed, as the detail shows it', () => {
  it('UI-32 puts a value that was changed in a table of before and after, and keeps its key out of it', () => {
    expect(changesOf({ key: 'settings.site.name', old: 'A', new: 'B' })).toEqual({
      compared: [{ field: 'value', before: 'A', after: 'B' }],
      facts: [],
    });
    expect(changesOf({ from: 'Old', to: 'New' }).compared).toEqual([{ field: 'value', before: 'Old', after: 'New' }]);
  });

  it('UI-32 shows no value of a secret, whose entry holds none', () => {
    expect(changesOf({ key: 'mail.token' })).toEqual({ compared: [], facts: [] });
  });

  it('UI-39 leaves out ids and what is empty, which are in the technical details', () => {
    expect(
      changesOf({
        userId: ID,
        targetId: ID,
        sessionId: 'abc',
        ids: [ID],
        added: ['a'],
        removed: [],
        note: '',
        x: null,
      }),
    ).toEqual({ compared: [], facts: [{ field: 'added', value: ['a'] }] });
  });

  it('UI-32 keeps every other fact, in the order of the data', () => {
    expect(changesOf({ count: 2, category: 'general', invite: false }).facts).toEqual([
      { field: 'count', value: 2 },
      { field: 'category', value: 'general' },
      { field: 'invite', value: false },
    ]);
    expect(changesOf('not a record')).toEqual({ compared: [], facts: [] });
  });
});

/** An entry at an hour of a day of March, where the person is. */
const at = (day: number, hour: number): { at: string } => ({ at: new Date(2026, 2, day, hour).toISOString() });

describe('UI-32 the entries by day', () => {
  it('UI-32 are grouped by the day of the person, in the order that they came in', () => {
    const entries = [at(9, 23), at(9, 1), at(8, 12)];
    expect(byDay(entries).map((group) => [group.day, group.entries.length])).toEqual([
      ['2026-03-09', 2],
      ['2026-03-08', 1],
    ]);
    expect(byDay([])).toEqual([]);
  });
});

describe('UI-32 the periods that are offered', () => {
  const now = new Date(2026, 2, 9, 15, 30);

  it('AUD-04 starts today at midnight of the person, and the others so many days before now', () => {
    expect(periodOf('today', now)).toEqual({ from: new Date(2026, 2, 9).toISOString() });
    expect(periodOf('7', now)).toEqual({ from: new Date(2026, 2, 2, 15, 30).toISOString() });
    expect(periodOf('30', now)).toEqual({ from: new Date(2026, 1, 7, 15, 30).toISOString() });
  });

  it('AUD-04 asks for no time when no period is chosen, or when the person writes their own', () => {
    expect(periodOf(undefined, now)).toEqual({});
    expect(periodOf('custom', now)).toEqual({});
  });
});
