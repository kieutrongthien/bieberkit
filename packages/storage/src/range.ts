/**
 * BieberKit
 *
 * @file        packages/storage/src/range.ts
 * @description Reads a Range header of a request for the bytes of a file of a known size, for the local disk and for a route that streams a file (S-07).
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

/** The first and the last byte of a part of a file, both counted. */
export type ByteRange = readonly [first: number, last: number];

/**
 * The bytes that a `Range` header asks for, as `[first, last]` of a file of `size` bytes. Only a single range of the unit `bytes`
 * is honored: a header that cannot be read, another unit and several ranges give `undefined`, which is the whole file (RFC 9110,
 * 14.2). A range that no byte of the file is in is `unsatisfiable`, answered with 416.
 */
export function byteRangeOf(header: string | null, size: number): ByteRange | 'unsatisfiable' | undefined {
  const match = header === null ? null : /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (match === null) return undefined;
  const [, from = '', to = ''] = match;
  if (from === '' && to === '') return undefined;
  if (from === '') {
    // A suffix: the last bytes. One longer than the file is the whole file.
    const length = Number(to);
    return length === 0 || size === 0 ? 'unsatisfiable' : [Math.max(0, size - length), size - 1];
  }
  const first = Number(from);
  const last = to === '' ? size - 1 : Math.min(Number(to), size - 1);
  if (to !== '' && Number(to) < first) return undefined;
  return first >= size ? 'unsatisfiable' : [first, last];
}
