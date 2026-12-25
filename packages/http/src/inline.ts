/**
 * BieberKit
 *
 * @file        packages/http/src/inline.ts
 * @description The inline collections of an entity (`f.hasMany(...).inline()`): their schemas in the body and the answer of a record, how they are read, and how they are saved in the transaction of the record (MOD-09, UI-11).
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

import { toJsonSchema } from '@bieberkit/data/schema';
import type { EntityDef, JsonSchema } from '@bieberkit/data/schema';
import {
  childEntities,
  childRows,
  entityOfSchema,
  findAllScoped,
  MAX_INLINE_ROWS,
  softDelete,
  toApiRow,
  toOrmData,
} from '@bieberkit/data/orm';
import type { OrmSchema, runInUnitOfWork } from '@bieberkit/data/orm';
import { isDeepStrictEqual } from 'node:util';
import { authzDenied, closedKeys, defaultsOf, fieldForbidden, reach, refOrValue, snapshotOf } from './entity-access.ts';
import type { AccessAnswer } from './ports.ts';
import { HttpError, ValidationFailed } from './problem.ts';
import type { RouteContext } from './route.ts';

type Row = Record<string, unknown>;
type EntityManager = Parameters<Parameters<typeof runInUnitOfWork>[1]>[0];

/** One inline collection: the field of the record, the entity of its lines, and the relation that ties a line to its record. */
export interface InlineLink {
  readonly name: string;
  readonly child: EntityDef<string>;
  readonly schema: OrmSchema;
  /** The name of the relation of a line to its record, and the key that the API gives it (`accountId`). */
  readonly back: string;
  readonly backKey: string;
  readonly permissions: Readonly<Record<'read' | 'create' | 'update' | 'delete', string>>;
}

/** Who reads or writes the lines: what the context of a route answers about the caller. */
export type LineCaller = Pick<RouteContext, 'can' | 'access' | 'allows'>;

/**
 * The inline collections of `def`. A collection whose lines are not among the compiled schemas, or whose line entity has no single
 * relation back to the record, is left out: the compiler has already refused the second case, so this only keeps a partial project from
 * failing here instead of there.
 */
export function inlineLinksOf(
  def: EntityDef<string>,
  schemas: readonly OrmSchema[],
  permissionOf: (child: EntityDef<string>, action: 'read' | 'create' | 'update' | 'delete') => string,
): readonly InlineLink[] {
  const links: InlineLink[] = [];
  for (const [name, field] of Object.entries(def.fields)) {
    if (field.kind !== 'hasMany' || field.inline !== true || field.target === undefined) continue;
    const child = field.target();
    const schema = schemas.find((candidate) => entityOfSchema(candidate).name === child.name);
    const backs = Object.entries(child.fields).filter(
      ([, candidate]) => candidate.kind === 'belongsTo' && candidate.target?.().name === def.name,
    );
    const back = backs.length === 1 ? backs[0]?.[0] : undefined;
    if (schema === undefined || back === undefined) continue;
    links.push({
      name,
      child,
      schema,
      back,
      backKey: `${back}Id`,
      permissions: {
        read: permissionOf(child, 'read'),
        create: permissionOf(child, 'create'),
        update: permissionOf(child, 'update'),
        delete: permissionOf(child, 'delete'),
      },
    });
  }
  return links;
}

const recordOf = (value: unknown): Record<string, JsonSchema> =>
  typeof value === 'object' && value !== null ? Object.fromEntries(Object.entries(value)) : {};

/** The schema of one line, to write it (the relation to the record is the record's, and `id` names a line that is kept) or to read it. */
function lineSchema(link: InlineLink, mode: 'write' | 'read'): JsonSchema {
  const { $schema: _schema, $id: _id, ...shape } = toJsonSchema(link.child, mode === 'write' ? 'create' : 'read');
  const properties: Record<string, JsonSchema> = { ...recordOf(shape['properties']) };
  // An answer names the record that a line belongs to; a body does not, because the line goes where the record is.
  if (mode === 'read') return { ...shape, properties, required: [] };
  delete properties[link.backKey];
  const required = Array.isArray(shape['required']) ? shape['required'].filter((key) => key !== link.backKey) : [];
  return { ...shape, properties: { id: { type: 'string', format: 'uuid' }, ...properties }, required };
}

