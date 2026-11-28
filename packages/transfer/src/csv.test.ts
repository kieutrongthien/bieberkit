/**
 * BieberKit
 *
 * @file        packages/transfer/src/csv.test.ts
 * @description Tests of the CSV that an export writes (IO-04).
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

import { describe, expect, it } from 'vitest';
import { csvFile } from './csv.ts';

const lines = (headers: readonly string[], rows: readonly (readonly unknown[])[]): string[] =>
  csvFile(headers, rows).split('\r\n');

describe('IO-04 a CSV file', () => {
  it('IO-04 starts with a byte order mark, and has a line of headers and a line for each row', () => {
    expect(
      csvFile(
        ['Name', 'Note'],
        [
          ['Lê Thu Hà', 'a, "b"'],
          ['张伟', 'x\ny'],
        ],
      ),
    ).toBe('﻿Name,Note\r\nLê Thu Hà,"a, ""b"""\r\n张伟,"x\ny"\r\n');
  });

  it('IO-04 escapes a text that a spreadsheet would run as a formula, also in a header and in a list', () => {
    for (const value of ['=1+1', '+1', '-1', '@A1', '\tx', '\rx']) expect(lines(['v'], [[value]])[1]).toContain("'");
    expect(csvFile(['=h'], [])).toBe("﻿'=h\r\n");
    expect(lines(['v'], [[['=a', 'b']]])[1]).toBe('"\'=a, b"');
  });

  it('IO-04 writes numbers and truth values as they are, money with its currency, an instant in ISO, and nothing for nothing', () => {
    const cells = [
      -5,
      2n,
      true,
      { amount: '1.50', currency: 'USD' },
      new Date('2026-01-02T03:04:05.000Z'),
      null,
      undefined,
    ];
    expect(
      lines(
        cells.map(() => 'c'),
        [cells],
      )[1],
    ).toBe('-5,2,true,1.50 USD,2026-01-02T03:04:05.000Z,,');
    expect(lines(['v'], [[{ a: 1 }]])[1]).toBe('"{""a"":1}"');
  });

  it('IO-04 escapes a value that only looks like money, such as one of a JSON field', () => {
    const looks = (amount: unknown, currency = 'USD') => lines(['v'], [[{ amount, currency }]])[1];
    expect(looks('=HYPERLINK("https://evil.example","x")')).toBe(
      '"\'=HYPERLINK(""https://evil.example"",""x"") USD"',
    );
    expect(looks('@SUM(A1)')).toBe("'@SUM(A1) USD");
    expect(looks('-1+1')).toBe("'-1+1 USD");
    // An amount below zero is a number, and stays as it is.
    expect(looks('-5.00')).toBe('-5.00 USD');
    expect(looks(-5)).toBe('-5 USD');
  });

  it('IO-04 leaves out the character that no text file holds', () => {
    expect(csvFile(['v'], [['a\u0000b']])).toBe('﻿v\r\nab\r\n');
    // Left out first, so that it hides nothing from the escaping.
    expect(lines(['v'], [['\u0000=1+1']])[1]).toBe("'=1+1");
    expect(lines(['v'], [[['\u0000@a']]])[1]).toBe("'@a");
  });
});
