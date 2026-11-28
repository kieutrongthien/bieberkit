/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/people.ts
 * @description The calls of the users screens: the people, one of them with their sessions and permissions, and what may be done to them (UI-27, USR-01 to USR-11).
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
import type { Assignment } from './roles.ts';

export const USERS = '/api/v1/users/users';

export type PersonStatus = 'active' | 'disabled' | 'invited';

export interface RoleRef {
  readonly id: string;
  readonly name: string;
}

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly status: PersonStatus;
  /** `local`, or the provider that owns the person, such as `sso:okta` (IDN-02). */
  readonly source: string;
  readonly mfaEnabled: boolean;
  readonly lastSignInAt: string | undefined;
  readonly createdAt: string;
  readonly roles: readonly RoleRef[];
  /** Of a detail only. */
  readonly activeSessions?: number;
  readonly groups?: readonly string[];
}

export interface PersonSession {
  readonly id: string;
  readonly ip: string;
  readonly userAgent: string;
  readonly createdAt: string;
  readonly lastUsedAt: string;
}

export interface EffectivePermission {
  readonly permission: string;
  readonly roles: readonly string[];
  readonly condition?: string;
}

export interface NewPerson {
  readonly name: string;
  readonly email: string;
  readonly password?: string;
  readonly invite?: boolean;
  readonly roles: readonly string[];
  readonly groups: readonly string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const records = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter(isRecord) : []);
const texts = (value: unknown): string[] => (Array.isArray(value) ? value.map(text).filter((item) => item !== '') : []);
const data = (body: unknown): Record<string, unknown>[] => records(isRecord(body) ? body['data'] : undefined);
const roleRefs = (value: unknown): RoleRef[] =>
  records(value).map((role) => ({ id: text(role['id']), name: text(role['name']) }));

const isStatus = (value: unknown): value is PersonStatus =>
  value === 'active' || value === 'disabled' || value === 'invited';

export function readPerson(body: unknown): Person | undefined {
  if (!isRecord(body) || typeof body['id'] !== 'string' || !isStatus(body['status'])) return undefined;
  const signedIn = text(body['lastSignInAt']);
  return {
    id: body['id'],
    name: text(body['name']),
    email: text(body['email']),
    status: body['status'],
    source: text(body['source']),
    mfaEnabled: body['mfaEnabled'] === true,
    lastSignInAt: signedIn === '' ? undefined : signedIn,
    createdAt: text(body['createdAt']),
    roles: roleRefs(body['roles']),
    ...(typeof body['activeSessions'] === 'number' ? { activeSessions: body['activeSessions'] } : {}),
    ...(Array.isArray(body['groups']) ? { groups: texts(body['groups']) } : {}),
  };
}

export interface PeopleApi {
  /** How many people there are, and how many wait for their invitation. */
  counts(): Promise<{ readonly total: number; readonly invited: number }>;
  get(id: string): Promise<Person | undefined>;
  create(person: NewPerson): Promise<Person | undefined>;
  change(id: string, change: { readonly name?: string; readonly email?: string }): Promise<void>;
  setGroups(id: string, groups: readonly string[]): Promise<void>;
  disable(id: string, reason: string): Promise<void>;
  enable(id: string): Promise<void>;
  remove(id: string): Promise<void>;
  resetPassword(id: string): Promise<void>;
  resendInvite(id: string): Promise<void>;
  resetSecondFactor(id: string): Promise<void>;
  sessions(id: string): Promise<readonly PersonSession[]>;
  endSession(id: string, session: string): Promise<void>;
  endSessions(id: string): Promise<void>;
  permissions(id: string): Promise<readonly EffectivePermission[]>;
  /** The roles of the project, for a person who may read them. */
  roles(): Promise<readonly RoleRef[]>;
  /** Gives one role to many people, with the answer for each (ROL-05). */
  assignRole(roleId: string, userIds: readonly string[]): Promise<readonly Assignment[]>;
}

/** The path of one person. */
const one = (id: string): string => `${USERS}/${encodeURIComponent(id)}`;

export function peopleApi(client: Pick<AdminClient, 'request'>): PeopleApi {
  const post = async (id: string, path: string, body: unknown = {}): Promise<void> =>
    void (await client.request('POST', `${one(id)}${path}`, { body }));
  const remove = async (path: string): Promise<void> => void (await client.request('DELETE', path));
  const totalOf = async (query: Readonly<Record<string, string | number | boolean>>): Promise<number> =>
    listOf(await client.request('GET', `${USERS}${queryOf({ pageSize: 1, withTotal: true, ...query })}`), readPerson)
      .total ?? 0;
  return {
    async counts() {
      const total = await totalOf({});
      return { total, invited: await totalOf({ status: 'invited' }) };
    },
    async get(id) {
      return readPerson(await client.request('GET', one(id)));
    },
    async create(person) {
      return readPerson(await client.request('POST', USERS, { body: person }));
    },
    async change(id, change) {
      await client.request('PATCH', one(id), { body: change });
    },
    async setGroups(id, groups) {
      await client.request('PUT', `${one(id)}/groups`, { body: { groups } });
    },
    disable: (id, reason) => post(id, '/disable', { reason }),
    enable: (id) => post(id, '/enable'),
    remove: (id) => remove(one(id)),
    resetPassword: (id) => post(id, '/reset-password'),
    resendInvite: (id) => post(id, '/resend-invite'),
    resetSecondFactor: (id) => post(id, '/mfa/reset'),
    async sessions(id) {
      return data(await client.request('GET', `${one(id)}/sessions`)).map((session) => ({
        id: text(session['id']),
        ip: text(session['ipAddress']),
        userAgent: text(session['userAgent']),
        createdAt: text(session['createdAt']),
        lastUsedAt: text(session['lastUsedAt']),
      }));
    },
    endSession: (id, session) => remove(`${one(id)}/sessions/${encodeURIComponent(session)}`),
    endSessions: (id) => remove(`${one(id)}/sessions`),
    async permissions(id) {
      return data(await client.request('GET', `${one(id)}/permissions`)).map((entry) => ({
        permission: text(entry['permission']),
        roles: roleRefs(entry['roles']).map((role) => role.name),
        ...(entry['condition'] === undefined ? {} : { condition: JSON.stringify(entry['condition']) }),
      }));
    },
    async roles() {
      return roleRefs(data(await client.request('GET', '/api/v1/roles/roles')));
    },
    async assignRole(roleId, userIds) {
      const body = await client.request('POST', `/api/v1/roles/roles/${encodeURIComponent(roleId)}/assign`, {
        body: { userIds },
      });
      return records(isRecord(body) ? body['results'] : undefined).map((entry) => ({
        userId: text(entry['userId']),
        result: text(entry['result']),
        ...(typeof entry['code'] === 'string' ? { code: entry['code'] } : {}),
      }));
    },
  };
}
