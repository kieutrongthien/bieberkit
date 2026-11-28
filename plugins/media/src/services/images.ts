/**
 * BieberKit
 *
 * @file        plugins/media/src/services/images.ts
 * @description The variants of a picture: made after the upload in the declared widths, kept beside the file, and recorded on its row (SEO-08).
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

import { runInTransaction, runInUnitOfWork, recordAudit } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import type { ImageFormat, ImageTransformer, Storage } from '@bieberkit/storage';
import { createSharpTransformer } from '@bieberkit/storage/images-sharp';
import { Media } from '../entities/media.ts';
import { classOf, pathOfRow, read, variantPath } from './records.ts';
import type { EntityManager, Kept, Row } from './records.ts';

/** The widths that the project declares, and the format of the copies. */
export interface ImageVariants {
  readonly widths: readonly number[];
  readonly format: ImageFormat;
}

/** The pictures that are copied. A GIF may move and an SVG scales by itself, so neither is. */
const RASTER = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/avif']);

const rowOf = async (em: EntityManager, id: string): Promise<Row | undefined> => {
  const found: unknown = await em.findOne(classOf(em, Media.name), { id });
  return typeof found === 'object' && found !== null ? Object(found) : undefined;
};

let transformer: Promise<ImageTransformer> | undefined;

/**
 * Copies a ready picture in each declared width that is narrower than it. The bytes are read and written before the transaction,
 * never inside it. It may run again: the copies are overwritten.
 */
export async function makeVariants(
  input: { readonly db: Database; readonly storage: Storage; readonly images: ImageVariants },
  id: string,
): Promise<void> {
  const { db, storage, images } = input;
  if (images.widths.length === 0) return;
  const row = await runInUnitOfWork(db, (em) => rowOf(em, id));
  if (row === undefined || read(row, 'status') !== 'ready' || !RASTER.has(String(read(row, 'contentType')))) return;
  transformer ??= createSharpTransformer();
  const tool = await transformer;
  const bytes = await storage.get(pathOfRow(row));
  const size = await tool.size(bytes).catch((error: unknown) => {
    // Bytes that no tool reads stay as they are: trying again would read the same bytes.
    if (Reflect.get(Object(error), 'code') === 'STORAGE_IMAGE_INVALID') return undefined;
    throw error;
  });
  if (size === undefined) return;
  const visibility = read(row, 'visibility') === 'public' ? 'public' : 'private';
  const sizes: { width: number; height: number }[] = [];
  const written: string[] = [];
  for (const width of [...new Set(images.widths)].toSorted((a, b) => a - b)) {
    if (width >= size.width) continue;
    const copy = await tool.resize(bytes, { width, format: images.format });
    const path = variantPath(row, width, images.format);
    await storage.put(path, copy.bytes, { visibility });
    written.push(path);
    sizes.push({ width: copy.width, height: copy.height });
  }
  const recorded = await runInTransaction(db, async (em) => {
    const current = await rowOf(em, id);
    if (current === undefined) return false;
    Object.assign(current, {
      width: size.width,
      height: size.height,
      variants: JSON.stringify({ format: images.format, sizes } satisfies Kept),
    });
    recordAudit(em, {
      action: 'media.file.resized',
      entity: Media.name,
      recordId: id,
      data: { widths: sizes.map((each) => each.width) },
    });
    await em.flush();
    return true;
  });
  // The file was deleted while its copies were made: they go too.
  if (!recorded) for (const path of written) await storage.delete(path);
}
