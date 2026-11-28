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
import { fileUnreadable } from './errors.ts';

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

const SAVE_AS = 'Save the file again as CSV UTF-8 or XLSX.';

/** The divider of the header: the one that it has more of outside quotes. */
function dividerOf(text: string): ',' | ';' {
  let quoted = false;
  let commas = 0;
  let semicolons = 0;
  for (const character of text) {
    if (character === '"') quoted = !quoted;
    else if (quoted) continue;
    else if (character === '\n') break;
    else if (character === ',') commas += 1;
    else if (character === ';') semicolons += 1;
  }
  return semicolons > commas ? ';' : ',';
}

/** The text of a file, which is UTF-8, with or without the mark. */
function decode(file: Uint8Array): string {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(file);
    // A file of another encoding of Unicode may decode, and then holds the character of code zero.
    if (text.includes('\u0000')) throw new Error('not UTF-8');
    return text;
  } catch {
    throw fileUnreadable('The file is not text in UTF-8.', SAVE_AS);
  }
}

/** The rows of a CSV (RFC 4180), divided by commas or semicolons. Every line is a row, so their numbers are those of a spreadsheet. */
export function parseCsv(file: Uint8Array): string[][] {
  const text = decode(file);
  const divider = dividerOf(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let current = '';
  let quoted = false;
  for (let at = 0; at < text.length; at += 1) {
    const character = text[at] ?? '';
    if (quoted) {
      if (character !== '"') current += character;
      else if (text[at + 1] === '"') {
        current += '"';
        at += 1;
      } else quoted = false;
    } else if (character === '"' && current === '') quoted = true;
    else if (character === divider) {
      row.push(current);
      current = '';
    } else if (character === '\n' || (character === '\r' && text[at + 1] === '\n')) {
      if (character === '\r') at += 1;
      row.push(current);
      rows.push(row);
      row = [];
      current = '';
    } else current += character;
  }
  if (quoted) throw fileUnreadable('A quoted cell of the file has no end.', SAVE_AS);
  if (current !== '' || row.length > 0) rows.push([...row, current]);
  return rows;
}
