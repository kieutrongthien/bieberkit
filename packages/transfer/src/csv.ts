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

import { textOf } from './cells.ts';

function cell(value: unknown): string {
  // A value that is no string, such as a record of JSON, may hold the character that no text file holds.
  const text = textOf(value).replaceAll('\u0000', '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const line = (values: readonly unknown[]): string => `${values.map(cell).join(',')}\r\n`;

/** The whole file: the byte order mark makes a spreadsheet read it as UTF-8, so that every language stays whole. */
export function csvFile(headers: readonly string[], rows: readonly (readonly unknown[])[]): string {
  return `﻿${[line(headers), ...rows.map(line)].join('')}`;
}
