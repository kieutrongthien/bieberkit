/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/DataList.tsx
 * @description The rows of a list: a table with sort, a choice of rows and the layout of the person, or cards on a narrow screen (UI-16, UI-40).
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

import { Button, Card, Checkbox, Dropdown, Grid, Select, Skeleton, Table } from 'antd';
import type { JSX, ReactNode } from 'react';
import { useT } from '../lib/language.tsx';
import { DEFAULT_LAYOUT, shown } from '../lib/table.ts';
import type { TableLayout } from '../lib/table.ts';
import type { Selection } from '../lib/useSelection.ts';
import { EmptyState } from './EmptyState.tsx';
import { Icon } from './icons.tsx';
import { Refusal } from './Refusal.tsx';

export interface DataColumn<T> {
  readonly key: string;
  readonly title: string;
  readonly render: (row: T) => ReactNode;
  /** What the API sorts by for this column, such as `name`: a `-` in front of it is the other way. */
  readonly sortKey?: string;
  /** Not drawn until a person shows it. */
  readonly hidden?: boolean;
  /** What the cell of an exported file holds. */
  readonly text?: (row: T) => string;
  /** A cell that holds many small things, such as tags: it wraps inside a width, and does not stretch the table. */
  readonly wrap?: boolean;
}

export interface RowAction {
  readonly key: string;
  readonly label: string;
  readonly danger?: boolean;
  readonly onSelect: () => void;
}

/** The button of a row that opens its actions. */
function RowMenu(props: { readonly name: string; readonly actions: readonly RowAction[] }): JSX.Element | null {
  const t = useT();
  const { actions } = props;
  if (actions.length === 0) return null;
  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        items: actions.map((action) => ({ key: action.key, label: action.label, danger: action.danger === true })),
        onClick: ({ key }) => actions.find((action) => action.key === key)?.onSelect(),
      }}
    >
      <Button
        type="text"
        className="bk-row-menu"
        aria-haspopup="menu"
        aria-label={t('row.actions', { name: props.name })}
        icon={<Icon names={['more']} />}
      />
    </Dropdown>
  );
}

/** The order of a list on a phone, whose cards have no header to press. */
function SortSelect<T>(props: {
  readonly columns: readonly DataColumn<T>[];
  readonly sort: string | undefined;
  readonly onSort: (sort: string | undefined) => void;
}): JSX.Element | null {
  const t = useT();
  const options = props.columns.flatMap((column) =>
    column.sortKey === undefined
      ? []
      : [
          { value: column.sortKey, label: t('table.sortUp', { name: column.title }) },
          { value: `-${column.sortKey}`, label: t('table.sortDown', { name: column.title }) },
        ],
  );
  if (options.length === 0) return null;
  return (
    <Select
      allowClear
      className="bk-sort-select"
      aria-label={t('list.sort')}
      placeholder={t('list.sort')}
      value={props.sort ?? null}
      options={options}
      onChange={(value: string | null | undefined) => props.onSort(value ?? undefined)}
    />
  );
}

/**
 * The table draws an unseen row to measure its columns, with a copy of the header and so with the box that chooses every row. The
 * row is hidden from a screen reader, so nothing in it may take the focus (UI-07). Ant Design has no setting for this, so the row is
 * marked inert when it is drawn, also when it is drawn again.
 */
function keepMeasureRowInert(frame: HTMLElement | null): (() => void) | undefined {
  if (frame === null) return undefined;
  const mark = (): void => {
    for (const row of frame.querySelectorAll('.ant-table-measure-row')) row.setAttribute('inert', '');
  };
  mark();
  const observer = new MutationObserver(mark);
  observer.observe(frame, { childList: true, subtree: true });
  return () => observer.disconnect();
}

