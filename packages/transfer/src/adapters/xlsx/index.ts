/**
 * BieberKit
 *
 * @file        packages/transfer/src/adapters/xlsx/index.ts
 * @description XLSX for the exports and imports, written and read on a thread of the worker, with its limits (IO-01, IO-04, S-01, Q-09).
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

import type { WorkerPool } from '@bieberkit/queue';
import type { XlsxCodec, XlsxLimits, XlsxValue } from '../../contract.ts';
import { cellTooLong, fileTooLarge, fileUnreadable, tooManyRows, xlsxUnavailable } from '../../errors.ts';
import { MAX_CELL, sheetCell, textCell } from './cells.ts';
import type { SheetCell } from './cells.ts';
import type { ReadTask, TaskResult, WriteTask } from './xlsx-task.ts';

export type { XlsxCodec, XlsxLimits, XlsxSheet, XlsxValue } from '../../contract.ts';

const MAX_COLUMNS = 200;
const UNPACKED_TIMES = 10;
/** The rows of a sheet of a spreadsheet, without the header. */
const SHEET_ROWS = 1_048_575;
const SHEET_NAME = 31;
const TIMEOUT_MS = 120_000;

export interface XlsxOptions {
  /** The threads that do the work, so that a large file blocks nothing else. The caller closes the pool. */
  readonly pool: WorkerPool;
  /** The package that reads XLSX. Defaults to `read-excel-file`, which the project installs. */
  readonly reader?: string;
}

// The source runs from TypeScript, and the build from the file that stands next to this one.
const TASK = new URL(import.meta.url.endsWith('.ts') ? './xlsx-task.ts' : './xlsx-task.js', import.meta.url);

const sheetName = (name: string): string =>
  name
    .replaceAll(/[[\]:*?/\\"'<>&]/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .slice(0, SHEET_NAME)
    .trim() || 'Data';

const tooLong = (cell: SheetCell, most: number): boolean => typeof cell === 'string' && cell.length > most;

function checkSize(rows: readonly (readonly XlsxValue[])[], limits: XlsxLimits): void {
  if (rows.length - 1 > limits.maxRows) throw tooManyRows(limits.maxRows);
  const columns = limits.maxColumns ?? MAX_COLUMNS;
  const length = limits.maxCellLength ?? MAX_CELL;
  for (const row of rows) {
    if (row.length > columns)
      throw fileUnreadable(
        `The file has more than ${String(columns)} columns.`,
        'Remove the columns that you do not need.',
      );
    if (row.some((value) => typeof value === 'string' && value.length > length))
      throw fileUnreadable(`A cell has more than ${String(length)} characters.`, 'Shorten the cell.');
  }
}

export function createXlsx(options: XlsxOptions): XlsxCodec {
  /** A task that asks for more memory or time than a thread has ends that thread, and nothing else. Trying again would not help. */
  async function run(task: WriteTask | ReadTask, tooLarge: () => Error): Promise<TaskResult> {
    try {
      return await options.pool.run<TaskResult>(TASK, task, { timeoutMs: TIMEOUT_MS });
    } catch (error) {
      const code: unknown = typeof error === 'object' && error !== null ? Reflect.get(error, 'code') : undefined;
      if (code === 'QUEUE_TASK_CRASHED' || code === 'QUEUE_TASK_TIMEOUT') throw tooLarge();
      throw error;
    }
  }

  return {
    async write(sheet) {
      if (sheet.rows.length > SHEET_ROWS) throw tooManyRows(SHEET_ROWS);
      const headers = sheet.columns.map((column) => textCell(column.label));
      const rows = sheet.rows.map((row) =>
        sheet.columns.map((column, at) => {
          const cell = sheetCell(row[at], column.kind);
          // Never cut: a person must not lose a part of a value without knowing it.
          if (tooLong(cell, MAX_CELL)) throw cellTooLong(MAX_CELL);
          return cell;
        }),
      );
      const result = await run({ kind: 'write', sheet: sheetName(sheet.sheet), headers, rows }, () =>
        fileTooLarge('There is too much to write as XLSX.', 'Export as CSV, or narrow the filters.'),
      );
      if (result.ok && 'file' in result) return result.file;
      throw new Error('The thread wrote no file.');
    },
    async read(file, limits) {
      if (file.byteLength > limits.maxFileBytes)
        throw fileTooLarge(`The file is larger than ${String(limits.maxFileBytes)} bytes.`);
      const result = await run(
        {
          kind: 'read',
          file,
          maxUnpackedBytes: limits.maxFileBytes * UNPACKED_TIMES,
          reader: options.reader ?? 'read-excel-file',
        },
        () => fileTooLarge('The file is too large to read.'),
      );
      if (!result.ok) {
        if (result.refusal === 'unavailable') throw xlsxUnavailable(options.reader ?? 'read-excel-file');
        if (result.refusal === 'tooLarge') throw fileTooLarge('The file unpacks to more than it may.');
        throw fileUnreadable('This file cannot be read as XLSX.');
      }
      if (!('rows' in result)) throw new Error('The thread read no rows.');
      checkSize(result.rows, limits);
      return { rows: result.rows };
    },
  };
}
