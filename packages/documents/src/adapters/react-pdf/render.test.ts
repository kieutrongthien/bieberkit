/**
 * BieberKit
 *
 * @file        packages/documents/src/adapters/react-pdf/render.test.ts
 * @description Tests of the PDF renderer: it runs on a thread of the pool, prints Vietnamese with the bundled font, refuses a character that no font has and keeps the detail of an error out of the answer (MOD-14, DOC-05).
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

import { afterAll, describe, expect, it } from 'vitest';
import type { LogFields, Logger } from '@bieberkit/core';
import { createWorkerPool } from '@bieberkit/queue';
import { charactersOf, pdfText } from '../../testing/pdf-text.ts';
import { createReactPdf } from './index.ts';

const fixture = (name: string): URL => new URL(`./fixtures/${name}`, import.meta.url);
const FONT = new URL('./fonts/NotoSans-Regular.ttf', import.meta.url);

const lines: { level: string; message: string; fields: LogFields }[] = [];
const logger: Logger = {
  level: 'trace',
  fatal: (message, fields = {}) => void lines.push({ level: 'fatal', message, fields }),
  error: (message, fields = {}) => void lines.push({ level: 'error', message, fields }),
  warn: (message, fields = {}) => void lines.push({ level: 'warn', message, fields }),
  info: (message, fields = {}) => void lines.push({ level: 'info', message, fields }),
  debug: (message, fields = {}) => void lines.push({ level: 'debug', message, fields }),
  trace: (message, fields = {}) => void lines.push({ level: 'trace', message, fields }),
  child: () => logger,
};

const pool = createWorkerPool({ size: 1 });
afterAll(() => pool.close());
const renderer = createReactPdf({ pool, logger });

const render = (name: string, data: Record<string, unknown> = {}, language = 'en'): Promise<Uint8Array> =>
  renderer.render({ document: 'sales.invoice', template: fixture(name), data, language });

const printed = async (name: string, data: Record<string, unknown> = {}): Promise<string> =>
  pdfText(await render(name, data));

describe('DOC-05 the PDF renderer', () => {
  it('MOD-14 DOC-05 gives a PDF', async () => {
    const bytes = await render('invoice.ts', { customer: 'Acme', lines: [] });
    expect(Buffer.from(bytes.slice(0, 5)).toString('latin1')).toBe('%PDF-');
  });

  it('MOD-14 DOC-05 renders on a thread of the pool, never on the main thread', async () => {
    expect(await printed('where.ts')).toBe('worker thread');
  });

  it('MOD-14 DOC-05 prints Vietnamese with the bundled font: every character of the data is in the page, none is a box', async () => {
    const customer = 'Nguyễn Thị Thu Hà, Số 12 Đường Lê Lợi, Quận 1 — Hóa đơn bán hàng';
    const shown = await printed('invoice.ts', { customer, lines: [{ name: 'Cà phê sữa đá', quantity: 3 }] });
    expect(shown).not.toContain('�');
    expect(charactersOf(shown)).toBe(charactersOf(`${customer}Cà phê sữa đá3`));
  });

  it('MOD-14 DOC-05 prints a name typed as combining marks and one typed as whole letters as the same letters', async () => {
    const whole = await printed('invoice.ts', { customer: 'Nguyễn Ánh', lines: [] });
    const combined = await printed('invoice.ts', { customer: 'Nguyễn Ánh'.normalize('NFD'), lines: [] });
    expect(charactersOf(combined)).toBe(charactersOf(whole));
  });

  it('MOD-14 DOC-05 ends a render with a character that no font has as DOCUMENT_GLYPH_MISSING, and does not print a box', async () => {
    await expect(render('invoice.ts', { customer: '你好 Hà', lines: [] })).rejects.toMatchObject({
      code: 'DOCUMENT_GLYPH_MISSING',
    });
  });

  it('MOD-14 DOC-05 uses a font that the project registers (that is how Chinese is printed), and refuses a family that nobody registered', async () => {
    await expect(render('project-font.ts', { customer: 'Hà' })).rejects.toMatchObject({
      code: 'DOCUMENT_RENDER_FAILED',
    });
    const withFont = createReactPdf({
      pool,
      logger,
      fonts: [{ family: 'Project Sans', src: FONT, weight: 400 }],
    });
    const bytes = await withFont.render({
      document: 'sales.invoice',
      template: fixture('project-font.ts'),
      data: { customer: 'Hà' },
      language: 'en',
    });
    expect(charactersOf(pdfText(bytes))).toBe(charactersOf('Hà'));
  });

  it('MOD-14 DOC-05 uses the fonts that the document names, with no font on the renderer', async () => {
    // A thread keeps the fonts that it registered, so a pool of its own shows that this task is what registers it.
    const alone = createWorkerPool({ size: 1 });
    try {
      const bytes = await createReactPdf({ pool: alone, logger }).render({
        document: 'sales.invoice',
        template: fixture('project-font.ts'),
        data: { customer: 'Hà' },
        language: 'en',
        fonts: [{ family: 'Project Sans', src: FONT, weight: 400 }],
      });
      expect(charactersOf(pdfText(bytes))).toBe(charactersOf('Hà'));
    } finally {
      await alone.close();
    }
  });

  it('MOD-14 DOC-05 a template that throws ends as DOCUMENT_RENDER_FAILED, and the detail goes to the log and not to the caller', async () => {
    lines.length = 0;
    const failure = await render('broken.ts').then(
      () => undefined,
      (error: unknown) => error,
    );
    expect(Reflect.get(Object(failure), 'code')).toBe('DOCUMENT_RENDER_FAILED');
    expect(String(Reflect.get(Object(failure), 'message'))).not.toContain('hunter2');
    expect(String(Reflect.get(Object(failure), 'stack') ?? '')).not.toContain('hunter2');
    expect(JSON.stringify(lines)).toContain('hunter2');
  });

  it('MOD-14 DOC-05 a render that takes longer than its time ends as DOCUMENT_RENDER_FAILED and the pool goes on', async () => {
    const slow = createReactPdf({ pool, logger, timeoutMs: 1 });
    await expect(
      slow.render({
        document: 'sales.invoice',
        template: fixture('invoice.ts'),
        data: {
          customer: 'Hà',
          lines: Array.from({ length: 2000 }, (_, at) => ({ name: `Line ${String(at)}`, quantity: at })),
        },
        language: 'en',
      }),
    ).rejects.toMatchObject({ code: 'DOCUMENT_RENDER_FAILED' });
    expect(await printed('where.ts')).toBe('worker thread');
  });
});
