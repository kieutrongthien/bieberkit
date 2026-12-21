/**
 * BieberKit
 *
 * @file        registry/admin/src/blocks/dashboard-counts/counts.ts
 * @description What the dashboard block asks of the aggregate route and how it reads the answer, as functions that need no React (API-15).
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

/** The address of the aggregate route of an entity (API-15). `groupBy` is the key of an aggregatable field. */
export function aggregatePath(entityPath: string, groupBy: string | undefined): string {
  const query = new URLSearchParams({ count: 'true' });
  if (groupBy !== undefined) query.set('groupBy', groupBy);
  return `${entityPath}/aggregate?${query.toString()}`;
}

export interface Group {
  /** The value of the field, or an empty text for a row that has none. */
  readonly value: string;
  readonly count: number;
}

export interface Counts {
  readonly total: number;
  readonly groups: readonly Group[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Reads `{ data: [{ group, count }] }` as the total and the groups. An answer of another shape is no counts at all. */
export function countsOf(body: unknown, groupBy: string | undefined): Counts | undefined {
  if (!isRecord(body) || !Array.isArray(body['data'])) return undefined;
  const groups: Group[] = [];
  let total = 0;
  for (const item of body['data']) {
    if (!isRecord(item) || typeof item['count'] !== 'number') return undefined;
    total += item['count'];
    if (groupBy === undefined) continue;
    const group = item['group'];
    const value = isRecord(group) ? group[groupBy] : undefined;
    groups.push({
      value: typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : '',
      count: item['count'],
    });
  }
  return { total, groups };
}
