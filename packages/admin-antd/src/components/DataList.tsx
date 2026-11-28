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

import { Card, Grid, Skeleton, Table, Typography } from 'antd';
import type { JSX, ReactNode } from 'react';

export interface DataColumn<T> {
  readonly key: string;
  readonly title: string;
  readonly render: (row: T) => ReactNode;
}

export function DataList<T>(props: {
  /** What the list holds, which names it for a screen reader. */
  readonly label: string;
  readonly rows: readonly T[];
  readonly rowKey: (row: T) => string;
  /** The first column names the row: on a narrow screen it heads its card. */
  readonly columns: readonly DataColumn<T>[];
  readonly actions?: (row: T) => ReactNode;
  readonly loading?: boolean;
  readonly empty: ReactNode;
}): JSX.Element {
  const { rows, rowKey, columns, actions } = props;
  const compact = Grid.useBreakpoint().md === false;
  if (props.loading === true) return <Skeleton active />;
  if (rows.length === 0) return <Typography.Paragraph type="secondary">{props.empty}</Typography.Paragraph>;
  if (compact) {
    const [first, ...rest] = columns;
    return (
      <ul className="bk-data-cards" aria-label={props.label}>
        {rows.map((row) => (
          <li key={rowKey(row)}>
            <Card size="small">
              {first === undefined ? null : <div className="bk-data-head">{first.render(row)}</div>}
              <dl className="bk-data-fields">
                {rest.map((column) => (
                  <div key={column.key}>
                    <dt>{column.title}</dt>
                    <dd>{column.render(row)}</dd>
                  </div>
                ))}
              </dl>
              {actions === undefined ? null : <div className="bk-data-actions">{actions(row)}</div>}
            </Card>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <Table<{ readonly row: T }>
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
              { key: '_actions', title: '', render: (_value: unknown, item: { readonly row: T }) => actions(item.row) },
            ]),
      ]}
    />
  );
}
