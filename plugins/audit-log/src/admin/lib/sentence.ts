/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/lib/sentence.ts
 * @description What makes an entry of the audit log read as a sentence: who did it, the record, what changed, the day and the periods that are offered (UI-32, UI-39).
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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A refusal of a sign in has no actor, and it is a person all the same. */
const BY_SOMEONE: ReadonlySet<string> = new Set(['auth.signin.failed', 'auth.mfa.failed']);

/** Who did it, for an entry whose actor has no name: the system, or somebody who cannot be named. */
export function unnamedActor(entry: { readonly action: string; readonly actorId: string }): 'system' | 'someone' {
  return entry.actorId !== '' || BY_SOMEONE.has(entry.action) ? 'someone' : 'system';
}

export type EntityVerb = 'create' | 'update' | 'delete';

const VERBS: readonly EntityVerb[] = ['create', 'update', 'delete'];

/** The verb of an action that the API of an entity records, such as `shop.Item.create` of `shop.Item`. */
export function verbOf(action: string, entity: string): EntityVerb | undefined {
  return VERBS.find((verb) => action === `${entity}.${verb}`);
}

/** The parts of the data of an entry that hold the name of its record, the best first. `to` is the new name of a rename. */
const NAMES = ['name', 'filename', 'title', 'to'];

/** The name of the record, where the data holds it. A move between states has `to` too, which names no record. */
export function recordNameOf(data: unknown, move = false): string | undefined {
  if (!isRecord(data)) return undefined;
  for (const key of move ? NAMES.filter((name) => name !== 'to') : NAMES) {
    const value = data[key];
    if (typeof value === 'string' && value.trim() !== '' && !UUID.test(value)) return value;
  }
  return undefined;
}

export interface Compared {
  readonly field: string;
  readonly before: unknown;
  readonly after: unknown;
}

export interface Fact {
  readonly field: string;
  readonly value: unknown;
}

/** What only a developer reads: ids and the key of a setting. They stay in the technical details (UI-39). */
const TECHNICAL: ReadonlySet<string> = new Set([
  'key',
  'actorId',
  'targetId',
  'userId',
  'recordId',
  'requestId',
  'sessionId',
  'externalId',
  'tenantId',
  'reassignTo',
  'groupId',
]);

const isEmpty = (value: unknown): boolean =>
  value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

const isId = (value: unknown): boolean =>
  (typeof value === 'string' && UUID.test(value)) || (Array.isArray(value) && value.length > 0 && value.every(isId));

/** The pairs of the data that say what a value was and what it became. */
const PAIRS: readonly (readonly [string, string])[] = [
  ['old', 'new'],
  ['from', 'to'],
];

/** What an entry changed: the values with a before and an after, and the other facts of its data. */
export function changesOf(data: unknown): { readonly compared: readonly Compared[]; readonly facts: readonly Fact[] } {
  if (!isRecord(data)) return { compared: [], facts: [] };
  const pair = PAIRS.find(([before, after]) => before in data && after in data);
  const compared: Compared[] =
    pair === undefined ? [] : [{ field: 'value', before: data[pair[0]], after: data[pair[1]] }];
  const facts = Object.entries(data)
    .filter(([field]) => !TECHNICAL.has(field) && (pair === undefined || !pair.includes(field)))
    .filter(([, value]) => !isEmpty(value) && !isId(value))
    .map(([field, value]) => ({ field, value }));
  return { compared, facts };
}

const two = (value: number): string => String(value).padStart(2, '0');

/** The day of an instant where the person is, as `2026-03-09`. */
export function dayOf(at: string): string {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getFullYear())}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** The entries under the day that they happened, in the order that they came in. */
export function byDay<T extends { readonly at: string }>(
  entries: readonly T[],
): readonly { readonly day: string; readonly entries: readonly T[] }[] {
  const days = new Map<string, T[]>();
  for (const entry of entries) {
    const day = dayOf(entry.at);
    days.set(day, [...(days.get(day) ?? []), entry]);
  }
  return [...days].map(([day, list]) => ({ day, entries: list }));
}

export type Period = 'today' | '7' | '30' | 'custom';

export const PERIODS: readonly Period[] = ['today', '7', '30', 'custom'];

/** The filter of a period that is offered. A period of one's own comes from the two times that the person writes. */
export function periodOf(period: Period | undefined, now: Date): { readonly from?: string } {
  if (period === undefined || period === 'custom') return {};
  const from = new Date(now);
  if (period === 'today') from.setHours(0, 0, 0, 0);
  else from.setDate(from.getDate() - Number(period));
  return { from: from.toISOString() };
}
