/**
 * BieberKit
 *
 * @file        packages/storage/src/adapters/sharp/index.test.ts
 * @description Tests of the image transformer on sharp, with real pictures: sizes as they are shown, and variants that never enlarge (SEO-08).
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

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { createSharpTransformer } from './index.ts';

const picture = (width: number, height: number, orientation?: number): Promise<Buffer> => {
  const made = sharp({ create: { width, height, channels: 3, background: { r: 200, g: 40, b: 40 } } });
  return (orientation === undefined ? made.png() : made.withMetadata({ orientation }).jpeg()).toBuffer();
};

describe('SEO-08 the images of sharp', () => {
  it('SEO-08 gives the size of a picture as it is shown, turned when the camera says so', async () => {
    const images = await createSharpTransformer();
    expect(await images.size(await picture(64, 32))).toEqual({ width: 64, height: 32 });
    expect(await images.size(await picture(64, 32, 6))).toEqual({ width: 32, height: 64 });
  });

  it('SEO-08 makes a narrower variant in the format asked for, with the height that fits, and no metadata', async () => {
    const images = await createSharpTransformer();
    for (const format of ['webp', 'avif'] as const) {
      const made = await images.resize(await picture(64, 32, 6), { width: 16, format });
      expect([made.width, made.height, made.contentType]).toEqual([16, 32, `image/${format}`]);
      const found = await sharp(made.bytes).metadata();
      expect([found.width, found.height, found.orientation, found.exif]).toEqual([16, 32, undefined, undefined]);
    }
  });

  it('SEO-08 never enlarges a picture', async () => {
    const images = await createSharpTransformer();
    const made = await images.resize(await picture(64, 32), { width: 4000, format: 'webp' });
    expect([made.width, made.height]).toEqual([64, 32]);
  });

  it('SEO-08 refuses bytes that are no picture, with a code', async () => {
    const images = await createSharpTransformer();
    await expect(images.size(new TextEncoder().encode('not a picture'))).rejects.toMatchObject({
      code: 'STORAGE_IMAGE_INVALID',
    });
  });
});
