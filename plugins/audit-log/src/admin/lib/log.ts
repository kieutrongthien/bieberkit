/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/lib/log.ts
 * @description The calls and rules of the audit log screen: an entry, the filters, the export address and the holds (UI-32, AUD-01 to AUD-05).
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

const BASE = '/api/v1/audit-log';
export const ENTRIES: string = `${BASE}/entries`;
export const HOLDS: string = `${BASE}/holds`;

export interface LogEntry {
  readonly id: string;
  readonly at: string;
  readonly action: string;
  /** The name or the email of who did it; empty when neither is known, and for the system. */
  readonly who: string;
  readonly actorId: string;
  readonly entity: string;
  readonly recordId: string;
  readonly requestId: string;
  readonly reason: string;
  readonly data: unknown;
}

export interface Hold {
  readonly id: string;
  readonly entity: string;
  readonly recordId: string;
  readonly actorId: string;
  readonly reason: string;
  readonly createdAt: string;
  readonly released: boolean;
}

export interface HoldInput {
  readonly entity?: string;
  readonly recordId?: string;
  readonly actorId?: string;
  readonly reason: string;
}

/** What the filter form holds; times are those of a `datetime-local` control. */
export type Filters = Readonly<Record<string, string | undefined>>;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

export function readEntry(row: Record<string, unknown>): LogEntry | undefined {
  if (typeof row['id'] !== 'string') return undefined;
  const actor = isRecord(row['actor']) ? row['actor'] : {};
  return {
    id: row['id'],
    at: text(row['at']),
    action: text(row['action']),
    who: text(actor['name']) || text(actor['email']),
    actorId: text(row['actorId']),
    entity: text(row['entity']),
    recordId: text(row['recordId']),
    requestId: text(row['requestId']),
    reason: text(row['reason']),
    data: row['data'],
  };
}

export function changedFields(data: unknown): readonly string[] {
  const fields: unknown = isRecord(data) ? data['fields'] : undefined;
  return Array.isArray(fields) ? fields.filter((item): item is string => typeof item === 'string') : [];
}

export function readHold(row: Record<string, unknown>): Hold | undefined {
  if (typeof row['id'] !== 'string') return undefined;
  return {
    id: row['id'],
    entity: text(row['entity']),
    recordId: text(row['recordId']),
    actorId: text(row['actorId']),
    reason: text(row['reason']),
    createdAt: text(row['createdAt']),
    released: typeof row['releasedAt'] === 'string',
  };
}

const TIMES = new Set(['from', 'to']);

/** The filters as the API takes them: what is empty is left out, and a local time becomes an instant. */
export function filterQuery(filters: Filters): Record<string, string> {
  const query: Record<string, string> = {};
  for (const [name, value] of Object.entries(filters)) {
    const found = value?.trim() ?? '';
    if (found === '') continue;
    if (!TIMES.has(name)) query[name] = found;
    else if (!Number.isNaN(Date.parse(found))) query[name] = new Date(found).toISOString();
  }
  return query;
}

export const exportAddress = (format: 'csv' | 'ndjson', query: Readonly<Record<string, string>>): string =>
  `${BASE}/export${queryOf({ format, ...query })}`;

export interface PersonRef {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

export interface LogApi {
  entry(id: string): Promise<LogEntry | undefined>;
  /** People by name or email, by the route of the `users` plugin, for who may read them. */
  findPeople(q: string): Promise<readonly PersonRef[]>;
  actions(): Promise<readonly string[]>;
  place(hold: HoldInput): Promise<void>;
  release(id: string): Promise<void>;
}

export function logApi(client: Pick<AdminClient, 'request'>): LogApi {
  return {
    async entry(id) {
      const body = await client.request('GET', `${ENTRIES}/${encodeURIComponent(id)}`);
      return isRecord(body) && isRecord(body['data']) ? readEntry(body['data']) : undefined;
    },
    async findPeople(q) {
      return listOf(await client.request('GET', `/api/v1/users/users${queryOf({ q, pageSize: 10 })}`), (row) =>
        typeof row['id'] === 'string'
          ? { id: row['id'], name: text(row['name']), email: text(row['email']) }
          : undefined,
      ).rows;
    },
    async actions() {
      const body = await client.request('GET', `${BASE}/actions`);
      const data: unknown = isRecord(body) ? body['data'] : undefined;
      return Array.isArray(data) ? data.filter((item): item is string => typeof item === 'string') : [];
    },
    async place(hold) {
      const body = Object.fromEntries(
        Object.entries(hold)
          .map(([name, value]) => [name, String(value ?? '').trim()])
          .filter(([, value]) => value !== ''),
      );
      await client.request('POST', HOLDS, { body });
    },
    async release(id) {
      await client.request('DELETE', `${HOLDS}/${encodeURIComponent(id)}`);
    },
  };
}
