/**
 * BieberKit
 *
 * @file        packages/transfer/src/adapters/xlsx/xlsx.test.ts
 * @description Tests of the XLSX adapter: what it writes, what it reads, and the files that it refuses (IO-01, IO-04, S-01, Q-09).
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

import { readFileSync } from 'node:fs';
import { createWorkerPool } from '@bieberkit/queue';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { afterAll, describe, expect, it } from 'vitest';
import { createXlsx } from './index.ts';

const pool = createWorkerPool({ size: 1, maxHeapMb: 512 });
const xlsx = createXlsx({ pool });
const limits = { maxFileBytes: 1_000_000, maxRows: 100 };
afterAll(() => pool.close());

const text = (label: string) => ({ label, kind: 'text' as const });
const one = (rows: readonly (readonly unknown[])[], columns = [text('Value')]) =>
  xlsx.write({ sheet: 'People', columns, rows });
const parts = (file: Uint8Array) => unzipSync(file);
const xml = (file: Uint8Array) =>
  Object.values(parts(file))
    .map((part) => strFromU8(part))
    .join('\n');
const codeOf = (error: unknown): string => {
  const found: unknown = typeof error === 'object' && error !== null ? Reflect.get(error, 'code') : undefined;
  return typeof found === 'string' ? found : String(error);
};
const code = (run: Promise<unknown>) => run.then(() => 'done', codeOf);

/** The same file with one part replaced. */
const withPart = (file: Uint8Array, name: string, change: (xml: string) => string) => {
  const entries = parts(file);
  const found = entries[name];
  if (found === undefined) throw new Error(`There is no part ${name}.`);
  return zipSync({ ...entries, [name]: strToU8(change(strFromU8(found))) });
};

/** Writes another unpacked size into the directory of a zip, for its first entry. */
const lie = (file: Uint8Array, size: number) => {
  const copy = Uint8Array.from(file);
  const view = new DataView(copy.buffer);
  for (let at = 0; at < copy.length - 4; at += 1)
    if (view.getUint32(at, true) === 0x02014b50) {
      view.setUint32(at + 24, size, true);
      return copy;
    }
  throw new Error('The file has no directory.');
};

/** A zip whose directory names the bytes of its first part many times, and says that each unpacks to nothing. */
const repeatFirstEntry = (file: Uint8Array, times: number) => {
  const view = new DataView(file.buffer, file.byteOffset, file.length);
  const end = file.length - 22;
  const start = view.getUint32(end + 16, true);
  const entry = file.slice(start, start + view.getUint32(end + 12, true));
  new DataView(entry.buffer).setUint32(24, 0, true);
  const tail = file.slice(end);
  const tailView = new DataView(tail.buffer);
  tailView.setUint16(8, times, true);
  tailView.setUint16(10, times, true);
  tailView.setUint32(12, entry.length * times, true);
  return Buffer.concat([file.slice(0, start), ...Array.from({ length: times }, () => entry), tail]);
};

