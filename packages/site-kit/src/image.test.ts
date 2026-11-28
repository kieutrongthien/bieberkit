/**
 * BieberKit
 *
 * @file        packages/site-kit/src/image.test.ts
 * @description Tests of the attributes of a responsive picture (SEO-08).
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
import { responsiveImage } from './index.ts';

const picture = {
  src: 'https://cdn.example/hero.png',
  width: 1600,
  height: 900,
  variants: [
    { url: 'https://cdn.example/640.webp', width: 640 },
    { url: 'https://cdn.example/320.webp', width: 320 },
  ],
};

describe('SEO-08 a responsive picture', () => {
  it('SEO-08 lists the copies by width and the original, with explicit size, lazy below the fold', () => {
    expect(responsiveImage(picture, { sizes: '(max-width: 640px) 100vw, 640px' })).toEqual({
      src: 'https://cdn.example/hero.png',
      srcSet:
        'https://cdn.example/320.webp 320w, https://cdn.example/640.webp 640w, https://cdn.example/hero.png 1600w',
      sizes: '(max-width: 640px) 100vw, 640px',
      width: 1600,
      height: 900,
      loading: 'lazy',
      decoding: 'async',
    });
  });

  it('SEO-08 loads the picture above the fold at once, and gives no srcset without copies', () => {
    expect(responsiveImage({ ...picture, variants: [] }, { aboveTheFold: true })).toEqual({
      src: 'https://cdn.example/hero.png',
      width: 1600,
      height: 900,
      loading: 'eager',
      fetchPriority: 'high',
      decoding: 'async',
    });
  });
});
