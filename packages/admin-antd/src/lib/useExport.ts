/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/useExport.ts
 * @description Exports a table to CSV: the rows that match the filters, or those that the person chose (UI-40, IO-04).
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

import { csvOf, listOf, queryOf } from '@bieberkit/admin-core';
import { App } from 'antd';
import { useState } from 'react';
import { readAll } from './bulk.ts';
import { useClient } from './context.ts';
import { downloadCsv } from './download.ts';
import { useT } from './language.tsx';

/** The most rows of one file. A longer list is cut, and the person is told. */
const MOST_ROWS = 10_000;
/** The largest page that the API gives. */
const PAGE = 100;

export interface ExportColumn<T> {
  readonly key: string;
  readonly title: string;
  /** What the cell of the file holds. A column without it is not in the file. */
  readonly text?: (row: T) => string;
}

export interface ExportRequest<T> {
  /** The name of the file, without its ending. */
  readonly name: string;
  readonly columns: readonly ExportColumn<T>[];
  /** The rows to write. Without them every row of `list` is read. */
  readonly rows?: readonly T[];
  readonly list: {
    readonly path: string;
    readonly query: Readonly<Record<string, string | number | boolean | undefined>>;
    readonly read: (row: Record<string, unknown>) => T | undefined;
  };
}

export function useExport<T>(): { readonly run: (request: ExportRequest<T>) => Promise<void>; readonly busy: boolean } {
  const client = useClient();
  const { message } = App.useApp();
  const t = useT();
  const [busy, setBusy] = useState(false);
  const run = async (request: ExportRequest<T>): Promise<void> => {
    setBusy(true);
    try {
      let { rows } = request;
      if (rows === undefined) {
        const { path, query, read } = request.list;
        const all = await readAll(
          async (cursor) =>
            listOf(await client.request('GET', `${path}${queryOf({ ...query, pageSize: PAGE, cursor })}`), read),
          MOST_ROWS,
        );
        ({ rows } = all);
        if (all.truncated) void message.warning(t('table.exportCut', { limit: MOST_ROWS }));
      }
      const columns = request.columns.filter((column) => column.text !== undefined);
      const cells = rows.map((row) =>
        Object.fromEntries(columns.map((column) => [column.key, column.text?.(row) ?? ''])),
      );
      downloadCsv(`${request.name}.csv`, csvOf(columns, cells));
    } catch (error) {
      void message.error(error instanceof Error ? error.message : t('list.exportError'));
    } finally {
      setBusy(false);
    }
  };
  return { run, busy };
}
