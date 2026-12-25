/**
 * BieberKit
 *
 * @file        plugins/media/src/services/records.ts
 * @description What the media service reads and checks in the database, the audit of a change and the refusals of the library.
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

import { emitEvent, entityOfSchema, recordAudit } from '@bieberkit/data/orm';
import type { OrmSchema, runInTransaction } from '@bieberkit/data/orm';
import { DELETED_EVENT } from '../events/names.ts';
import { pathOf } from './content.ts';
import type { ImageFormat } from '@bieberkit/storage';
import { Media } from '../entities/media.ts';

export type EntityManager = Parameters<Parameters<typeof runInTransaction>[1]>[0];

export type Row = Record<string, unknown>;

export const classOf = (em: EntityManager, name: string): abstract new (...args: never[]) => Record<string, unknown> =>
  em.getMetadata().getByClassName(name).class;

/** The schema that an entity was compiled to, which `aggregate` reads by. */
export function schemaOf(em: EntityManager, name: string): OrmSchema {
  const found = em.config
    .get('entities')
    .flatMap((item) => (typeof item === 'string' || typeof item === 'function' ? [] : [item]))
    .find((schema) => entityOfSchema(schema).name === name);
  if (found === undefined) throw new Error(`${name} is not an entity of this database.`);
  return found;
}

export const read = (row: unknown, name: string): unknown => Reflect.get(Object(row), name);

export const pathOfRow = (row: unknown): string =>
  pathOf({
    id: String(read(row, 'id')),
    filename: String(read(row, 'filename')),
    tenantId: String(read(row, 'tenantId')),
  });

/** The variants that a row records: their format and sizes. */
export interface Kept {
  readonly format: ImageFormat;
  readonly sizes: readonly { readonly width: number; readonly height: number }[];
}

/** What a row keeps of its variants, or `undefined`. */
export function keptOf(row: unknown): Kept | undefined {
  const text = read(row, 'variants');
  if (typeof text !== 'string' || text === '') return undefined;
  const found: unknown = JSON.parse(text);
  const sizes: unknown = Reflect.get(Object(found), 'sizes');
  return {
    format: Reflect.get(Object(found), 'format') === 'avif' ? 'avif' : 'webp',
    sizes: (Array.isArray(sizes) ? sizes : []).map((size: unknown) => ({
      width: Number(Reflect.get(Object(size), 'width')),
      height: Number(Reflect.get(Object(size), 'height')),
    })),
  };
}

/** The object of one variant, beside the file that it copies. */
export const variantPath = (row: unknown, width: number, format: ImageFormat): string =>
  `${String(read(row, 'tenantId'))}/media/${String(read(row, 'id'))}/variants/${String(width)}.${format}`;

export const variantPaths = (row: unknown): readonly string[] => {
  const kept = keptOf(row);
  return kept === undefined ? [] : kept.sizes.map((size) => variantPath(row, size.width, kept.format));
};

/** Removes the record and leaves its object to the worker, after commit (MED-03, BPL-04). */
export function removeWithObject(em: EntityManager, row: Row, action: string): void {
  const id = String(read(row, 'id'));
  const variants = variantPaths(row);
  const payload = { path: pathOfRow(row), ...(variants.length === 0 ? {} : { variants }) };
  emitEvent(em, { name: DELETED_EVENT, payload, record: { entity: Media.name, id } });
  recordAudit(em, {
    action,
    entity: Media.name,
    recordId: id,
    tenantId: String(read(row, 'tenantId')),
    data: { filename: read(row, 'filename') },
  });
  em.remove(row);
}
