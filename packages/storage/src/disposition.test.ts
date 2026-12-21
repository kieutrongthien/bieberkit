/**
 * BieberKit
 *
 * @file        packages/storage/src/disposition.test.ts
 * @description Tests of the Content-Disposition header of a download: the name of a file never leaves the quotes of the header (SEC-23).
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
import { attachmentOf } from './disposition.ts';

describe('SEC-23 the Content-Disposition of a download', () => {
  it('SEC-23 keeps the form of a plain name, with a space and a dot', () => {
    expect(attachmentOf('notes.txt')).toBe('attachment; filename="notes.txt"');
    expect(attachmentOf('my notes.txt')).toBe('attachment; filename="my notes.txt"');
  });

  it('SEC-23 a quote or a backslash in the name cannot end the quoted value or add a parameter', () => {
    const header = attachmentOf("a\"; filename*=UTF-8''evil.html");
    // The quoted value is one run of characters with no quote in it, and the real name is carried in filename*, percent encoded.
    expect(header).toMatch(/^attachment; filename="[^"\\]*"; filename\*=UTF-8''[A-Za-z0-9%._~!$&+-]*$/);
    expect(header).toContain("filename*=UTF-8''a%22%3B%20filename%2A%3DUTF-8%27%27evil.html");
    expect(attachmentOf('a\\b.txt')).toBe('attachment; filename="a_b.txt"; filename*=UTF-8\'\'a%5Cb.txt');
  });

  it('SEC-23 a line break or another control character is not in the header at all', () => {
    const header = attachmentOf('a\r\nSet-Cookie: x=1.txt');
    const controls = Array.from(header).filter((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127);
    expect(controls).toEqual([]);
    expect(header).toContain('%0D%0A');
  });

  it('SEC-23 a name with letters outside ASCII has a fallback and the real name in filename*', () => {
    expect(attachmentOf('Đường.txt')).toBe(
      'attachment; filename="___ng.txt"; filename*=UTF-8\'\'%C4%90%C6%B0%E1%BB%9Dng.txt',
    );
  });
});
