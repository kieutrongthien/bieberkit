/**
 * BieberKit
 *
 * @file        packages/http/src/entity-access.ts
 * @description What an entity route asks about the caller of an entity, and the refusals that it answers: the same for a record, for what `include` reaches and for the lines of a record (AUTHZ-02, AUTHZ-03, AUTHZ-04).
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

import { apiFields } from '@bieberkit/data/schema';
import type { EntityDef } from '@bieberkit/data/schema';
import type { AccessAnswer } from './ports.ts';
import { HttpError } from './problem.ts';
import type { RouteContext } from './route.ts';

type Row = Record<string, unknown>;

/** 403 for a caller who may not do this. The entity and the action travel with the problem, so the audit knows what was refused. */
export function authzDenied(
  entity: string,
  action: string,
  reason: 'no-permission' | 'unsupported-condition' | undefined,
): HttpError {
  const unsupported = reason === 'unsupported-condition';
  return new HttpError(
    unsupported ? 'AUTHZ_UNSUPPORTED_CONDITION' : 'AUTHZ_DENIED',
    403,
    'You may not do this.',
    unsupported
      ? 'A condition of the role uses an operator that the language does not have. Ask an administrator.'
      : 'Ask an administrator for the permission, or for the rows that this needs.',
    {},
    undefined,
    { entity, action },
  );
}

export function fieldForbidden(entity: string, action: string, fields: readonly string[]): HttpError {
  return new HttpError(
    'AUTHZ_FIELD_FORBIDDEN',
    403,
    'You may not use these fields.',
    'Remove the fields that the caller has no permission for.',
    {},
    undefined,
    { entity, action, fields },
  );
}

/**
 * What the caller may do with an entity that it reaches through another one, asked as a direct call asks it: the permission first,
 * then the rows and the fields. A caller who is refused gets the answer, so that the one who asks decides what a refusal means.
 */
export async function reach(
  caller: Pick<RouteContext, 'can' | 'access'>,
  entity: string,
  permission: string,
  action: 'read' | 'create' | 'update' | 'delete',
): Promise<AccessAnswer> {
  if (!(await caller.can(permission))) return { allowed: false, reason: 'no-permission' };
  return caller.access(entity, action);
}

/** The keys of the API of the masked fields of `def` that are not in `open`. `undefined` means that every field is open. */
export function closedKeys(def: EntityDef<string>, open: ReadonlySet<string> | undefined): readonly string[] {
  const masked = Object.keys(def.permissions.fields ?? {});
  if (open === undefined || masked.length === 0) return [];
  const keys = new Map(apiFields(def).map((field) => [field.name, field.key]));
  return masked.filter((name) => !open.has(name)).map((name) => keys.get(name) ?? name);
}

export const refOrValue = (value: unknown): unknown =>
  typeof value === 'object' && value !== null && !(value instanceof Date) && 'id' in value ? value.id : value;

/** The values of a row that a condition may look at, in the properties of the entity. A relation is its id. */
export function snapshotOf(def: EntityDef<string>, entity: Row): Row {
  const out: Row = { id: entity['id'] };
  for (const name of Object.keys(def.fields)) out[name] = refOrValue(entity[name]);
  return out;
}

/** What a new row has before it is stored: the defaults of the fields. */
export function defaultsOf(def: EntityDef<string>): Row {
  const out: Row = {};
  for (const [name, field] of Object.entries(def.fields)) {
    if (field.kind === 'state' && field.initial !== undefined) out[name] = field.initial;
    else if (field.default !== undefined) out[name] = field.default;
  }
  return out;
}
