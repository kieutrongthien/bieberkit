/**
 * BieberKit
 *
 * @file        packages/data/src/orm/tenant-key-columns.ts
 * @description A correction of the query builder of MikroORM: a condition on the id of the target of a relation that shares the tenant column is run on the column of that id, and not on the tenant column (DATA-20, ADR 0048).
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

import { ObjectCriteriaNode } from '@mikro-orm/sql';
import { dataError } from '../errors.ts';
import { TENANT_KEY } from './relation-conditions.ts';

/**
 * `ObjectCriteriaNode.getChildKey` says which column of a relation holds the property `k` of its target, when the condition needs no
 * join: in an update, a delete and a query builder. It takes the place of `k` among the primary keys of the target, and reads that
 * place in the columns of the foreign key. The key `(tenant_id, desk_id)` has two columns for the one primary key of its target, so
 * `{ desk: { id } }` was run on `tenant_id`: `{ desk: { id: { $ne: x } } }` named every row of the tenant, and a delete removed
 * them all. The place that is right is the one among the columns that the foreign key references. For every other key the two are
 * the same. MikroORM 7.2.9 to 7.2.13 have this fault.
 */
export function correctTenantKeyColumns(prototype: object = ObjectCriteriaNode.prototype): void {
  const original: unknown = Reflect.get(prototype, 'getChildKey');
  if (typeof original !== 'function') {
    // Without the correction a delete could remove what it was told to keep, so nothing starts.
    throw dataError(
      'DATA_DRIVER_UNSUPPORTED',
      500,
      'This version of MikroORM cannot run a condition on a relation of a tenant entity safely.',
      'Use the version of MikroORM that @bieberkit/data asks for.',
    );
  }
  const corrected = function (this: object, ...args: unknown[]): unknown {
    const [key, property, childAlias, alias] = args;
    const found: unknown = Reflect.apply(original, this, args);
    if (found === key || childAlias !== undefined || Reflect.get(Object(property), TENANT_KEY) !== true) return found;
    const references: unknown = Reflect.get(Object(property), 'referencedColumnNames');
    const columns: unknown = Reflect.get(Object(property), 'joinColumns');
    const place = Array.isArray(references) ? references.indexOf(key) : -1;
    const column: unknown = Array.isArray(columns) ? columns[place] : undefined;
    const aliased: unknown = Reflect.get(this, 'aliased');
    return column === undefined || typeof aliased !== 'function'
      ? found
      : Reflect.apply(aliased, this, [column, alias]);
  };
  Reflect.set(prototype, 'getChildKey', corrected);
}