describe('writing XLSX', () => {
  it('IO-01 IO-04 gives back the headers and the values, in any language, on a thread of the pool', async () => {
    const before = pool.stats().completed;
    const file = await xlsx.write({
      sheet: 'People',
      columns: [
        text('Name'),
        { label: 'Age', kind: 'integer' },
        { label: 'Active', kind: 'boolean' },
        { label: 'Joined', kind: 'date' },
        { label: 'Seen', kind: 'dateTime' },
      ],
      rows: [
        ['Nguyễn Ánh & <王小明> "q"\nsecond line', 31, true, '2026-03-09', '2026-03-09T08:30:00.000Z'],
        [null, undefined, false, null, new Date('2026-01-02T03:04:05.000Z')],
      ],
    });
    expect(pool.stats().completed).toBe(before + 1);
    const { rows } = await xlsx.read(file, limits);
    expect(rows).toEqual([
      ['Name', 'Age', 'Active', 'Joined', 'Seen'],
      [
        'Nguyễn Ánh & <王小明> "q"\nsecond line',
        31,
        true,
        new Date('2026-03-09T00:00:00.000Z'),
        new Date('2026-03-09T08:30:00.000Z'),
      ],
      [null, null, false, null, new Date('2026-01-02T03:04:05.000Z')],
    ]);
  });

  it('IO-04 escapes a text that a spreadsheet would run, and writes no formula', async () => {
    const dangerous = ['=1+1', '+1', '-1+1', '@SUM(A1)', '\t=1', '\r=1'];
    const file = await xlsx.write({
      sheet: 'People',
      columns: [text('=header'), { label: 'Balance', kind: 'integer' }],
      rows: dangerous.map((value) => [value, -5]),
    });
    expect(xml(file)).not.toMatch(/<f[ >/]/);
    const { rows } = await xlsx.read(file, limits);
    expect(rows[0]?.[0]).toBe("'=header");
    for (const row of rows.slice(1)) {
      expect(String(row[0]), `the cell ${JSON.stringify(row[0])}`).toMatch(/^'/);
      expect(row[1]).toBe(-5);
    }
  });

  it('IO-01 writes a number only where the spreadsheet keeps every digit of it', async () => {
    const file = await xlsx.write({
      sheet: 'Money',
      columns: [
        { label: 'Price', kind: 'decimal' },
        { label: 'Total', kind: 'text' },
      ],
      rows: [
        ['10.50', { amount: '12.00', currency: 'EUR' }],
        ['12345678901234567.89', ['a', 'b']],
        ['0012', '0012'],
      ],
    });
    const { rows } = await xlsx.read(file, limits);
    expect(rows.slice(1)).toEqual([
      [10.5, '12.00 EUR'],
      ['12345678901234567.89', 'a, b'],
      ['0012', '0012'],
    ]);
    expect(xml(file)).toContain('0.00');
  });

  it('IO-01 drops the characters that no XML may hold, so that the file opens', async () => {
    const { rows } = await xlsx.read(await one([['a\u0000b\u0001c\u000Bd￾e\uD800f 🙂']]), limits);
    expect(rows[1]).toEqual(['abcdef 🙂']);
  });

  it('IO-01 refuses a cell that is longer than a spreadsheet holds, instead of cutting it', async () => {
    expect(await code(one([['x'.repeat(32_768)]]))).toBe('TRANSFER_CELL_TOO_LONG');
    expect(await code(one([['x'.repeat(32_767)]]))).toBe('done');
  });

  it('IO-01 says that a sheet is too large when it asks for more memory than a thread has', async () => {
    const small = createWorkerPool({ size: 1, maxHeapMb: 16 });
    const wide = Array.from({ length: 60 }, (_, at) => text(`C${String(at)}`));
    const rows = Array.from({ length: 5000 }, (_, row) => wide.map((_column, at) => `value ${String(row * 100 + at)}`));
    const error = await createXlsx({ pool: small })
      .write({ sheet: 'Large', columns: wide, rows })
      .catch((thrown: unknown) => thrown);
    expect(error).toMatchObject({ code: 'TRANSFER_FILE_TOO_LARGE', status: 413 });
    await small.close();
  }, 150_000);

  it('IO-01 makes a sheet name that a spreadsheet accepts', async () => {
    const file = await xlsx.write({
      sheet: "People: [all] / *every* one? 'with' a very long name",
      columns: [text('A')],
      rows: [],
    });
    const name = /<sheet [^>]*\bname="([^"]*)"/.exec(xml(file))?.[1] ?? '';
    expect(name.length).toBeGreaterThan(0);
    expect(name.length).toBeLessThanOrEqual(31);
    expect(name).not.toMatch(/[[\]:*?/\\]/);
  });
});

