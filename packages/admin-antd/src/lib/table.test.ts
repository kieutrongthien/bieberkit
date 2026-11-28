/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/table.test.ts
 * @description Tests of the layout of a table: which columns show, in which order, how dense and how many rows, and what a browser kept of it (UI-40).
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
import { arrange, DEFAULT_LAYOUT, layoutOf, moved, shown, toggled } from './table.ts';

const COLUMNS = [{ key: 'person' }, { key: 'state' }, { key: 'email', hidden: true }, { key: 'added' }];
const keys = (columns: readonly { key: string }[]): string[] => columns.map((column) => column.key);

describe('UI-40 the layout of a table', () => {
  it('UI-40 without a kept layout it shows the columns of the screen, without those that are hidden at first', () => {
    expect(keys(shown(COLUMNS, DEFAULT_LAYOUT))).toEqual(['person', 'state', 'added']);
    expect(DEFAULT_LAYOUT).toMatchObject({ density: 'comfortable', pageSize: 20 });
  });

  it('UI-40 a person shows and hides a column, and the first one cannot be hidden', () => {
    const withEmail = toggled(COLUMNS, DEFAULT_LAYOUT, 'email');
    expect(keys(shown(COLUMNS, withEmail))).toEqual(['person', 'state', 'email', 'added']);
    expect(keys(shown(COLUMNS, toggled(COLUMNS, withEmail, 'state')))).toEqual(['person', 'email', 'added']);
    expect(toggled(COLUMNS, DEFAULT_LAYOUT, 'person')).toEqual(DEFAULT_LAYOUT);
  });

  it('UI-40 a column moves one place, and the first one stays first', () => {
    const up = moved(COLUMNS, DEFAULT_LAYOUT, 'added', -1);
    expect(keys(arrange(COLUMNS, up))).toEqual(['person', 'state', 'added', 'email']);
    expect(keys(arrange(COLUMNS, moved(COLUMNS, DEFAULT_LAYOUT, 'state', -1)))).toEqual(keys(COLUMNS));
    expect(keys(arrange(COLUMNS, moved(COLUMNS, DEFAULT_LAYOUT, 'person', 1)))).toEqual(keys(COLUMNS));
    expect(keys(arrange(COLUMNS, moved(COLUMNS, DEFAULT_LAYOUT, 'added', 1)))).toEqual(keys(COLUMNS));
  });

  it('UI-40 a kept order that names a column which is gone, or lacks a new one, still shows every column of the screen', () => {
    const kept = { ...DEFAULT_LAYOUT, order: ['gone', 'added', 'state'] };
    expect(keys(arrange(COLUMNS, kept))).toEqual(['person', 'added', 'state', 'email']);
    expect(keys(arrange([...COLUMNS, { key: 'new' }], kept))).toEqual(['person', 'added', 'state', 'email', 'new']);
  });

  it('UI-40 a stored text that is no layout gives the default, and a part that is wrong is left out', () => {
    for (const text of [null, '', '{', '[]', '"x"', '3']) expect(layoutOf(text)).toEqual(DEFAULT_LAYOUT);
    expect(
      layoutOf(JSON.stringify({ density: 'tiny', pageSize: 7, order: 'a', visible: { email: 'yes', state: false } })),
    ).toEqual({ ...DEFAULT_LAYOUT, visible: { state: false } });
    const kept = { visible: { email: true }, order: ['added'], density: 'compact', pageSize: 100 };
    expect(layoutOf(JSON.stringify(kept))).toEqual(kept);
  });
});
