/**
 * BieberKit
 *
 * @file        packages/documents/src/testing/pdf-text.ts
 * @description Reads the text that a PDF made by react-pdf with one embedded font shows, so a test can check what was printed without a PDF reader.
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

import { inflateSync } from 'node:zlib';

const unicodeOf = (hex: string): string => {
  let out = '';
  for (let at = 0; at < hex.length; at += 4) out += String.fromCharCode(Number.parseInt(hex.slice(at, at + 4), 16));
  return out;
};

const streamsOf = (bytes: Uint8Array): string[] => {
  const raw = Buffer.from(bytes).toString('latin1');
  const streams: string[] = [];
  for (const found of raw.matchAll(/stream\r?\n/g)) {
    const start = found.index + found[0].length;
    const end = raw.indexOf('endstream', start);
    if (end < 0) continue;
    const chunk = Buffer.from(raw.slice(start, end), 'latin1');
    try {
      streams.push(inflateSync(chunk).toString('latin1'));
    } catch {
      streams.push(chunk.toString('latin1'));
    }
  }
  return streams;
};

/** The map from the glyph codes of a font to text, from its `ToUnicode` stream. */
const mapOf = (stream: string): Map<number, string> => {
  const map = new Map<number, string>();
  for (const block of stream.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const pair of (block[1] ?? '').matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g))
      map.set(Number.parseInt(pair[1] ?? '', 16), unicodeOf(pair[2] ?? ''));
  }
  for (const block of stream.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const range of (block[1] ?? '').matchAll(
      /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(\[[^\]]*\]|<[0-9a-fA-F]+>)/g,
    )) {
      const low = Number.parseInt(range[1] ?? '', 16);
      const high = Number.parseInt(range[2] ?? '', 16);
      // A glyph with no text, such as a mark that the font adds, is written as <>: it still takes its place in the list.
      const targets = [...(range[3] ?? '').matchAll(/<([0-9a-fA-F]*)>/g)].map((found) => found[1] ?? '');
      for (let code = low; code <= high; code += 1) {
        // An array names the text of each code. A single target counts up from the first code.
        map.set(
          code,
          (range[3] ?? '').startsWith('[')
            ? unicodeOf(targets[code - low] ?? '')
            : String.fromCodePoint(Number.parseInt(targets[0] ?? '', 16) + code - low),
        );
      }
    }
  }
  return map;
};

/**
 * The text that a PDF shows, in the order that the file draws it: react-pdf draws a line in several runs, and draws a letter with a
 * mark as a base and the mark, so neither the order of the words nor the form of a letter is the one that was typed. Compare the
 * characters (`charactersOf`) rather than the sentence. It needs a PDF with exactly one embedded font, and throws for another.
 */
export function pdfText(bytes: Uint8Array): string {
  const streams = streamsOf(bytes);
  const maps = streams.filter((stream) => /beginbf(?:char|range)/.test(stream)).map(mapOf);
  const [map, ...others] = maps;
  if (map === undefined || others.length > 0) {
    throw new Error(`pdfText reads a PDF with one embedded font, and this one has ${String(maps.length)}.`);
  }
  const lines: string[] = [];
  for (const stream of streams) {
    for (const show of stream.matchAll(/\[([^\]]*)\]\s*TJ|<([0-9a-fA-F]*)>\s*Tj/g)) {
      const strings = [...(show[1] ?? `<${show[2] ?? ''}>`).matchAll(/<([0-9a-fA-F]*)>/g)].map(
        (found) => found[1] ?? '',
      );
      let line = '';
      for (const hex of strings) {
        for (let at = 0; at < hex.length; at += 4) line += map.get(Number.parseInt(hex.slice(at, at + 4), 16)) ?? '�';
      }
      lines.push(line);
    }
  }
  return lines.join('\n');
}

/**
 * The letters, digits and signs of a text, without spaces and without combining marks, sorted. A font may draw a letter with a mark
 * as one glyph or as a base and a mark, and a PDF does not say which, so the marks are left out: two texts that print the same
 * letters have the same ones. A letter that was drawn as an empty box is not in the text, and shows as a letter that is missing.
 */
export const charactersOf = (text: string): string =>
  Array.from(text.normalize('NFD').replaceAll(/[\s\p{M}]/gu, ''))
    .toSorted((a, b) => a.localeCompare(b))
    .join('');
