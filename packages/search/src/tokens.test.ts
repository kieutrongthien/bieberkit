/**
 * BieberKit
 *
 * @file        packages/search/src/tokens.test.ts
 * @description Tests of the words of a text: folded as a ci_ai field is, cut at what is not a letter or a digit, and the limits (SR-01).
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

import { describe, expect, it } from 'vitest';
import { MAX_WORD, MAX_WORDS, tokensOf } from './tokens.ts';

describe('SR-01 the words of a text', () => {
  it('SR-01 Nguyễn Thị Lan is nguyen, thi and lan, and đ is d', () => {
    expect(tokensOf('Nguyễn Thị Lan')).toEqual(['nguyen', 'thi', 'lan']);
    expect(tokensOf('Đỗ Hùng')).toEqual(['do', 'hung']);
  });

  it('SR-01 a text in NFC and the same text in NFD give the same words', () => {
    const composed = 'Nguyễn Thị Lan'.normalize('NFC');
    const decomposed = 'Nguyễn Thị Lan'.normalize('NFD');
    expect(composed).not.toBe(decomposed);
    expect(tokensOf(decomposed)).toEqual(tokensOf(composed));
  });

  it('SR-01 case, punctuation and digits: a word is letters and digits', () => {
    expect(tokensOf('ACME-Corp, Ltd. (2026) a_b')).toEqual(['acme', 'corp', 'ltd', '2026', 'a', 'b']);
    expect(tokensOf('user@example.com')).toEqual(['user', 'example', 'com']);
  });

  it('SR-01 a text with no letter and no digit has no word, and a repeated word is kept once', () => {
    expect(tokensOf('  --- !!! %_\\ ')).toEqual([]);
    expect(tokensOf('')).toEqual([]);
    expect(tokensOf('lan Lan LAN lân')).toEqual(['lan']);
  });

  it('SR-01 a word is cut at 64 characters and a text has at most 200 words', () => {
    expect(tokensOf('a'.repeat(100))).toEqual(['a'.repeat(MAX_WORD)]);
    const many = Array.from({ length: 300 }, (_, n) => `w${String(n)}`).join(' ');
    const words = tokensOf(many);
    expect(words).toHaveLength(MAX_WORDS);
    expect(words[0]).toBe('w0');
  });

  it('SR-01 a run of Chinese text is one word, and a Latin word beside it is another', () => {
    expect(tokensOf('你好世界 Hello')).toEqual(['你好世界', 'hello']);
  });
});
