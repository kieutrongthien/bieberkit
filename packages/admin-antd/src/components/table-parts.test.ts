/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/table-parts.test.ts
 * @description Tests of what an advanced table draws: its columns as the layout says, the sort controls, the choice of rows and what a bulk action did (UI-40).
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

import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_LAYOUT } from '../lib/table.ts';
import { BulkResult } from './BulkResult.tsx';
import { DataList } from './DataList.tsx';
import { SelectionBar } from './SelectionBar.tsx';

const draw = (element: ReactElement): string => renderToStaticMarkup(element);

interface Row {
  readonly id: string;
  readonly name: string;
}

const nothing = (): undefined => undefined;

const table = (extra: Record<string, unknown> = {}): string =>
  draw(
    createElement(DataList<Row>, {
      label: 'People',
      rows: [{ id: '1', name: 'Anna' }],
      rowKey: (row: Row) => row.id,
      rowLabel: (row: Row) => row.name,
      columns: [
        { key: 'name', title: 'Person', sortKey: 'name', render: (row: Row) => row.name },
        { key: 'state', title: 'State', render: () => 'Active' },
        { key: 'email', title: 'Email address', hidden: true, render: () => 'anna@example.com' },
        { key: 'added', title: 'Added on', render: () => 'today' },
      ],
      empty: 'Nobody.',
      ...extra,
    }),
  );

const headings = (markup: string): string[] =>
  ['Person', 'State', 'Email address', 'Added on']
    .filter((title) => markup.includes(title))
    .toSorted((a, b) => markup.indexOf(a) - markup.indexOf(b));

describe('UI-40 the columns of a table', () => {
  it('UI-40 draws the columns as the screen and the person say, in the order of the person', () => {
    expect(headings(table())).toEqual(['Person', 'State', 'Added on']);
    const layout = { ...DEFAULT_LAYOUT, visible: { email: true, state: false }, order: ['added', 'email'] };
    expect(headings(table({ layout }))).toEqual(['Person', 'Added on', 'Email address']);
  });

  it('UI-40 only a column that can be sorted has a control, and only on a table that sorts', () => {
    expect(table()).not.toContain('ant-table-column-has-sorters');
    expect(table({ sort: 'name', onSort: nothing }).split('ant-table-column-has-sorters')).toHaveLength(2);
    expect(table({ sort: '-name', onSort: nothing })).toContain('aria-sort="descending"');
  });

  it('UI-40 a table that has a choice of rows has a box for each, named after the row', () => {
    const selection = { rows: [], keys: [], choose: nothing, clear: nothing };
    const markup = table({ selection });
    expect(markup).toContain('aria-label="Choose Anna"');
    expect(markup).toContain('aria-label="Choose every row of this page"');
    expect(table()).not.toContain('Choose Anna');
  });
});

describe('UI-40 an action on the chosen rows', () => {
  it('UI-40 the bar says how many are chosen and takes the choice back, and with none there is no bar', () => {
    const markup = draw(createElement(SelectionBar, { count: 3, onClear: nothing, children: 'Disable' }));
    for (const text of ['3 selected', 'Clear the choice', 'Disable']) expect(markup).toContain(text);
    expect(draw(createElement(SelectionBar, { count: 0, onClear: nothing, children: 'Disable' }))).toBe('');
  });

  it('UI-40 the answer says how many were done and names each that was not, with the reason', () => {
    const outcome = { done: 2, failed: [{ name: 'Anna', message: 'The last administrator stays.' }] };
    const markup = draw(createElement(BulkResult, { outcome, onClose: nothing }));
    for (const text of ['2 done', '1 not done', 'Anna', 'The last administrator stays.'])
      expect(markup).toContain(text);
    expect(draw(createElement(BulkResult, { outcome: undefined, onClose: nothing }))).toBe('');
  });
});
