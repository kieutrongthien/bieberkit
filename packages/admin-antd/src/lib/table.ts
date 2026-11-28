/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/table.ts
 * @description The layout of a table that a person chooses: which columns show, in which order, how dense, and how many rows a page (UI-40).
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

export type Density = 'comfortable' | 'compact';

export const PAGE_SIZE_CHOICES: readonly number[] = [20, 50, 100];

export interface TableLayout {
  /** What a person chose for a column. A column that is not here shows as the screen says. */
  readonly visible: Readonly<Record<string, boolean>>;
  /** The columns in the order of the person. One that is not here comes after, in the order of the screen. */
  readonly order: readonly string[];
  readonly density: Density;
  readonly pageSize: number;
}

export const DEFAULT_LAYOUT: TableLayout = { visible: {}, order: [], density: 'comfortable', pageSize: 20 };

/** What the layout needs of a column. */
export interface LayoutColumn {
  readonly key: string;
  /** Not shown until a person shows it. */
  readonly hidden?: boolean;
}

/** Every column in the order of the person. The first column of the screen names the row: it stays first. */
export function arrange<C extends LayoutColumn>(columns: readonly C[], layout: TableLayout): C[] {
  const [first, ...rest] = columns;
  if (first === undefined) return [];
  const place = (column: C): number => {
    const at = layout.order.indexOf(column.key);
    return at === -1 ? layout.order.length + rest.indexOf(column) : at;
  };
  return [first, ...rest.toSorted((a, b) => place(a) - place(b))];
}

export const isShown = (column: LayoutColumn, layout: TableLayout): boolean =>
  layout.visible[column.key] ?? column.hidden !== true;

/** The columns that are drawn. */
export function shown<C extends LayoutColumn>(columns: readonly C[], layout: TableLayout): C[] {
  return arrange(columns, layout).filter((column, index) => index === 0 || isShown(column, layout));
}

export function toggled(columns: readonly LayoutColumn[], layout: TableLayout, key: string): TableLayout {
  const column = columns.find((candidate, index) => index > 0 && candidate.key === key);
  if (column === undefined) return layout;
  return { ...layout, visible: { ...layout.visible, [key]: !isShown(column, layout) } };
}

/** One place earlier (-1) or later (1). Nothing moves before the first column or past an end. */
export function moved(columns: readonly LayoutColumn[], layout: TableLayout, key: string, step: -1 | 1): TableLayout {
  const order = arrange(columns, layout).map((column) => column.key);
  const from = order.indexOf(key);
  const to = from + step;
  if (from < 1 || to < 1 || to >= order.length) return layout;
  const other = order[to] ?? key;
  order[to] = key;
  order[from] = other;
  return { ...layout, order: order.slice(1) };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The layout that a browser kept. A text that is no layout gives the default, and a part that is wrong is left out. */
export function layoutOf(text: string | null): TableLayout {
  let found: unknown;
  try {
    found = JSON.parse(text ?? 'null');
  } catch {
    return DEFAULT_LAYOUT;
  }
  if (!isRecord(found)) return DEFAULT_LAYOUT;
  const { visible, order, density, pageSize } = found;
  return {
    visible: isRecord(visible)
      ? Object.fromEntries(
          Object.entries(visible).filter((entry): entry is [string, boolean] => typeof entry[1] === 'boolean'),
        )
      : {},
    order: Array.isArray(order) ? order.filter((key): key is string => typeof key === 'string') : [],
    density: density === 'compact' ? 'compact' : 'comfortable',
    pageSize: PAGE_SIZE_CHOICES.find((size) => size === pageSize) ?? DEFAULT_LAYOUT.pageSize,
  };
}
