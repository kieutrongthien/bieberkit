/**
 * BieberKit
 *
 * @file        packages/data/src/schema/retention.ts
 * @description The retention rule of an entity and the placeholders of anonymization: how a period is read, which fields it may count from, and what replaces a personal value (PDP-03, PDP-04).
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

import type { EntityDef } from './define-entity.ts';
import type { FieldDef } from './fields.ts';

export type RetentionUnit = 'days' | 'months' | 'years';
export type RetentionAction = 'anonymize' | 'delete';

/** What a project writes on `defineEntity`. */
export interface RetentionOptions {
  /** `<n> days`, `<n> months` or `<n> years`, with a whole `n` of at least 1. */
  readonly after: string;
  /** A date field of the entity, or `createdAt` or `updatedAt`. Defaults to `updatedAt`. */
  readonly from?: string;
  readonly action: RetentionAction;
}

/** The rule as the entity keeps it: the period is read once. */
export interface Retention {
  readonly count: number;
  readonly unit: RetentionUnit;
  readonly from: string;
  readonly action: RetentionAction;
}

const PERIOD = /^([1-9][0-9]{0,3}) (day|days|month|months|year|years)$/;
const DATE_KINDS: readonly FieldDef['kind'][] = ['date', 'dateTime', 'createdAt', 'updatedAt'];
const SAMPLE_ID = '00000000-0000-7000-8000-000000000000';

/** Reads `24 months`. `undefined` when the text is not a period. */
export function parsePeriod(text: unknown): { readonly count: number; readonly unit: RetentionUnit } | undefined {
  if (typeof text !== 'string') return undefined;
  const found = PERIOD.exec(text);
  if (found === null) return undefined;
  const unit = `${found[2] ?? ''}${found[2]?.endsWith('s') === true ? '' : 's'}`;
  if (unit !== 'days' && unit !== 'months' && unit !== 'years') return undefined;
  return { count: Number(found[1]), unit };
}

/** The rule of `defineEntity`, with its period read. The caller has checked it. */
export function readRetention(options: RetentionOptions): Retention {
  const period = parsePeriod(options.after) ?? { count: 1, unit: 'days' as const };
  return Object.freeze({ ...period, from: options.from ?? 'updatedAt', action: options.action });
}

/** The retention rule of the entity, or `undefined` when it has none (PDP-04). */
export function retentionOf(entity: EntityDef<string>): Retention | undefined {
  return entity.retention;
}

/** Whether `from` can be counted from: a date field of the entity, or one of the two stamps that every row has. */
export function isRetentionClock(fields: Readonly<Record<string, FieldDef>>, from: string): boolean {
  if (from === 'createdAt' || from === 'updatedAt') return true;
  const def = Object.hasOwn(fields, from) ? fields[from] : undefined;
  return def !== undefined && DATE_KINDS.includes(def.kind);
}

/** The instant before which a row is expired at `now` (epoch milliseconds). Months and years are calendar months and years. */
export function cutoffOf(retention: Pick<Retention, 'count' | 'unit'>, now: number): Date {
  const at = new Date(now);
  if (retention.unit === 'days') return new Date(now - retention.count * 86_400_000);
  const months = retention.unit === 'years' ? retention.count * 12 : retention.count;
  at.setUTCMonth(at.getUTCMonth() - months);
  return at;
}

/** The rule in words, for the inventory: `24 months from updatedAt, anonymize`. */
export function describeRetention(retention: Retention | undefined): string {
  return retention === undefined
    ? 'none'
    : `${String(retention.count)} ${retention.unit} from ${retention.from}, ${retention.action}`;
}

/**
 * What replaces the value of a `pii` field when its row is anonymized: `null` for an optional field, else a placeholder of its kind.
 * A unique value carries the id of the row, so two rows stay two values. `undefined` for a required field of a kind that has none.
 */
export function placeholderOf(def: FieldDef, id: string): string | null | undefined {
  if (def.optional === true) return null;
  switch (def.kind) {
    case 'email':
      return `removed+${id}@invalid`;
    case 'string':
      return def.unique === true ? `removed-${id}` : '[removed]';
    case 'text':
      return '[removed]';
    default:
      return undefined;
  }
}

/** Why a `pii` field cannot be anonymized, or `undefined` when it can. */
export function placeholderProblem(def: FieldDef): string | undefined {
  const placeholder = placeholderOf(def, SAMPLE_ID);
  if (placeholder === undefined) return 'is required and of a kind that has no placeholder';
  if (placeholder !== null && def.max !== undefined && placeholder.length > def.max)
    return `has a maximum of ${String(def.max)}, which is shorter than its placeholder`;
  return undefined;
}

/** The entity keeps a mark of when its row was anonymized: it has a rule that anonymizes, or a subject field that a deletion follows. */
export function anonymizes(entity: {
  readonly retention?: Retention | undefined;
  readonly subjectField?: string | undefined;
}): boolean {
  return entity.retention?.action === 'anonymize' || entity.subjectField !== undefined;
}
