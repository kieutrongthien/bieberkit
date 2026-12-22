/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/lib/picture.ts
 * @description The check and the reading of a picture that an administrator chooses for the logo or the favicon, kept in the setting as a data: address (UI-33).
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

/** The most characters of a data: address that the server accepts for a picture (the same number as `PICTURE_MAX` of its declarations). */
export const PICTURE_MAX = 60_000;

const TYPES: readonly string[] = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];

/** How long the data: address of a file of this type and size is, as the base64 of it is written. */
export const pictureLength = (type: string, size: number): number =>
  `data:${type};base64,`.length + Math.ceil(size / 3) * 4;

/** Why a file cannot be a picture of the setting: its kind, or its size (empty, or too large to keep). */
export function pictureProblem(type: string, size: number): 'type' | 'size' | undefined {
  if (!TYPES.includes(type)) return 'type';
  return size <= 0 || pictureLength(type, size) > PICTURE_MAX ? 'size' : undefined;
}

/** The size in KB that a file may have at most, with the longest of the prefixes, so that the text says a number that holds for every type. */
export const PICTURE_MAX_KB: number = Math.floor(
  (Math.floor((PICTURE_MAX - 'data:image/svg+xml;base64,'.length) / 4) * 3) / 1024,
);

/** The data: address of a file that `pictureProblem` accepted. */
export function readPicture(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('the file could not be read'));
    });
    reader.addEventListener('error', () => reject(reader.error ?? new Error('the file could not be read')));
    reader.readAsDataURL(file);
  });
}
