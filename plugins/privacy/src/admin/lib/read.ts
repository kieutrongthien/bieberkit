/**
 * BieberKit
 *
 * @file        plugins/privacy/src/admin/lib/read.ts
 * @description Reads the answers of the requests API into the rows that the screen shows, and drops what is not a request.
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

export type RequestStatus = 'open' | 'in_progress' | 'completed' | 'rejected';

export interface RequestRow {
  readonly id: string;
  readonly kind: string;
  readonly subject: string;
  readonly status: RequestStatus;
  readonly dueAt: string;
  readonly completedAt: string | null;
  readonly note: string | null;
  readonly file: string | null;
  readonly unmatched: readonly string[];
  readonly unreadable: readonly string[];
  readonly held: readonly string[];
}

const STATUSES: readonly string[] = ['open', 'in_progress', 'completed', 'rejected'];

const text = (row: unknown, key: string): string | undefined => {
  const value: unknown = Reflect.get(Object(row), key);
  return typeof value === 'string' ? value : undefined;
};

const names = (row: unknown, key: string): string[] => {
  const value: unknown = Reflect.get(Object(row), key);
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
};

const isStatus = (value: string): value is RequestStatus => STATUSES.includes(value);

/** The requests of an answer of the API, without the rows that are not requests. */
export function readRequests(input: unknown): RequestRow[] {
  const data: unknown = Reflect.get(Object(input), 'data');
  return (Array.isArray(data) ? data : []).flatMap((row): RequestRow[] => {
    const [id, kind, subject, status, dueAt] = [
      text(row, 'id'),
      text(row, 'kind'),
      text(row, 'subject'),
      text(row, 'status'),
      text(row, 'dueAt'),
    ];
    if (id === undefined || kind === undefined || subject === undefined || dueAt === undefined) return [];
    if (status === undefined || !isStatus(status)) return [];
    return [
      {
        id,
        kind,
        subject,
        status,
        dueAt,
        completedAt: text(row, 'completedAt') ?? null,
        note: text(row, 'note') ?? null,
        file: text(row, 'file') ?? null,
        unmatched: names(row, 'unmatched'),
        unreadable: names(row, 'unreadable'),
        held: names(row, 'held'),
      },
    ];
  });
}

/** A request that is not finished and whose due date has passed. */
export const isOverdue = (row: RequestRow, now: number): boolean =>
  (row.status === 'open' || row.status === 'in_progress') && new Date(row.dueAt).getTime() < now;

/** What a person can do with a request in the state that it is in. A deletion is never completed by a click that does not say so. */
export const actionsOf = (row: RequestRow): readonly ('start' | 'complete' | 'reject')[] => {
  if (row.status === 'open') return row.kind === 'access' ? ['reject'] : ['start', 'reject'];
  return row.status === 'in_progress' ? ['complete', 'reject'] : [];
};
