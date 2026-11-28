/**
 * BieberKit
 *
 * @file        packages/transfer/src/import-file.ts
 * @description The rows of a file that came in, with its limits, and the file of the rows that failed (IO-02, IO-04, S-01).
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

import { createHash, randomUUID } from 'node:crypto';
import type { Storage } from '@bieberkit/storage';
import type { XlsxCodec, XlsxValue } from './contract.ts';
import { csvFile, parseCsv } from './csv.ts';
import { fileTooLarge, fileUnreadable, tooManyRows } from './errors.ts';

export const DEFAULT_MAX_FILE_BYTES: number = 10 * 1024 * 1024;
export const MAX_COLUMNS: number = 200;
const MAX_CELL = 32_767;

export type FileFormat = 'csv' | 'xlsx';

export const CONTENT_TYPES: Readonly<Record<FileFormat, string>> = {
  csv: 'text/csv',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export const sha256Of = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

/** A name that cannot be guessed, in a folder of its own. */
export const newPath = (name: string): string => `transfers/${randomUUID()}/${name}`;

/** The text of a cell as a person reads it. */
export function display(cell: XlsxValue): string {
  if (cell === null) return '';
  return cell instanceof Date ? cell.toISOString() : String(cell);
}

export interface FileRow {
  /** The line that a spreadsheet shows: the header is 1. */
  readonly number: number;
  readonly cells: readonly XlsxValue[];
}

export interface FileTable {
  readonly headers: readonly string[];
  /** The rows below the header that hold anything. */
  readonly rows: readonly FileRow[];
}

export async function tableOf(
  bytes: Uint8Array,
  format: FileFormat,
  options: { readonly xlsx: XlsxCodec; readonly maxFileBytes: number; readonly maxRows: number },
): Promise<FileTable> {
  if (bytes.byteLength > options.maxFileBytes) throw fileTooLarge('The file is larger than the limit.');
  const lines: readonly (readonly XlsxValue[])[] =
    format === 'xlsx'
      ? (await options.xlsx.read(bytes, { maxFileBytes: options.maxFileBytes, maxRows: options.maxRows })).rows
      : parseCsv(bytes);
  const [first, ...below] = lines;
  if (first === undefined || first.every((cell) => display(cell).trim() === ''))
    throw fileUnreadable('The file has no line of headers.');
  const rows = below
    .map((cells, at) => ({ number: at + 2, cells }))
    .filter((row) => row.cells.some((cell) => display(cell).trim() !== ''));
  if (rows.length > options.maxRows) throw tooManyRows(options.maxRows);
  for (const line of lines) {
    if (line.length > MAX_COLUMNS) throw fileUnreadable(`The file has more than ${String(MAX_COLUMNS)} columns.`);
    if (line.some((cell) => typeof cell === 'string' && cell.length > MAX_CELL))
      throw fileUnreadable(`A cell has more than ${String(MAX_CELL)} characters.`);
  }
  return { headers: first.map(display), rows };
}

const ERROR_HEADER: Readonly<Record<string, string>> = { en: 'Error', vi: 'Lỗi', zh: '错误' };

/** The rows that failed as they were, with a column of why, in the format that was sent. */
export async function failedRows(
  table: FileTable,
  reasons: ReadonlyMap<number, string>,
  format: FileFormat,
  options: { readonly xlsx: XlsxCodec; readonly language: string | null | undefined },
): Promise<string | Uint8Array> {
  const headers = [...table.headers, ERROR_HEADER[options.language ?? 'en'] ?? 'Error'];
  const rows = table.rows
    .filter((row) => reasons.has(row.number))
    .map((row) => [...table.headers.map((_header, at) => row.cells[at] ?? null), reasons.get(row.number) ?? '']);
  if (format === 'csv') return csvFile(headers, rows);
  return options.xlsx.write({
    sheet: 'Errors',
    columns: headers.map((label) => ({ label, kind: 'text' })),
    rows,
  });
}

export async function putPrivate(storage: Storage, path: string, body: string | Uint8Array): Promise<void> {
  // The file of the failed rows holds every cell of those rows, so it may be larger than the file that came in.
  await storage.put(path, body, { visibility: 'private', maxBytes: 64 * 1024 * 1024 });
}
