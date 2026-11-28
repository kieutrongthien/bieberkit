/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/relative.ts
 * @description How long ago an instant was, in the words of a language (UI-40).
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

const STEPS: readonly (readonly [Intl.RelativeTimeFormatUnit, number, number])[] = [
  // The unit, its length in seconds, and how many of it still read well before the next one.
  ['minute', 60, 60],
  ['hour', 3600, 24],
  ['day', 86_400, 30],
  ['month', 2_592_000, 12],
];
const YEAR = 31_536_000;
/** Under this many seconds an instant is "now". */
const NOW = 45;

export function relativeOf(instant: string, now: number, locale: string): string {
  const at = Date.parse(instant);
  if (Number.isNaN(at)) return instant;
  const seconds = Math.round((at - now) / 1000);
  const words = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  if (Math.abs(seconds) < NOW) return words.format(0, 'second');
  for (const [unit, length, most] of STEPS) {
    const amount = Math.round(seconds / length);
    if (Math.abs(amount) < most) return words.format(amount === 0 ? Math.sign(seconds) : amount, unit);
  }
  const years = Math.round(seconds / YEAR);
  return words.format(years === 0 ? Math.sign(seconds) : years, 'year');
}
