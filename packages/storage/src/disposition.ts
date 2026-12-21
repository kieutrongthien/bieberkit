/**
 * BieberKit
 *
 * @file        packages/storage/src/disposition.ts
 * @description The Content-Disposition header of a download: the name of a file is the text of a person, so it never ends the quotes of the header or adds a parameter (SEC-23).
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

/** What a quoted value of the header may hold as it is: printable ASCII, and none of the three characters that end or escape it. */
const PLAIN = /^[\u0020-\u007e]*$/;
const UNSAFE = /["\\;%]/;

/** RFC 5987 `attr-char`: `encodeURIComponent` leaves `'()*` alone, and they would end the value or read as a parameter. */
const encoded = (name: string): string =>
  encodeURIComponent(name).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);

/**
 * `attachment; filename="..."`. A name of plain characters is written as it is. Any other name has an ASCII fallback in the quotes, with
 * `_` for what could end them or is not ASCII, and the real name in `filename*` (RFC 6266), percent encoded, so a line break, a quote or
 * a `; filename*=` in a name stays inside one value and cannot reach the header around it.
 */
export function attachmentOf(filename: string): string {
  if (PLAIN.test(filename) && !UNSAFE.test(filename)) return `attachment; filename="${filename}"`;
  const fallback = Array.from(filename, (char) => (PLAIN.test(char) && !UNSAFE.test(char) ? char : '_')).join('');
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded(filename)}`;
}
