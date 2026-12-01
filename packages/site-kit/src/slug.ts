/**
 * BieberKit
 *
 * @file        packages/site-kit/src/slug.ts
 * @description The slug of a page: its title in lower case with Vietnamese transliterated, and kept unique (SEO-03).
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

/** Letters that carry no mark of their own once decomposed. */
const LETTERS: Readonly<Record<string, string>> = { đ: 'd', Đ: 'd' };

/** The marks of Latin letters. Those of other scripts, such as the voicing marks of kana, are part of the letter and stay. */
const LATIN_MARKS = /(?<=[a-z]\p{M}*)\p{M}/giu;

export function slugify(title: string, maxLength = 80): string {
  const slug = title
    .replaceAll(/[đĐ]/g, (letter) => LETTERS[letter] ?? letter)
    .normalize('NFD')
    .replaceAll(LATIN_MARKS, '')
    .normalize('NFC')
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, '-')
    .replaceAll(/^-+|-+$/g, '');
  if (slug.length <= maxLength) return slug;
  // Cut at the last whole word that fits.
  const cut = slug.slice(0, maxLength + 1);
  const dash = cut.lastIndexOf('-');
  if (dash > 0) return cut.slice(0, dash);
  const prefix = slug.slice(0, maxLength);
  // A cut through a surrogate pair would make encodeURIComponent throw.
  return prefix.isWellFormed() ? prefix : prefix.slice(0, -1);
}

/** `slug`, or the first of `slug-2`, `slug-3` that nothing of `taken` has. */
export function uniqueSlug(slug: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  if (!used.has(slug)) return slug;
  let number = 2;
  while (used.has(`${slug}-${String(number)}`)) number += 1;
  return `${slug}-${String(number)}`;
}