/** `schema` (the body or the answer of a record) with the inline collections added. */
export function withInline(schema: JsonSchema, links: readonly InlineLink[], mode: 'write' | 'read'): JsonSchema {
  if (links.length === 0) return schema;
  const added = Object.fromEntries(
    links.map((link) => [
      link.name,
      { type: 'array', ...(mode === 'write' ? { maxItems: MAX_INLINE_ROWS } : {}), items: lineSchema(link, mode) },
    ]),
  );
  return { ...schema, properties: { ...recordOf(schema['properties']), ...added } };
}

/** The body without the inline collections, and the collections that it carried. */
export function takeInline(links: readonly InlineLink[], body: Row): { rest: Row; lines: Map<InlineLink, Row[]> } {
  const rest: Row = { ...body };
  const lines = new Map<InlineLink, Row[]>();
  for (const link of links) {
    const given = rest[link.name];
    delete rest[link.name];
    if (Array.isArray(given))
      lines.set(
        link,
        given.map((item): Row => (typeof item === 'object' && item !== null ? { ...item } : {})),
      );
  }
  return { rest, lines };
}

/**
 * The lines among `rows` that the caller may read, and how it may read them. `undefined` for a caller who may not read the line
 * entity at all.
 */
async function visibleLines(
  em: EntityManager,
  link: InlineLink,
  caller: LineCaller,
  rows: readonly Row[],
): Promise<{ readonly access: AccessAnswer; readonly rows: readonly Row[] } | undefined> {
  const access = await reach(caller, link.child.name, link.permissions.read, 'read');
  if (!access.allowed) return undefined;
  if (access.scope === undefined) return { access, rows };
  const ids = rows.map((row) => String(row['id']));
  const allowed = new Set((await findAllScoped(em, link.schema, ids, access.scope)).map((row) => String(row['id'])));
  return { access, rows: rows.filter((row) => allowed.has(String(row['id']))) };
}

/**
 * The lines of a record, by the name of their collection, as the API gives them to this caller. A collection that the caller may not
 * read has no key at all: an empty list that a form sent back would remove every line (MOD-09, AUTHZ-03).
 */
export async function readInline(
  em: EntityManager,
  links: readonly InlineLink[],
  id: string,
  caller: LineCaller,
): Promise<Record<string, Row[]>> {
  const out: Record<string, Row[]> = {};
  for (const link of links) {
    const found = await visibleLines(em, link, caller, await childRows(em, link.schema, link.back, id));
    if (found === undefined) continue;
    const closed = closedKeys(link.child, found.access.readable);
    out[link.name] = found.rows.map((row) => {
      // The relation back to the record is the record itself, so it is said here and not read from a composite key.
      const line: Row = { ...toApiRow(link.schema, row), [link.backKey]: id };
      for (const key of closed) delete line[key];
      return line;
    });
  }
  return out;
}

/** Refuses the whole write when the caller has not the permission of the line entity for this kind of change. */
async function permit(caller: LineCaller, permission: string): Promise<void> {
  if (!(await caller.can(permission))) {
    throw new HttpError('HTTP_FORBIDDEN', 403, 'You may not do this.', `The permission ${permission} is needed.`);
  }
}

/**
 * Refuses a masked field that the caller may not write, whatever value it has. It is asked before a line is compared with what is
 * stored: an answer that differed for the stored value would tell a caller who may not read the field what it holds.
 */
async function refuseClosedFields(
  caller: LineCaller,
  link: InlineLink,
  action: 'create' | 'update',
  data: Row,
): Promise<void> {
  const masked = Object.keys(link.child.permissions.fields ?? {});
  if (masked.length === 0) return;
  const access = await caller.access(link.child.name, action);
  // A caller who may not write the entity at all may write none of the masked fields.
  const closed = closedKeys(link.child, access.allowed ? access.writable : new Set<string>());
  const sent = closed.filter((key) => key in data);
  if (sent.length > 0) throw fieldForbidden(link.child.name, action, sent);
}

