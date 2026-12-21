/**
 * BieberKit
 *
 * @file        packages/documents/src/adapters/react-pdf/render-task.ts
 * @description The task that a thread of the pool runs: it registers the fonts, loads the template, checks the text against the fonts and gives back the PDF (DOC-05).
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
import { fileURLToPath } from 'node:url';
import { Font, renderToBuffer } from '@react-pdf/renderer';
import { coverageOf } from './cmap.ts';

export interface TaskFont {
  readonly family: string;
  /** The `file:` URL of the font. */
  readonly src: string;
  readonly weight: number;
}

export interface TaskInput {
  /** The `file:` URL of the template, which the definition of the document gave. */
  readonly template: string;
  readonly data: Readonly<Record<string, unknown>>;
  readonly language: string;
  readonly fonts: readonly TaskFont[];
  /** The family of the bundled font, given to the template. */
  readonly fontFamily: string;
}

type Has = (codePoint: number) => boolean;

/** What this thread has registered and read, so that a thread that renders many documents reads each font once. */
const registered = new Set<string>();
const coverage = new Map<string, Has>();

function register(font: TaskFont): void {
  const key = `${font.family}\u0000${String(font.weight)}\u0000${font.src}`;
  if (registered.has(key)) return;
  registered.add(key);
  Font.register({ family: font.family, src: fileURLToPath(font.src), fontWeight: font.weight });
  coverage.set(key, coverageOf(readFileSync(fileURLToPath(font.src))));
}

const named = (name: string, message: string): Error => Object.assign(new Error(message), { name });

/** The text of every string of the record, which is what a person typed and a font may lack. */
function* stringsOf(value: unknown): Generator<string> {
  if (typeof value === 'string') yield value;
  else if (Array.isArray(value)) for (const item of value) yield* stringsOf(item);
  else if (typeof value === 'object' && value !== null) for (const item of Object.values(value)) yield* stringsOf(item);
}

/** The characters that no registered font has a glyph for. A letter that a font draws as a base and a mark counts as had. */
function missingFrom(data: unknown): string[] {
  const fonts = [...coverage.values()];
  const has = (codePoint: number): boolean => fonts.some((font) => font(codePoint));
  const lacking = new Set<string>();
  for (const text of stringsOf(data)) {
    for (const char of text) {
      if (/[\p{C}\p{Z}]/u.test(char)) continue;
      const codePoint = char.codePointAt(0) ?? 0;
      if (has(codePoint)) continue;
      const parts = Array.from(char.normalize('NFD'));
      if (parts.length > 1 && parts.every((part) => has(part.codePointAt(0) ?? 0))) continue;
      lacking.add(`U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`);
    }
  }
  return [...lacking];
}

export default async function render(input: TaskInput): Promise<Uint8Array> {
  for (const font of input.fonts) register(font);
  const lacking = missingFrom(input.data);
  if (lacking.length > 0) {
    throw named('DOCUMENT_GLYPH_MISSING', `No registered font has a glyph for ${lacking.slice(0, 10).join(', ')}.`);
  }
  const loaded: unknown = await import(input.template);
  const template: unknown = typeof loaded === 'object' && loaded !== null ? Reflect.get(loaded, 'default') : undefined;
  if (typeof template !== 'function') throw new TypeError('The module of the template has no default function.');
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const element = await (template as (data: unknown, helpers: unknown) => Promise<never> | never)(input.data, {
    language: input.language,
    fontFamily: input.fontFamily,
  });
  return new Uint8Array(await renderToBuffer(element));
}
