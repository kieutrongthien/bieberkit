/**
 * BieberKit
 *
 * @file        packages/storage/src/adapters/sharp/index.ts
 * @description Image variants with sharp, which a project installs itself: its libvips is under the LGPL (ADR 0043, SEO-08).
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

import type SharpDefault from 'sharp';
import { storageError } from '../../contract.ts';
import type { ImageTransformer } from '../../images.ts';

type Sharp = typeof SharpDefault;

async function load(): Promise<Sharp> {
  try {
    return (await import('sharp')).default;
  } catch (error) {
    throw storageError(
      'STORAGE_IMAGES_NOT_INSTALLED',
      500,
      'Image variants need the package sharp, which is not installed.',
      'Add it to the server of the project (pnpm add sharp), or turn the variants off.',
      error,
    );
  }
}

const refused = (error: unknown): never => {
  throw storageError(
    'STORAGE_IMAGE_INVALID',
    422,
    'The file is not a picture that can be read.',
    'Send a PNG, JPEG, WebP or AVIF picture.',
    error,
  );
};

/** Reads and writes pictures with sharp. It fails at once when sharp is not installed. */
export async function createSharpTransformer(): Promise<ImageTransformer> {
  const sharp = await load();
  return {
    async size(bytes) {
      try {
        const { width, height, orientation } = await sharp(bytes).metadata();
        // Orientations 5 to 8 turn the picture by a quarter, so what is shown is the other way round.
        return (orientation ?? 1) >= 5 ? { width: height, height: width } : { width, height };
      } catch (error) {
        return refused(error);
      }
    },
    async resize(bytes, { width, format }) {
      try {
        const { data, info } = await sharp(bytes)
          .autoOrient()
          .resize({ width, withoutEnlargement: true })
          .toFormat(format)
          .toBuffer({ resolveWithObject: true });
        return { bytes: data, width: info.width, height: info.height, contentType: `image/${format}` };
      } catch (error) {
        return refused(error);
      }
    },
  };
}