export function DataList<T>(props: {
  /** What the list holds, which names it for a screen reader. */
  readonly label: string;
  readonly rows: readonly T[];
  readonly rowKey: (row: T) => string;
  /** The first column names the row: it cannot be hidden or moved, and on a narrow screen it heads its card. */
  readonly columns: readonly DataColumn<T>[];
  readonly actions?: (row: T) => ReactNode;
  /** The actions of a row, behind one button. `rowLabel` names the row for a screen reader. */
  readonly rowActions?: (row: T) => readonly RowAction[];
  readonly rowLabel?: (row: T) => string;
  readonly loading?: boolean;
  /** A text, or an `EmptyState` of the screen. */
  readonly empty: ReactNode;
  /** What the call of the list threw. It is shown over the rows that were read before, if there are some. */
  readonly error?: unknown;
  /** What could not be done, above the text of the error. */
  readonly errorTitle?: string;
  readonly onRetry?: () => void;
  /** Which columns show, in which order and how dense, as `useTableLayout` keeps it. */
  readonly layout?: TableLayout;
  /** The sort of the list, such as `-createdAt`. The headers of the columns with a `sortKey` change it through `onSort`. */
  readonly sort?: string;
  readonly onSort?: (sort: string | undefined) => void;
  /** The choice of rows, as `useSelection` keeps it. */
  readonly selection?: Selection<T>;
}): JSX.Element {
  const { rows, rowKey, rowActions, selection, onSort, sort } = props;
  const t = useT();
  const compact = Grid.useBreakpoint().md === false;
  const layout = props.layout ?? DEFAULT_LAYOUT;
  const columns = shown(props.columns, layout);
  const nameOf = (row: T): string => props.rowLabel?.(row) ?? rowKey(row);
  const menu = (row: T): ReactNode =>
    rowActions === undefined ? null : <RowMenu name={nameOf(row)} actions={rowActions(row)} />;
  // In a table the buttons of a screen and the menu of the row share the last column.
  const actions =
    props.actions === undefined && rowActions === undefined
      ? undefined
      : (row: T): ReactNode => (
          <>
            {props.actions?.(row)}
            {menu(row)}
          </>
        );
  const failed =
    props.error === undefined ? null : (
      <div className="bk-list-error">
        <Refusal error={props.error} {...(props.errorTitle === undefined ? {} : { title: props.errorTitle })} />
        {props.onRetry === undefined ? null : <Button onClick={props.onRetry}>{t('error.retry')}</Button>}
      </div>
    );
  if (props.loading === true)
    return (
      <div className="bk-sheet bk-list-loading" aria-busy="true">
        <Skeleton active title={false} paragraph={{ rows: 6 }} />
      </div>
    );
  if (rows.length === 0) {
    if (failed !== null) return failed;
    const { empty } = props;
    return <div className="bk-sheet">{typeof empty === 'string' ? <EmptyState title={empty} /> : empty}</div>;
  }
  const keys = rows.map(rowKey);
  const chosen = new Set(selection?.keys);
  if (compact) {
    const [first, ...rest] = columns;
    return (
      <>
        {failed}
        {onSort === undefined ? null : <SortSelect columns={props.columns} sort={sort} onSort={onSort} />}
        <ul className="bk-data-cards" aria-label={props.label}>
          {rows.map((row) => (
            <li key={rowKey(row)}>
              <Card size="small">
                <div className="bk-data-card-head">
                  {selection === undefined ? null : (
                    <Checkbox
                      aria-label={t('table.chooseRow', { name: nameOf(row) })}
                      checked={chosen.has(rowKey(row))}
                      onChange={(event) =>
                        selection.choose(
                          rows,
                          keys.filter((key) => (key === rowKey(row) ? event.target.checked : chosen.has(key))),
                        )
                      }
                    />
                  )}
                  {first === undefined ? null : <div className="bk-data-head">{first.render(row)}</div>}
                  {menu(row)}
                </div>
                <dl className="bk-data-fields">
                  {rest.map((column) => {
                    const value = column.render(row);
                    // A field that holds nothing is not drawn on a card (UI-16).
                    return value === '' || value === null || value === undefined ? null : (
                      <div key={column.key}>
                        <dt>{column.title}</dt>
                        <dd>{value}</dd>
                      </div>
                    );
                  })}
                </dl>
                {props.actions === undefined ? null : <div className="bk-data-actions">{props.actions(row)}</div>}
              </Card>
            </li>
          ))}
        </ul>
      </>
    );
  }
  return (
    <>
      {failed}
      <div ref={keepMeasureRowInert}>
        <Table<{ readonly row: T }>
          className="bk-table"
          scroll={{ x: 'max-content' }}
          // The header stays in view while a long page is read.
          sticky
          aria-label={props.label}
          size={layout.density === 'compact' ? 'small' : 'middle'}
          pagination={false}
          rowKey={(item) => rowKey(item.row)}
          dataSource={rows.map((row) => ({ row }))}
          {...(selection === undefined
            ? {}
            : {
                rowSelection: {
                  fixed: true,
                  selectedRowKeys: keys.filter((key) => chosen.has(key)),
                  onChange: (now) => selection.choose(rows, now.map(String)),
                  getTitleCheckboxProps: () => ({ 'aria-label': t('table.chooseAll') }),
                  getCheckboxProps: (item) => ({ 'aria-label': t('table.chooseRow', { name: nameOf(item.row) }) }),
                },
              })}
          // The server sorts: the table only says which header was pressed.
          {...(onSort === undefined
            ? {}
            : {
                onChange: (_page, _filters, sorter, extra) => {
                  if (extra.action !== 'sort') return;
                  const one = Array.isArray(sorter) ? sorter[0] : sorter;
                  const column = props.columns.find((candidate) => candidate.key === one?.columnKey);
                  if (column?.sortKey === undefined || one?.order === undefined || one.order === null)
                    onSort(undefined);
                  else onSort(one.order === 'descend' ? `-${column.sortKey}` : column.sortKey);
                },
              })}
          columns={[
            ...columns.map((column, index) => ({
              key: column.key,
              title: column.title,
              // The column that names the row stays in view while the others scroll between it and the actions.
              ...(index === 0 ? { fixed: 'left' as const } : {}),
              ...(onSort === undefined || column.sortKey === undefined
                ? {}
                : {
                    sorter: true,
                    sortOrder:
                      sort === column.sortKey
                        ? ('ascend' as const)
                        : sort === `-${column.sortKey}`
                          ? ('descend' as const)
                          : null,
                  }),
              render: (_value: unknown, item: { readonly row: T }) =>
                column.wrap === true ? (
                  <div className="bk-cell-wrap">{column.render(item.row)}</div>
                ) : (
                  column.render(item.row)
                ),
            })),
            ...(actions === undefined
              ? []
              : [
                  {
                    key: '_actions',
                    title: '',
                    align: 'right' as const,
                    fixed: 'right' as const,
                    render: (_value: unknown, item: { readonly row: T }) => actions(item.row),
                  },
                ]),
          ]}
        />
      </div>
    </>
  );
}
