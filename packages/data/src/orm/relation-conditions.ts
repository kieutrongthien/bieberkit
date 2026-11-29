/**
 * BieberKit
 *
 * @file        packages/data/src/orm/relation-conditions.ts
 * @description Writes a condition on a relation whose foreign key holds the tenant as a condition on the id of its target, which is the one form that MikroORM runs correctly for a key that shares its tenant column (DATA-07, DATA-10, DATA-20, ADR 0048).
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

import { helper, Reference, ReferenceKind, Utils } from '@mikro-orm/core';
import type { EntityMetadata, EntityProperty } from '@mikro-orm/core';

type Row = Record<string, unknown>;

/** The mark that the compiler puts on a relation whose foreign key holds the tenant of the row as well. */
export const TENANT_KEY = 'bkTenantKey';

const plainObject = (value: unknown): value is Row =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;

const isList = (value: unknown): value is readonly unknown[] => Array.isArray(value);

const LOGICAL: readonly string[] = ['$and', '$or', '$not'];

/**
 * `condition` with the value of each of its keys passed through `change`. Nothing else is touched: a condition that is written as
 * SQL has a symbol for its key, and a copy that lost it would name more rows than the condition says. So the condition itself is
 * the answer when nothing changes, and else a copy of every property, in which only the changed values differ.
 */
function changed(condition: Row, change: (key: string, value: unknown) => unknown): Row {
  let copy: Row | undefined;
  for (const [key, value] of Object.entries(condition)) {
    const next = change(key, value);
    if (next === value) continue;
    copy ??= Object.defineProperties({}, Object.getOwnPropertyDescriptors(condition));
    copy[key] = next;
  }
  return copy ?? condition;
}

/** Each item of `list` changed, and `list` itself when no item is. */
function each(list: readonly unknown[], change: (item: unknown) => unknown): readonly unknown[] {
  const out = list.map(change);
  return out.every((item, index) => item === list[index]) ? list : out;
}

/** The id of a record that is given as itself or as a reference to it. Anything else is what it is. */
function idOf(value: unknown): unknown {
  if (!Utils.isEntity(value, true)) return value;
  return helper(Reference.unwrapReference(value)).getPrimaryKey();
}

/** `desk: x` and every operator on it as the same condition on the id of the desk. */
function onId(property: EntityProperty, value: unknown): unknown {
  const target = property.targetMeta;
  if (value === null) return { id: null };
  if (isList(value)) return { id: { $in: value.map(idOf) } };
  if (Utils.isEntity(value, true)) return { id: idOf(value) };
  if (typeof value === 'string') return { id: value };
  if (!plainObject(value)) return value;
  const keys = Object.keys(value);
  // Operators compare the key itself. `$and`, `$or` and `$not`, and the names of fields, are conditions on the target.
  if (keys.length > 0 && keys.every((key) => key.startsWith('$') && !LOGICAL.includes(key))) {
    return {
      id: changed(value, (_operator, operand) => (Array.isArray(operand) ? each(operand, idOf) : idOf(operand))),
    };
  }
  return target === undefined ? value : byTargetId(target, value);
}

/** The property that a key names: `desk`, or `note.desk` in a query builder. */
function propertyOf(meta: EntityMetadata, key: string): EntityProperty | undefined {
  const name = key.slice(key.lastIndexOf('.') + 1);
  return Object.hasOwn(meta.properties, name)
    ? Object.values(meta.properties).find((property) => property.name === name)
    : undefined;
}

/**
 * The condition `where` on the entity of `meta`, with every condition on a relation that shares its tenant column written on the id
 * of the target. MikroORM takes such a relation for a key of two columns, and compares a pair with the one id that a condition
 * gives: it throws, answers no row, or, for `$nin`, answers every row. A condition on `{ desk: { id } }` is on the one column.
 */
export function byTargetId(meta: EntityMetadata, where: unknown): unknown {
  if (!plainObject(where)) return where;
  return changed(where, (key, value) => {
    if (LOGICAL.includes(key)) {
      return isList(value) ? each(value, (item) => byTargetId(meta, item)) : byTargetId(meta, value);
    }
    const property = propertyOf(meta, key);
    if (property === undefined || property.kind === ReferenceKind.SCALAR) return value;
    if (Reflect.get(property, TENANT_KEY) === true) return onId(property, value);
    const target = property.targetMeta;
    // Through any other relation, a condition on the target may reach one that shares the column.
    const through = target !== undefined && plainObject(value) && !Object.keys(value).every((k) => k.startsWith('$'));
    return through ? byTargetId(target, value) : value;
  });
}