/** Refuses a change of a line that the rows of the caller do not allow: each of `rows` is the line as it is or as it will be. */
async function allowRows(
  caller: LineCaller,
  link: InlineLink,
  action: 'create' | 'update' | 'delete',
  rows: readonly Row[],
): Promise<void> {
  await permit(caller, link.permissions[action]);
  const access = await caller.access(link.child.name, action);
  if (!access.allowed) throw authzDenied(link.child.name, action, access.reason);
  for (const row of rows) {
    if (!(await caller.allows(link.child.name, action, row))) {
      throw authzDenied(link.child.name, action, 'no-permission');
    }
  }
}

const plain = (value: unknown): unknown => (value === undefined ? null : JSON.parse(JSON.stringify(value)));

/** Whether each value that was sent is the one that the line holds, so that the line is not changed. */
function sameAs(link: InlineLink, row: Row, data: Row): boolean {
  const held = toApiRow(link.schema, row);
  return Object.entries(data).every(([key, value]) => isDeepStrictEqual(plain(held[key]), value ?? null));
}

/**
 * Saves the lines of a record in the transaction that saves the record. A line with an `id` is one that the record has and is changed,
 * a line without is made, and a line of the record that is not in the list is removed (`create` has none to remove). Only the lines
 * that the caller may read are its to change or to remove: the others stay as they are. A line that is sent as it is needs no right
 * to change it. Each change needs the permission of the line entity, its rows and its fields, and refuses by throwing.
 */
export async function writeInline(
  em: EntityManager,
  link: InlineLink,
  parent: Row,
  items: readonly Row[],
  mode: 'create' | 'update',
  caller: LineCaller,
): Promise<void> {
  if (items.length > MAX_INLINE_ROWS) {
    throw new ValidationFailed([
      { path: `body.${link.name}`, keyword: 'maxItems', message: `has more than ${String(MAX_INLINE_ROWS)} lines` },
    ]);
  }
  const held = mode === 'update' ? await childEntities(em, link.schema, link.back, String(parent['id'])) : [];
  if (held.length > MAX_INLINE_ROWS) {
    // An answer shows the first lines only, and a line that is not sent is removed: this save would remove what nobody saw.
    throw new HttpError(
      'HTTP_INLINE_TOO_MANY',
      409,
      `This record has more than ${String(MAX_INLINE_ROWS)} lines in ${link.name}, so they cannot be saved with it.`,
      `Save the record without ${link.name}, and change the lines one by one or by an import.`,
    );
  }
  const existing = held.length === 0 ? [] : ((await visibleLines(em, link, caller, held))?.rows ?? []);
  const byId = new Map(existing.map((row) => [String(row['id']), row]));
  const kept = new Set<string>();
  for (const item of items) {
    const { id, ...data } = item;
    if (typeof id === 'string') {
      const row = byId.get(id);
      if (row === undefined) {
        throw new ValidationFailed([
          { path: `body.${link.name}`, keyword: 'id', message: `${id} is not a line of this record` },
        ]);
      }
      kept.add(id);
      await refuseClosedFields(caller, link, 'update', data);
      if (sameAs(link, row, data)) continue;
      const values = toOrmData(link.schema, data, 'update');
      const before = snapshotOf(link.child, row);
      const after = { ...before, ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, refOrValue(v)])) };
      await allowRows(caller, link, 'update', [before, after]);
      em.assign(row, values);
    } else {
      await refuseClosedFields(caller, link, 'create', data);
      const values = toOrmData(link.schema, data, 'create');
      const after = {
        ...defaultsOf(link.child),
        ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, refOrValue(v)])),
        [link.back]: parent['id'],
      };
      await allowRows(caller, link, 'create', [after]);
      em.create(link.schema, { ...values, [link.back]: parent });
    }
  }
  for (const row of existing) {
    if (kept.has(String(row['id']))) continue;
    await allowRows(caller, link, 'delete', [snapshotOf(link.child, row)]);
    if (link.child.softDelete) softDelete(em, row);
    else em.remove(row);
  }
}
