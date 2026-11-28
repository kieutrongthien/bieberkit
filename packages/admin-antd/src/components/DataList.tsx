/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/DataList.tsx
 * @description Rows of a screen of a plugin: a table on a wide screen and cards under 768 px, with the same actions (UI-16, UI-36).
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

import { Button, Card, Dropdown, Grid, Skeleton, Table } from 'antd';
import type { JSX, ReactNode } from 'react';
import { useT } from '../lib/language.tsx';
import { EmptyState } from './EmptyState.tsx';
import { Icon } from './icons.tsx';
import { Refusal } from './Refusal.tsx';

export interface DataColumn<T> {
  readonly key: string;
  readonly title: string;
  readonly render: (row: T) => ReactNode;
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

export function DataList<T>(props: {
  /** What the list holds, which names it for a screen reader. */
  readonly label: string;
  readonly rows: readonly T[];
  readonly rowKey: (row: T) => string;
  /** The first column names the row: on a narrow screen it heads its card. */
  readonly columns: readonly DataColumn<T>[];
  readonly actions?: (row: T) => ReactNode;
  /** The actions of a row, behind one button. `rowLabel` names the row in the name of that button. */
  readonly rowActions?: (row: T) => readonly RowAction[];
  readonly rowLabel?: (row: T) => string;
  readonly loading?: boolean;
  /** A text, or an `EmptyState` of the screen. */
  readonly empty: ReactNode;
  /** What the call of the list threw. It is shown over the rows that were read before, if there are some. */
  readonly error?: unknown;
  readonly onRetry?: () => void;
}): JSX.Element {
  const { rows, rowKey, columns } = props;
  const t = useT();
  const compact = Grid.useBreakpoint().md === false;
  const { rowActions } = props;
  const menu = (row: T): ReactNode =>
    rowActions === undefined ? null : <RowMenu name={props.rowLabel?.(row) ?? rowKey(row)} actions={rowActions(row)} />;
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
        <Refusal error={props.error} />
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
  if (compact) {
    const [first, ...rest] = columns;
    return (
      <>
        {failed}
        <ul className="bk-data-cards" aria-label={props.label}>
          {rows.map((row) => (
            <li key={rowKey(row)}>
              <Card size="small">
                <div className="bk-data-card-head">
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
      <Table<{ readonly row: T }>
        className="bk-table"
        scroll={{ x: 'max-content' }}
        aria-label={props.label}
        size="middle"
        pagination={false}
        rowKey={(item) => rowKey(item.row)}
        dataSource={rows.map((row) => ({ row }))}
        columns={[
          ...columns.map((column) => ({
            key: column.key,
            title: column.title,
            render: (_value: unknown, item: { readonly row: T }) => column.render(item.row),
          })),
          ...(actions === undefined
            ? []
            : [
                {
                  key: '_actions',
                  title: '',
                  align: 'right' as const,
                  render: (_value: unknown, item: { readonly row: T }) => actions(item.row),
                },
              ]),
        ]}
      />
    </>
  );
}
