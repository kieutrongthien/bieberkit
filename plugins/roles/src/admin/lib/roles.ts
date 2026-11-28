/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/lib/roles.ts
 * @description The calls of the roles screens: the roles, their permissions and members, and giving and taking them (UI-28, ROL-01 to ROL-09).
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

import { listOf, queryOf } from '@bieberkit/admin-core';
import type { AdminClient } from '@bieberkit/admin-core';

export const ROLES = '/api/v1/roles/roles';

export interface Role {
  readonly id: string;
  readonly name: string;
  readonly system: boolean;
  readonly requireMfa: boolean;
  readonly ipRestricted: boolean;
  readonly permissions: readonly string[];
  /** How many hold it. */
  readonly memberCount?: number;
}

export interface RoleInput {
  readonly name: string;
  readonly permissions: readonly string[];
  readonly requireMfa: boolean;
  readonly ipRestricted: boolean;
}

export interface Permission {
  readonly name: string;
  readonly module: string;
}

export interface PersonRef {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

/** What giving or taking a role did for one person. */
export interface MemberResult {
  readonly userId: string;
  readonly result: string;
  readonly code?: string;
  readonly warning?: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const texts = (value: unknown): string[] => (Array.isArray(value) ? value.map(text).filter((item) => item !== '') : []);

export function readRole(body: unknown): Role | undefined {
  if (!isRecord(body) || typeof body['id'] !== 'string') return undefined;
  return {
    id: body['id'],
    name: text(body['name']),
    system: body['system'] === true,
    requireMfa: body['requireMfa'] === true,
    ipRestricted: body['ipRestricted'] === true,
    permissions: texts(body['permissions']),
    ...(typeof body['memberCount'] === 'number' ? { memberCount: body['memberCount'] } : {}),
  };
}

export const readPerson = (row: Record<string, unknown>): PersonRef | undefined =>
  typeof row['id'] === 'string' ? { id: row['id'], name: text(row['name']), email: text(row['email']) } : undefined;

/** The permissions by module, the modules and the permissions of each in order. */
export function byModule(permissions: readonly Permission[]): readonly (readonly [string, readonly string[]])[] {
  const found = new Map<string, string[]>();
  for (const { name, module } of permissions) found.set(module, [...(found.get(module) ?? []), name]);
  return [...found]
    .map(([module, names]) => [module, names.toSorted((a, b) => a.localeCompare(b))] as const)
    .toSorted(([a], [b]) => a.localeCompare(b));
}

/** The areas that these permissions open, in order: what stands before the first point of each. */
export function areasOf(permissions: readonly string[]): readonly string[] {
  return [...new Set(permissions.map((name) => name.split('.')[0] ?? name))].toSorted((a, b) => a.localeCompare(b));
}

/** A text as it is searched: in one case and with no marks on its letters, so that "xoa" finds "Xóa" and "đ" is found by "d". */
const searched = (value: string): string =>
  value.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');

/** The permissions whose name, as `nameOf` gives it, or whose code holds the search. */
export function matching(
  permissions: readonly Permission[],
  q: string,
  nameOf: (code: string) => string,
): readonly Permission[] {
  const wanted = searched(q.trim());
  if (wanted === '') return permissions;
  return permissions.filter(({ name }) => searched(nameOf(name)).includes(wanted) || searched(name).includes(wanted));
}

/** Whether what a form holds is what the role has. A value that the form does not hold is not compared. */
export function same(role: RoleInput, held: Partial<RoleInput>): boolean {
  const chosen = held.permissions;
  return (
    (held.name === undefined || held.name === role.name) &&
    (held.requireMfa === undefined || held.requireMfa === role.requireMfa) &&
    (held.ipRestricted === undefined || held.ipRestricted === role.ipRestricted) &&
    (chosen === undefined ||
      (chosen.length === role.permissions.length && role.permissions.every((name) => chosen.includes(name))))
  );
}

/** What a save of a role sends: a system role takes a change of `requireMfa` and refuses any other (ROL-06). */
export function changesOf(role: Pick<Role, 'system'>, input: RoleInput): Partial<RoleInput> {
  return role.system ? { requireMfa: input.requireMfa } : input;
}

export interface RolesApi {
  list(): Promise<readonly Role[]>;
  get(id: string): Promise<Role | undefined>;
  permissions(): Promise<readonly Permission[]>;
  create(role: RoleInput): Promise<Role | undefined>;
  change(id: string, role: Partial<RoleInput>): Promise<void>;
  duplicate(id: string, name: string): Promise<Role | undefined>;
  /** `reassignTo` takes the people of a role that has some. */
  remove(id: string, reassignTo?: string): Promise<void>;
  assign(id: string, userIds: readonly string[], groupId?: string): Promise<readonly MemberResult[]>;
  revoke(id: string, userIds: readonly string[], groupId?: string): Promise<readonly MemberResult[]>;
  findPeople(q: string): Promise<readonly PersonRef[]>;
}

const one = (id: string): string => `${ROLES}/${encodeURIComponent(id)}`;

export function rolesApi(client: Pick<AdminClient, 'request'>): RolesApi {
  const members = async (path: string, userIds: readonly string[], groupId?: string): Promise<MemberResult[]> => {
    const body = await client.request('POST', path, {
      body: { userIds, ...(groupId === undefined || groupId === '' ? {} : { groupId }) },
    });
    const results: unknown = isRecord(body) ? body['results'] : undefined;
    return (Array.isArray(results) ? results.filter(isRecord) : []).map((entry) => ({
      userId: text(entry['userId']),
      result: text(entry['result']),
      ...(typeof entry['code'] === 'string' ? { code: entry['code'] } : {}),
      ...(typeof entry['warning'] === 'string' ? { warning: entry['warning'] } : {}),
    }));
  };
  return {
    async list() {
      return listOf(await client.request('GET', ROLES), readRole).rows;
    },
    async get(id) {
      return readRole(await client.request('GET', one(id)));
    },
    async permissions() {
      return listOf(await client.request('GET', '/api/v1/roles/permissions'), (row) =>
        typeof row['name'] === 'string' ? { name: row['name'], module: text(row['module']) } : undefined,
      ).rows;
    },
    async create(role) {
      return readRole(await client.request('POST', ROLES, { body: role }));
    },
    async change(id, role) {
      await client.request('PATCH', one(id), { body: role });
    },
    async duplicate(id, name) {
      return readRole(await client.request('POST', `${one(id)}/duplicate`, { body: { name } }));
    },
    async remove(id, reassignTo) {
      await client.request('DELETE', `${one(id)}${queryOf({ reassignTo })}`);
    },
    assign: (id, userIds, groupId) => members(`${one(id)}/assign`, userIds, groupId),
    revoke: (id, userIds, groupId) => members(`${one(id)}/revoke`, userIds, groupId),
    async findPeople(q) {
      return listOf(await client.request('GET', `/api/v1/users/users${queryOf({ q, pageSize: 10 })}`), readPerson).rows;
    },
  };
}
