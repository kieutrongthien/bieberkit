/**
 * BieberKit
 *
 * @file        packages/storage/src/images.ts
 * @description The contract of making variants of a picture: its size as shown, and narrower copies in a web format (SEO-08).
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

export type ImageFormat = 'webp' | 'avif';

export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

export interface ImageVariant extends ImageSize {
  readonly bytes: Uint8Array;
  readonly contentType: string;
}

export interface ImageTransformer {
  /** The size of a picture as it is shown: turned when its metadata says so. */
  size(bytes: Uint8Array): Promise<ImageSize>;
  /** A copy of at most `width`, never wider than the picture, without the metadata of the camera. */
  resize(bytes: Uint8Array, options: { readonly width: number; readonly format: ImageFormat }): Promise<ImageVariant>;
}