describe('reading XLSX', () => {
  // The fixture was made by LibreOffice, `soffice --headless --convert-to xlsx`, from a flat ODS with a date, a switch and a formula.
  it('IO-02 reads a file of LibreOffice, with its dates, numbers, switches and results of formulas', async () => {
    const file = readFileSync(new URL('./fixtures/libreoffice.xlsx', import.meta.url));
    const { rows } = await xlsx.read(file, limits);
    expect(rows).toEqual([
      ['Name', 'Age', 'Joined', 'Active', 'Total'],
      // LibreOffice keeps a switch as the number 1 or 0 with a format that shows a word, so an import takes both.
      ['Nguyễn Thị Ánh & 王小明', 31, new Date('2026-03-09T00:00:00.000Z'), 1, 62],
      ['Second', null, null, 0, null],
    ]);
  });

  it('S-01 refuses what is no XLSX file', async () => {
    const old = new Uint8Array([
      0xd0,
      0xcf,
      0x11,
      0xe0,
      0xa1,
      0xb1,
      0x1a,
      0xe1,
      ...Array.from({ length: 600 }, () => 0),
    ]);
    for (const file of [strToU8('Name,Age\r\n'), old, zipSync({ 'a.txt': strToU8('hello') }), new Uint8Array()])
      expect(await code(xlsx.read(file, limits))).toBe('TRANSFER_FILE_UNREADABLE');
    const broken = withPart(await one([['a']]), 'xl/workbook.xml', () => 'not xml at all');
    expect(await code(xlsx.read(broken, limits))).toBe('TRANSFER_FILE_UNREADABLE');
  });

  it('S-01 refuses a file above the limit of its size', async () => {
    const file = await one([['a']]);
    expect(await code(xlsx.read(file, { ...limits, maxFileBytes: file.length - 1 }))).toBe('TRANSFER_FILE_TOO_LARGE');
  });

  it('S-01 refuses a file that unpacks to more than ten times the limit', async () => {
    const bomb = zipSync({ 'xl/worksheets/sheet1.xml': new Uint8Array(2_000_000) }, { level: 9 });
    expect(bomb.length).toBeLessThan(10_000);
    expect(await code(xlsx.read(bomb, { ...limits, maxFileBytes: 100_000 }))).toBe('TRANSFER_FILE_TOO_LARGE');
  });

  it('S-01 refuses a file whose directory says another size than its parts have', async () => {
    const file = await one([['a']]);
    // Smaller: a reader that trusts it would read a part that is cut. Larger: it is not the file that it says it is.
    expect(await code(xlsx.read(lie(file, 10), limits))).toBe('TRANSFER_FILE_UNREADABLE');
    expect(await code(xlsx.read(lie(file, 100_000), limits))).toBe('TRANSFER_FILE_UNREADABLE');
  });

  it('S-01 counts the packed bytes of a part that is stored, so that many names of the same bytes add up', async () => {
    const shared = repeatFirstEntry(zipSync({ 'a.bin': new Uint8Array(60_000) }, { level: 0 }), 20);
    expect(shared.length).toBeLessThan(70_000);
    expect(await code(xlsx.read(shared, { ...limits, maxFileBytes: 70_000 }))).toBe('TRANSFER_FILE_TOO_LARGE');
  });

  it('S-01 refuses a file of too many parts', async () => {
    const many = zipSync(Object.fromEntries(Array.from({ length: 1001 }, (_, at) => [`p${String(at)}`, strToU8('x')])));
    expect(await code(xlsx.read(many, limits))).toBe('TRANSFER_FILE_UNREADABLE');
  });

  it('S-01 does not expand an entity that the file declares', async () => {
    const file = withPart(await one([['SECRET']]), 'xl/sharedStrings.xml', (source) =>
      source
        .replace('?>', '?><!DOCTYPE x [<!ENTITY a "aaaaaaaaaa"><!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;">]>')
        .replace('SECRET', '&b;'),
    );
    const result = await xlsx.read(file, limits).then(({ rows }) => JSON.stringify(rows), codeOf);
    expect(result).not.toContain('aaaaaaaaaa');
  });

  it('IO-02 refuses more rows, columns or characters than the limits, and counts the rows without the header', async () => {
    const rows = [['a'], ['b'], ['c']];
    const file = await one(rows);
    expect((await xlsx.read(file, { ...limits, maxRows: 3 })).rows).toHaveLength(4);
    expect(await code(xlsx.read(file, { ...limits, maxRows: 2 }))).toBe('TRANSFER_TOO_MANY_ROWS');
    const wide = await one([['a', 'b', 'c']], [text('A'), text('B'), text('C')]);
    expect(await code(xlsx.read(wide, { ...limits, maxColumns: 2 }))).toBe('TRANSFER_FILE_UNREADABLE');
    expect(await code(xlsx.read(await one([['abcdef']]), { ...limits, maxCellLength: 5 }))).toBe(
      'TRANSFER_FILE_UNREADABLE',
    );
  });

  it('S-01 survives a cell that is very far from the others, and reads the next file', async () => {
    const far = withPart(await one([['a']]), 'xl/worksheets/sheet1.xml', (source) =>
      source
        .replace(/<dimension [^>]*\/>/, '')
        .replace('</sheetData>', '<row r="1048576"><c r="XFD1048576" t="n"><v>1</v></c></row></sheetData>'),
    );
    expect(['TRANSFER_FILE_TOO_LARGE', 'TRANSFER_FILE_UNREADABLE', 'TRANSFER_TOO_MANY_ROWS']).toContain(
      await code(xlsx.read(far, limits)),
    );
    expect((await xlsx.read(await one([['b']]), limits)).rows).toEqual([['Value'], ['b']]);
  }, 150_000);

  it('says what to install when the reader is not in the project', async () => {
    const bare = createXlsx({ pool, reader: 'read-excel-file-that-is-not-installed' });
    const error = await bare.read(await one([['a']]), limits).catch((thrown: unknown) => thrown);
    expect(error).toMatchObject({
      code: 'TRANSFER_XLSX_UNAVAILABLE',
      status: 501,
      fix: expect.stringContaining('read-excel-file-that-is-not-installed'),
    });
  });
});
