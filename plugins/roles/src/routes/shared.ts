/**
 * BieberKit
 *
 * @file        plugins/roles/src/routes/shared.ts
 * @description What the routes of the roles share: their schemas and how a role and the tenant of a request are read.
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

import type { JsonSchema } from '@bieberkit/data/schema';
import type { RouteContext } from '@bieberkit/http';
import { AuthRole, AuthRolePermission, AuthUserRole, NIL_TENANT } from '@bieberkit/auth';
import { requestKysely, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';

/** A schema of an object whose parts another schema takes over. */
export type ObjectSchema = {
  readonly type: 'object';
  readonly properties: Readonly<Record<string, JsonSchema>>;
  readonly required: readonly string[];
};

export const BASE = '/api/v1/roles';

export const uuid = { type: 'string', format: 'uuid' } as const;

export const permissions = {
  type: 'array',
  items: { type: 'string', minLength: 1, maxLength: 200 },
  maxItems: 500,
} as const;

export const role: ObjectSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    system: { type: 'boolean' },
    requireMfa: { type: 'boolean' },
    ipRestricted: { type: 'boolean' },
    permissions,
  },
  required: ['id', 'name', 'system', 'requireMfa', 'ipRestricted', 'permissions'],
};

export const byId: JsonSchema = { type: 'object', properties: { id: uuid }, required: ['id'] };

export const tenantOf = (ctx: RouteContext): string => ctx.tenantId ?? NIL_TENANT;

export const field = (value: unknown, name: string): unknown => Reflect.get(Object(value), name);

/** How many times each role is held, as the detail of a role counts it. A role that nobody holds is not in the map. */
async function holdersOf(db: Database, ids: readonly string[]): Promise<ReadonlyMap<string, number>> {
  if (ids.length === 0) return new Map();
  const rows = await requestKysely(db)
    .selectFrom(AuthUserRole.meta.tableName)
    .select((eb) => ['roleId', eb.fn.countAll().as('holders')])
    .where('roleId', 'in', [...ids])
    .groupBy('roleId')
    .execute();
  return new Map(rows.map((row: object) => [String(Reflect.get(row, 'roleId')), Number(Reflect.get(row, 'holders'))]));
}

export async function rolesOf(ctx: RouteContext, id?: string): Promise<Record<string, unknown>[]> {
  return runInUnitOfWork(ctx.services.database, async (em) => {
    const found = await em.find(
      AuthRole,
      { tenant: tenantOf(ctx), ...(id === undefined ? {} : { id }) },
      { orderBy: { name: 'asc' } },
    );
    const ids = found.map((row) => row.id);
    const grants = await em.find(AuthRolePermission, { roleId: { $in: ids } });
    // One statement for every role of the list, so that a list of many roles is not many counts.
    const holders = await holdersOf(ctx.services.database, ids);
    return found.map((row) => ({
      id: row.id,
      name: row.name,
      system: row.system,
      requireMfa: row.requireMfa,
      ipRestricted: row.ipRestricted,
      memberCount: holders.get(row.id) ?? 0,
      permissions: grants
        .filter((grant) => grant.roleId === row.id)
        .map((grant) => grant.permission)
        .toSorted((a, b) => a.localeCompare(b)),
    }));
  });
}

export function toList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}
