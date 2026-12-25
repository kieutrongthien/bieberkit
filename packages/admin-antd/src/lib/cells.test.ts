/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/cells.test.ts
 * @description Tests of a value of a field written as a person reads it: a date, a time, money, yes or no and a choice (UI-39).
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
import { cellText } from './cells.ts';
import type { CellWords } from './cells.ts';

const words: CellWords = {
  locale: 'en-GB',
  timeZone: 'UTC',
  yes: 'Yes',
  no: 'No',
  money: (amount, currency) => `${currency} ${amount}`,
  choice: (value) => (value === 'in_progress' ? 'In progress' : value),
};

describe('UI-39 a value of a field as a person reads it', () => {
  it('UI-39 writes a date and a time in the way of the language, and never the stored text', () => {
    expect(cellText(words, { kind: 'dateTime' }, '2026-03-09T08:30:00.000Z')).toBe('9 Mar 2026, 08:30');
    expect(cellText(words, { kind: 'date' }, '2026-03-09')).toBe('9 Mar 2026');
    // What is not a date is shown as it is, not as an error.
    expect(cellText(words, { kind: 'dateTime' }, 'soon')).toBe('soon');
  });

  it('UI-39 writes yes or no, a choice by its name, and money with its currency', () => {
    expect(cellText(words, { kind: 'boolean' }, true)).toBe('Yes');
    expect(cellText(words, { kind: 'boolean' }, false)).toBe('No');
    expect(cellText(words, { kind: 'oneOf' }, 'in_progress')).toBe('In progress');
    expect(cellText(words, { kind: 'state' }, 'in_progress')).toBe('In progress');
    expect(cellText(words, { kind: 'money' }, { amount: '12.50', currency: 'EUR' })).toBe('EUR 12.50');
  });

  it('UI-39 writes nothing for no value, and anything else as its text', () => {
    expect(cellText(words, { kind: 'string' }, null)).toBe('');
    expect(cellText(words, { kind: 'string' }, undefined)).toBe('');
    expect(cellText(words, { kind: 'int' }, 7)).toBe('7');
    expect(cellText(words, { kind: 'custom' }, { a: 1 })).toBe('{"a":1}');
  });
});
