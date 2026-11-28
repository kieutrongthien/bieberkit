/**
 * BieberKit
 *
 * @file        packages/transfer/src/adapters/xlsx/xlsx-task.ts
 * @description The task of a thread that writes or reads one XLSX file: the only place that imports the spreadsheet libraries (Q-09).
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

import { zipSync } from 'fflate';
import type * as Reader from 'read-excel-file/universal';
import type { Cell, SheetData } from 'write-excel-file/node';
import type { XlsxValue } from '../../contract.ts';
import type { SheetCell } from './cells.ts';
import { unpack } from './unpack.ts';

export interface WriteTask {
  readonly kind: 'write';
  readonly sheet: string;
  readonly headers: readonly string[];
  readonly rows: readonly (readonly SheetCell[])[];
}

export interface ReadTask {
  readonly kind: 'read';
  readonly file: Uint8Array;
  readonly maxUnpackedBytes: number;
  /** The package that reads XLSX. The project installs it (ADR 0045). */
  readonly reader: string;
}

export type TaskResult =
  | { readonly ok: true; readonly file: Uint8Array }
  | { readonly ok: true; readonly rows: XlsxValue[][] }
  | { readonly ok: false; readonly refusal: 'unreadable' | 'tooLarge' | 'unavailable' };

const WIDTH = { least: 10, most: 60 };

/** The cells are made here, because the type of a cell is a constructor, which cannot be sent to a thread. */
function cellOf(cell: SheetCell): Cell {
  if (cell === null) return null;
  if (typeof cell === 'string') return { type: String, value: cell };
  if (typeof cell === 'boolean') return { type: Boolean, value: cell };
  if ('time' in cell) return { type: Date, value: new Date(cell.time), format: cell.format };
  return { type: Number, value: cell.number, ...(cell.format === undefined ? {} : { format: cell.format }) };
}

/** As wide as the header and the first rows ask for, within bounds. */
function widthsOf(task: WriteTask): { width: number }[] {
  const sample = task.rows.slice(0, 100);
  return task.headers.map((header, column) => {
    let widest = header.length;
    for (const row of sample) {
      const cell = row[column];
      if (typeof cell === 'string') widest = Math.max(widest, cell.length);
      else if (typeof cell === 'object' && cell !== null && 'format' in cell)
        widest = Math.max(widest, cell.format?.length ?? 0);
    }
    return { width: Math.min(WIDTH.most, Math.max(WIDTH.least, widest + 2)) };
  });
}

async function write(task: WriteTask): Promise<TaskResult> {
  const { default: writeXlsxFile } = await import('write-excel-file/node');
  const header: Cell[] = task.headers.map((value) => ({ type: String, value, fontWeight: 'bold' }));
  const data: SheetData = [header, ...task.rows.map((row) => row.map(cellOf))];
  const buffer = await writeXlsxFile(data, {
    sheet: task.sheet,
    columns: widthsOf(task),
    stickyRowsCount: 1,
  }).toBuffer();
  return { ok: true, file: new Uint8Array(buffer) };
}

const isMissing = (error: unknown, name: string): boolean =>
  error instanceof Error &&
  'code' in error &&
  error.code === 'ERR_MODULE_NOT_FOUND' &&
  error.message.includes(`'${name}'`);

async function read(task: ReadTask): Promise<TaskResult> {
  let library: typeof Reader;
  try {
    // The build of the library that works in one thread, so that the limit of this thread holds for all of it.
    library = await import(`${task.reader}/universal`);
  } catch (error) {
    if (isMissing(error, task.reader)) return { ok: false, refusal: 'unavailable' };
    throw error;
  }
  const unpacked = unpack(task.file, task.maxUnpackedBytes);
  if (!unpacked.ok) return unpacked;
  // Packed again as it was checked, so that what the library reads is what was checked, however the file that came in was made.
  const checked = zipSync(Object.fromEntries(unpacked.parts), { level: 0 });
  try {
    const rows = await library.readSheet(checked, 1, { trim: false });
    return { ok: true, rows };
  } catch {
    // What the library says may hold a value of the file, so it goes no further.
    return { ok: false, refusal: 'unreadable' };
  }
}

export default function run(task: WriteTask | ReadTask): Promise<TaskResult> {
  return task.kind === 'write' ? write(task) : read(task);
}
