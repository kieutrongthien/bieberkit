/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/lib/picture.test.ts
 * @description Tests of the check of a picture that an administrator chooses for the logo or the favicon (UI-33).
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
import { PICTURE_MAX, pictureLength, pictureProblem } from './picture.ts';

describe('UI-33 SET-01 a picture that is chosen is one the setting can hold', () => {
  it('knows how long a data: address of a file is', () => {
    expect(pictureLength('image/png', 3)).toBe('data:image/png;base64,'.length + 4);
    expect(pictureLength('image/png', 4)).toBe('data:image/png;base64,'.length + 8);
  });

  it('takes a PNG, JPEG, WebP or SVG file that fits and says why for another', () => {
    for (const type of ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
      expect([type, pictureProblem(type, 1000)]).toEqual([type, undefined]);
    for (const type of ['image/gif', 'text/html', 'application/pdf', ''])
      expect(pictureProblem(type, 1000)).toBe('type');
    const edge = Math.floor((PICTURE_MAX - 'data:image/png;base64,'.length) / 4) * 3;
    expect(pictureProblem('image/png', edge)).toBeUndefined();
    expect(pictureProblem('image/png', edge + 3)).toBe('size');
    expect(pictureProblem('image/png', 0)).toBe('size');
  });
});
