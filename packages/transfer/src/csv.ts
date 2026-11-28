/**
 * BieberKit
 *
 * @file        packages/transfer/src/csv.ts
 * @description Writes the CSV of an export: RFC 4180 with a byte order mark, and no cell that a spreadsheet would run (IO-04).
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

/** A text that begins like this is run as a formula by a spreadsheet. */
const FORMULA = /^[=+\-@\t\r]/;

const isMoney = (value: object): value is { amount: unknown; currency: string } =>
  'amount' in value && 'currency' in value && typeof value.currency === 'string';

const safe = (text: string): string => (FORMULA.test(text) ? `'${text}` : text);

/** The text of a value. A number is written as it is, so that `-5` stays a number; a text is escaped. */
function textOf(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return safe(value);
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return safe(value.map((item) => String(item)).join(', '));
  if (typeof value === 'object' && isMoney(value)) return `${String(value.amount)} ${value.currency}`;
  return typeof value === 'object' ? JSON.stringify(value) : '';
}

function cell(value: unknown): string {
  // No text file holds the character of code zero.
  const text = textOf(value).replaceAll('\u0000', '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const line = (values: readonly unknown[]): string => `${values.map(cell).join(',')}\r\n`;

/** The whole file: the byte order mark makes a spreadsheet read it as UTF-8, so that every language stays whole. */
export function csvFile(headers: readonly string[], rows: readonly (readonly unknown[])[]): string {
  return `﻿${[line(headers), ...rows.map(line)].join('')}`;
}
