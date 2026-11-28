/**
 * BieberKit
 *
 * @file        packages/site-kit/src/image.ts
 * @description The attributes of a picture that a page draws: its copies by width, its size, and when it loads (SEO-08).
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

export interface Picture {
  /** The address of the original. */
  readonly src: string;
  readonly width: number;
  readonly height: number;
  /** The copies that the media library made, with their addresses. */
  readonly variants: readonly { readonly url: string; readonly width: number }[];
}

export interface ImageAttributes {
  readonly src: string;
  readonly srcSet?: string;
  readonly sizes?: string;
  readonly width: number;
  readonly height: number;
  readonly loading: 'lazy' | 'eager';
  readonly fetchPriority?: 'high';
  readonly decoding: 'async';
}

export function responsiveImage(
  picture: Picture,
  options: { readonly sizes?: string; readonly aboveTheFold?: boolean } = {},
): ImageAttributes {
  const { src, width, height, variants } = picture;
  const set = [...variants]
    .toSorted((a, b) => a.width - b.width)
    .map((variant) => `${variant.url} ${String(variant.width)}w`);
  return {
    src,
    ...(set.length === 0 ? {} : { srcSet: [...set, `${src} ${String(width)}w`].join(', ') }),
    ...(set.length === 0 || options.sizes === undefined ? {} : { sizes: options.sizes }),
    width,
    height,
    loading: options.aboveTheFold === true ? 'eager' : 'lazy',
    ...(options.aboveTheFold === true ? { fetchPriority: 'high' as const } : {}),
    decoding: 'async',
  };
}
