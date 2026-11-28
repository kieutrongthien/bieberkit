/**
 * BieberKit
 *
 * @file        packages/transfer/src/read.test.ts
 * @description Tests of what an import reads: a CSV of anyone, the value of a cell by the kind of its column, and the columns that a header suggests (IO-02, IO-04).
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
import { csvFile, parseCsv } from './csv.ts';
import { textCellOf, valueOf } from './values.ts';
import { suggestMapping } from './mapping.ts';

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const rows = (text: string): readonly (readonly string[])[] => parseCsv(bytes(text));
const codeOf = (run: () => unknown): unknown => {
  try {
    run();
    return 'read';
  } catch (error) {
    return Reflect.get(Object(error), 'code');
  }
};

describe('IO-02 reading a CSV', () => {
  it('IO-02 reads quotes, a cell of several lines, and a file with or without the mark', () => {
    expect(rows('﻿name,note\r\n"A, ""B""","x\r\ny"\r\nC,\n')).toEqual([
      ['name', 'note'],
      ['A, "B"', 'x\r\ny'],
      ['C', ''],
    ]);
    expect(rows('name\nLê Thu Hà')).toEqual([['name'], ['Lê Thu Hà']]);
  });

  it('IO-02 takes semicolons when the header is divided by them', () => {
    expect(rows('name;price\r\n"a;b";1,5\r\n')).toEqual([
      ['name', 'price'],
      ['a;b', '1,5'],
    ]);
    // A semicolon inside a quoted header does not decide.
    expect(rows('"a;b",c\n1,2')).toEqual([
      ['a;b', 'c'],
      ['1', '2'],
    ]);
  });

  it('IO-02 keeps an empty line as a row of one empty cell, so that the numbers of the rows stay those of a spreadsheet', () => {
    expect(rows('a\n\nb\n')).toEqual([['a'], [''], ['b']]);
    expect(rows('')).toEqual([]);
  });

  it('IO-02 refuses another encoding, and a quote that never closes', () => {
    expect(codeOf(() => parseCsv(new Uint8Array([0x61, 0x0a, 0xe9, 0xff])))).toBe('TRANSFER_FILE_UNREADABLE');
    expect(codeOf(() => parseCsv(new Uint8Array([0xff, 0xfe, 0x61, 0x00])))).toBe('TRANSFER_FILE_UNREADABLE');
    expect(codeOf(() => rows('a\n"open'))).toBe('TRANSFER_FILE_UNREADABLE');
  });

  it('IO-04 reads back what the export writes', () => {
    const written = csvFile(
      ['name', 'note'],
      [
        ['=1+1', 'a, "b"\nc'],
        ['Hà', ''],
      ],
    );
    expect(rows(written).map((row) => row.map(textCellOf))).toEqual([
      ['name', 'note'],
      ['=1+1', 'a, "b"\nc'],
      ['Hà', ''],
    ]);
    expect(textCellOf("'quoted")).toBe("'quoted");
  });
});

describe('IO-02 the value of a cell', () => {
  it('IO-02 reads each kind from the text of a cell, and an empty cell is no value', () => {
    expect(valueOf('text', "'=sum")).toEqual({ value: '=sum' });
    expect(valueOf('integer', ' 42 ')).toEqual({ value: 42 });
    expect(valueOf('integer', '-7')).toEqual({ value: -7 });
    expect(valueOf('decimal', '10.50')).toEqual({ value: '10.50' });
    for (const [text, value] of [
      ['TRUE', true],
      ['1', true],
      ['yes', true],
      ['false', false],
      ['0', false],
      ['No', false],
    ])
      expect(valueOf('boolean', String(text)), `of ${String(text)}`).toEqual({ value });
    expect(valueOf('date', '2026-03-09')).toEqual({ value: '2026-03-09' });
    // The entity takes an instant in UTC, so the offset that the file has is applied.
    expect(valueOf('dateTime', '2026-03-09T08:30:00+07:00')).toEqual({ value: '2026-03-09T01:30:00.000Z' });
    expect(valueOf('dateTime', '2026-03-09T08:30Z')).toEqual({ value: '2026-03-09T08:30:00.000Z' });
    expect(valueOf('choice', 'gold')).toEqual({ value: 'gold' });
    for (const kind of ['text', 'integer', 'boolean', 'date'] as const) expect(valueOf(kind, '')).toEqual({});
    expect(valueOf('integer', '  ')).toEqual({});
  });

  it('IO-02 says how to write a value that could be read two ways, or not at all', () => {
    for (const [kind, text] of [
      ['date', '03/04/2026'],
      ['date', '2026-02-30'],
      ['dateTime', '2026-03-09 08:30'],
      ['dateTime', '2026-03-09T08:30:00'],
      ['decimal', '1,5'],
      ['decimal', '1.000,00'],
      ['integer', '1.5'],
      ['integer', '9007199254740993'],
      ['boolean', 'maybe'],
    ] as const)
      expect(valueOf(kind, text), `${kind} of ${text}`).toEqual({ problem: expect.any(String) });
  });

  it('IO-02 reads the values of a sheet: numbers, switches and dates', () => {
    expect(valueOf('integer', 31)).toEqual({ value: 31 });
    expect(valueOf('decimal', 10.5)).toEqual({ value: '10.5' });
    expect(valueOf('text', 123)).toEqual({ value: '123' });
    expect(valueOf('boolean', 1)).toEqual({ value: true });
    expect(valueOf('boolean', 0)).toEqual({ value: false });
    expect(valueOf('date', new Date('2026-03-09T00:00:00.000Z'))).toEqual({ value: '2026-03-09' });
    expect(valueOf('dateTime', new Date('2026-03-09T08:30:00.000Z'))).toEqual({ value: '2026-03-09T08:30:00.000Z' });
    expect(valueOf('text', null)).toEqual({});
    expect(valueOf('date', 46_000)).toEqual({ problem: expect.any(String) });
  });
});

describe('IO-02 the suggested columns', () => {
  const columns = [
    { key: 'name', label: { en: 'Name', vi: 'Tên', zh: '姓名' }, kind: 'text' as const },
    { key: 'email', label: { en: 'Email' }, kind: 'text' as const },
    { key: 'createdAt', label: { en: 'Added' }, kind: 'dateTime' as const },
  ];

  it('IO-02 matches a header by the key or a label of any language, each column and header once', () => {
    expect(suggestMapping(columns, ['Tên', ' EMAIL ', 'other'])).toEqual({ name: 0, email: 1 });
    expect(suggestMapping(columns, ['NAME', 'Name', '姓名', 'createdat'])).toEqual({ name: 0, createdAt: 3 });
    expect(suggestMapping(columns, ['constructor', '__proto__', ''])).toEqual({});
  });
});
