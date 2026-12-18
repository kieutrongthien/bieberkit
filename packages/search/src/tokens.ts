/**
 * BieberKit
 *
 * @file        packages/search/src/tokens.ts
 * @description The words of a text for the search: folded as a ci_ai field is, cut at what is not a letter or a digit (SR-01).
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

import { fold } from '@bieberkit/data';

/** The longest word that is kept. A longer one is cut, so that a column of 64 characters holds it. */
export const MAX_WORD = 64;
/** The most words that one record keeps in the index. */
export const MAX_WORDS = 200;

const SEPARATORS = /[^\p{L}\p{N}]+/u;

/**
 * The words of a text, in the order they appear, each once. The text is folded as a `ci_ai` field is (NFC, lower case, no combining
 * marks, `đ` is `d`), so "Nguyễn Thị Lan" is `nguyen`, `thi` and `lan`. A word is letters and digits only, so it holds no sign that
 * a `LIKE` reads as a pattern. A run of Chinese, Japanese or Thai text has no spaces and is one word.
 */
export function tokensOf(text: string, limit: number = MAX_WORDS): string[] {
  const words = new Set<string>();
  for (const part of fold('ci_ai', text).split(SEPARATORS)) {
    if (part === '') continue;
    words.add(Array.from(part).slice(0, MAX_WORD).join(''));
    if (words.size >= limit) break;
  }
  return [...words];
}
