/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/useTableState.ts
 * @description The layout and the saved views of a table of one person, kept by the browser (UI-40).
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

import { useCallback, useState } from 'react';
import { useSession } from './context.ts';
import { DEFAULT_LAYOUT, layoutOf } from './table.ts';
import type { TableLayout } from './table.ts';
import { keepViews, viewsOf, withoutView, withView } from './views.ts';
import type { TableView } from './views.ts';

/** A browser that refuses storage gives one that holds nothing. */
function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

const read = (key: string): string | null => {
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
};

/** The key names the person, so that people who share a browser do not share a layout. */
function useKey(prefix: string, table: string): string {
  return `${prefix}:${useSession().data?.id ?? 'anonymous'}:${table}`;
}

export function useTableLayout(table: string): {
  readonly layout: TableLayout;
  readonly setLayout: (layout: TableLayout) => void;
  readonly reset: () => void;
} {
  const key = useKey('bk-table', table);
  const [kept, setKept] = useState(() => ({ key, layout: layoutOf(read(key)) }));
  const layout = kept.key === key ? kept.layout : layoutOf(read(key));
  const setLayout = useCallback(
    (next: TableLayout) => {
      setKept({ key, layout: next });
      try {
        storage()?.setItem(key, JSON.stringify(next));
      } catch {
        // Not kept. The layout stays for this visit.
      }
    },
    [key],
  );
  const reset = useCallback(() => setLayout(DEFAULT_LAYOUT), [setLayout]);
  return { layout, setLayout, reset };
}

export function useTableViews(table: string): {
  readonly views: readonly TableView[];
  readonly save: (view: TableView) => void;
  readonly remove: (name: string) => void;
} {
  const key = useKey('bk-table-views', table);
  const stored = (): TableView[] => {
    const found = storage();
    return found === undefined ? [] : viewsOf(found, key);
  };
  const [views, setViews] = useState(stored);
  const keep = (next: TableView[]): void => {
    setViews(next);
    const found = storage();
    if (found !== undefined) keepViews(found, key, next);
  };
  return {
    views,
    save: (view) => keep(withView(views, view)),
    remove: (name) => keep(withoutView(views, name)),
  };
}
