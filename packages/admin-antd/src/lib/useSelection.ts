/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/useSelection.ts
 * @description The rows that a person chose in a table, kept across its pages and cleared when the filters change (UI-40).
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
import { chosenAfter } from './bulk.ts';

export interface Selection<T> {
  readonly rows: readonly T[];
  readonly keys: readonly string[];
  /** The choice of the page in view: its rows, and the keys of those that are chosen now. */
  readonly choose: (pageRows: readonly T[], keys: readonly string[]) => void;
  readonly clear: () => void;
}

export function useSelection<T>(
  rowKey: (row: T) => string,
  /** What the list is filtered by. A choice made under other filters would hold rows that are not in view, so it is dropped. */
  resetOn: string,
): Selection<T> {
  const [state, setState] = useState<{ readonly under: string; readonly rows: readonly T[] }>({
    under: resetOn,
    rows: [],
  });
  const rows = state.under === resetOn ? state.rows : [];
  const choose = useCallback(
    (pageRows: readonly T[], keys: readonly string[]) =>
      setState((now) => ({
        under: resetOn,
        rows: chosenAfter(now.under === resetOn ? now.rows : [], pageRows, keys, rowKey),
      })),
    [resetOn, rowKey],
  );
  const clear = useCallback(() => setState({ under: resetOn, rows: [] }), [resetOn]);
  return { rows, keys: rows.map(rowKey), choose, clear };
}
