/**
 * BieberKit
 *
 * @file        packages/transfer/src/values.ts
 * @description The value of a cell of a file that comes in, by the kind of its column. What could be read two ways is refused (IO-02).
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

import type { ColumnKind, XlsxValue } from './contract.ts';

/** The value of a cell, nothing when it is empty, or how to write it. */
export type CellValue = { readonly value?: string | number | boolean } | { readonly problem: string };

/** The text without the quote mark that an export puts before a formula (IO-04). */
export const textCellOf = (text: string): string => (/^'[=+\-@\t\r]/.test(text) ? text.slice(1) : text);

const INTEGER = /^-?\d+$/;
const DECIMAL = /^-?\d+(\.\d+)?$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const INSTANT = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const TRUE = new Set(['true', '1', 'yes']);
const FALSE = new Set(['false', '0', 'no']);

const HOW: Readonly<Record<'integer' | 'decimal' | 'boolean' | 'date' | 'dateTime', string>> = {
  integer: 'Write a whole number with digits only, such as 42.',
  decimal: 'Write a number with a point, such as 1234.50.',
  boolean: 'Write true or false, yes or no, 1 or 0.',
  date: 'Write a date as YYYY-MM-DD, such as 2026-03-09.',
  dateTime: 'Write a date and time as 2026-03-09T08:30:00+07:00, with its offset.',
};

/** Whether the day is one of the calendar: `2026-02-30` is not. */
function isDay(text: string): boolean {
  const found = DATE.exec(text);
  if (found === null) return false;
  const date = new Date(`${text}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

function fromText(kind: ColumnKind, text: string): CellValue {
  if (kind === 'text' || kind === 'choice') return { value: textCellOf(text) };
  const trimmed = text.trim();
  const refused = { problem: HOW[kind] };
  if (kind === 'integer') {
    const value = Number(trimmed);
    return INTEGER.test(trimmed) && Number.isSafeInteger(value) ? { value } : refused;
  }
  if (kind === 'decimal') return DECIMAL.test(trimmed) ? { value: trimmed } : refused;
  if (kind === 'boolean') {
    const word = trimmed.toLowerCase();
    return TRUE.has(word) ? { value: true } : FALSE.has(word) ? { value: false } : refused;
  }
  if (kind === 'date') return isDay(trimmed) ? { value: trimmed } : refused;
  const found = INSTANT.exec(trimmed);
  if (found === null || !isDay(found[1] ?? '') || Number.isNaN(Date.parse(trimmed))) return refused;
  // An instant is taken in UTC (the schema of a `dateTime` asks for a `Z`).
  return { value: new Date(trimmed).toISOString() };
}

export function valueOf(kind: ColumnKind, cell: XlsxValue): CellValue {
  if (cell === null) return {};
  if (typeof cell === 'string') return cell.trim() === '' ? {} : fromText(kind, cell);
  if (cell instanceof Date) {
    const instant = cell.toISOString();
    return fromText(kind, kind === 'date' ? instant.slice(0, 10) : instant);
  }
  if (typeof cell === 'boolean') return kind === 'boolean' ? { value: cell } : fromText(kind, String(cell));
  // A number of a sheet: a switch of LibreOffice is 1 or 0, and a date that lost its format is a number that means nothing here.
  return fromText(kind, String(cell));
}
