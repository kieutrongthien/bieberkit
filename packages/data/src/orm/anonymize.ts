/**
 * BieberKit
 *
 * @file        packages/data/src/orm/anonymize.ts
 * @description Anonymizes a row: each personal value is replaced by null or a placeholder, the row and its audit stay, and one entry names the fields (PDP-03, PDP-04).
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

import type { EntityManager } from '@mikro-orm/core';
import type { EntityDef } from '../schema/define-entity.ts';
import { placeholderOf } from '../schema/retention.ts';
import { apiFields } from '../schema/shape.ts';
import { fold } from '../text/fold.ts';
import { recordAudit } from './audit.ts';

/**
 * Replaces every `pii` value of a row of `entity` by `null` (an optional field) or by a placeholder of its kind, sets `anonymizedAt`,
 * and adds one `<entity>.anonymized` audit entry that names the fields and holds no value. The row, its id and its audit entries stay.
 * A row that was anonymized is left as it is. The flush of the unit of work writes it (PDP-04).
 */
export function anonymizeRecord(em: EntityManager, entity: EntityDef<string>, row: object): boolean {
  if (Reflect.get(row, 'anonymizedAt') != null) return false;
  const id = String(Reflect.get(row, 'id'));
  const fields: string[] = [];
  for (const field of apiFields(entity)) {
    if (field.def.pii !== true) continue;
    const value = placeholderOf(field.def, id);
    if (value === undefined) continue;
    Reflect.set(row, field.name, value);
    fields.push(field.name);
  }
  Reflect.set(row, 'anonymizedAt', new Date());
  const tenant: unknown = Reflect.get(row, 'tenantId');
  recordAudit(em, {
    action: `${entity.name}.anonymized`,
    entity: entity.name,
    recordId: id,
    data: { fields },
    ...(typeof tenant === 'string' ? { tenantId: tenant } : {}),
  });
  return true;
}

/** The condition that finds the rows of a person by the subject field of the entity, whatever the case of an email (PDP-03). */
export function subjectWhere(entity: EntityDef<string>, subject: string): Record<string, string> {
  const name = entity.subjectField;
  const def = name === undefined ? undefined : entity.fields[name];
  if (name === undefined || def === undefined) return { id: '' };
  return def.compare !== undefined && def.compare !== 'exact'
    ? { [`${name}Cmp`]: fold(def.compare, subject) }
    : { [name]: subject };
}
