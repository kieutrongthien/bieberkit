/**
 * BieberKit
 *
 * @file        packages/site-kit/src/slug.test.ts
 * @description Tests of the slugs of a page, with Vietnamese transliterated and kept unique (SEO-03).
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
import { slugify, uniqueSlug } from './index.ts';

describe('SEO-03 slugs', () => {
  it('SEO-03 transliterates Vietnamese, đ included', () => {
    expect(slugify('Khách hàng')).toBe('khach-hang');
    expect(slugify('Đường Phố ở Huế – Giá Rẻ!')).toBe('duong-pho-o-hue-gia-re');
  });

  it('SEO-03 keeps letters of other scripts, and never begins or ends with a dash', () => {
    expect(slugify('  -- 关于我们 --  ')).toBe('关于我们');
    expect(slugify('***')).toBe('');
  });

  it('SEO-03 cuts a long one at a dash', () => {
    expect(slugify('aaaa bbbb cccc', 9)).toBe('aaaa-bbbb');
    expect(slugify('aaaa bbbb cccc', 8)).toBe('aaaa');
  });

  it('SEO-03 truncates at a complete Unicode character so the slug can be encoded in a URL', () => {
    const prefix = 'a'.repeat(79);
    const title = prefix + '𐐀z';
    expect(slugify(title)).toBe(prefix);
    expect(encodeURIComponent(slugify(title, 81))).toBe(prefix + '%F0%90%90%A8');
  });

  it('SEO-03 keeps a slug unique with a number', () => {
    expect(uniqueSlug('about', [])).toBe('about');
    expect(uniqueSlug('about', ['about', 'about-2'])).toBe('about-3');
  });
});
