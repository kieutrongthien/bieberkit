/**
 * BieberKit
 *
 * @file        packages/documents/src/adapters/react-pdf/cmap.ts
 * @description Which characters a font file has a glyph for, read from its cmap table: the check that a text can be printed (DOC-05).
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

type Has = (codePoint: number) => boolean;

const SFNT = new Set([0x00_01_00_00, 0x74_72_75_65, 0x4f_54_54_4f]);

/** Format 4: segments of the Basic Multilingual Plane. */
function format4(view: DataView, at: number): Has {
  const segments = view.getUint16(at + 6) / 2;
  const ends = at + 14;
  const starts = ends + segments * 2 + 2;
  const deltas = starts + segments * 2;
  const ranges = deltas + segments * 2;
  return (codePoint) => {
    if (codePoint > 0xff_ff) return false;
    for (let segment = 0; segment < segments; segment += 1) {
      if (view.getUint16(ends + segment * 2) < codePoint) continue;
      const start = view.getUint16(starts + segment * 2);
      if (start > codePoint) return false;
      const delta = view.getInt16(deltas + segment * 2);
      const offset = view.getUint16(ranges + segment * 2);
      if (offset === 0) return ((codePoint + delta) & 0xff_ff) !== 0;
      const glyph = view.getUint16(ranges + segment * 2 + offset + (codePoint - start) * 2);
      return glyph !== 0 && ((glyph + delta) & 0xff_ff) !== 0;
    }
    return false;
  };
}

/** Format 12: groups of the whole of Unicode. */
function format12(view: DataView, at: number): Has {
  const groups = view.getUint32(at + 12);
  return (codePoint) => {
    for (let group = 0; group < groups; group += 1) {
      const start = at + 16 + group * 12;
      if (view.getUint32(start) > codePoint) return false;
      if (view.getUint32(start + 4) >= codePoint)
        return view.getUint32(start + 8) + (codePoint - view.getUint32(start)) !== 0;
    }
    return false;
  };
}

/**
 * A test of whether a font has a glyph for a character. A file that is not a plain sfnt (a WOFF is compressed) cannot be read here,
 * and has every character, so that the check never refuses a text that a font may print.
 */
export function coverageOf(file: Uint8Array): Has {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (file.byteLength < 12 || !SFNT.has(view.getUint32(0))) return () => true;
  const tables = view.getUint16(4);
  let cmap = -1;
  for (let table = 0; table < tables; table += 1) {
    const record = 12 + table * 16;
    if (view.getUint32(record) === 0x63_6d_61_70) cmap = view.getUint32(record + 8);
  }
  if (cmap < 0) return () => true;
  const found: Has[] = [];
  for (let sub = 0; sub < view.getUint16(cmap + 2); sub += 1) {
    const at = cmap + view.getUint32(cmap + 4 + sub * 8 + 4);
    const format = view.getUint16(at);
    if (format === 4) found.push(format4(view, at));
    else if (format === 12) found.push(format12(view, at));
  }
  return found.length === 0 ? () => true : (codePoint) => found.some((has) => has(codePoint));
}
