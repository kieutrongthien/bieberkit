/**
 * BieberKit
 *
 * @file        packages/transfer/src/adapters/xlsx/cells.ts
 * @description What a value becomes in a cell of XLSX: a number, a switch, a date or an escaped text (IO-01, IO-04).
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

import { safe, textOf } from '../../cells.ts';
import type { ColumnKind } from '../../contract.ts';

/** A cell as it goes to the thread that writes the file: plain data, with the format of a number or a date. */
export type SheetCell =
  | null
  | string
  | boolean
  | { readonly number: number; readonly format?: string }
  | { readonly time: number; readonly format: string };

export const MAX_CELL = 32_767;

const DATE_FORMAT = 'yyyy-mm-dd';
const TIME_FORMAT = 'yyyy-mm-dd hh:mm:ss';
/** A spreadsheet counts a day that never was, 1900-02-29, so that no earlier date is kept right. */
const FIRST_DATE = Date.UTC(1900, 2, 1);
/** More digits than this do not fit the number of a spreadsheet. */
const MAX_DIGITS = 15;
const DECIMAL = /^-?(?:0|[1-9]\d*)(?:\.(\d+))?$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

/** The characters that no XML holds, with half of a pair of surrogates. */
// oxlint-disable-next-line no-control-regex
const NOT_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF￾￿]/gu;

/** A text as a cell holds it. Escaped after what no XML holds is left out, so that nothing hides the start of a formula. */
export const textCell = (text: string): string => safe(text.replace(NOT_XML, ''));

function numberCell(text: string): SheetCell | undefined {
  const found = DECIMAL.exec(text);
  if (found === null || text.replaceAll(/[-.]/g, '').replace(/^0+/, '').length > MAX_DIGITS) return undefined;
  const decimals = found[1]?.length ?? 0;
  return { number: Number(text), ...(decimals === 0 ? {} : { format: `0.${'0'.repeat(decimals)}` }) };
}

function dateCell(time: number, kind: ColumnKind): SheetCell | undefined {
  if (Number.isNaN(time) || time < FIRST_DATE) return undefined;
  return { time, format: kind === 'date' ? DATE_FORMAT : TIME_FORMAT };
}

function typed(text: string, kind: ColumnKind): SheetCell | undefined {
  if (kind === 'integer' || kind === 'decimal') return numberCell(text);
  if (kind === 'date' && DAY.test(text)) return dateCell(Date.parse(text), kind);
  if ((kind === 'date' || kind === 'dateTime') && INSTANT.test(text)) return dateCell(Date.parse(text), kind);
  return undefined;
}

/** A number, a switch and a date stay what they are where the spreadsheet keeps them whole. Anything else is its text. */
export function sheetCell(value: unknown, kind: ColumnKind): SheetCell {
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return { number: value };
  if (value instanceof Date)
    return dateCell(value.getTime(), kind) ?? (Number.isNaN(value.getTime()) ? null : value.toISOString());
  if (typeof value === 'string') return typed(value, kind) ?? textCell(value);
  // Money, a list and a record are written as in CSV, which escapes them.
  return textCell(textOf(value));
}
