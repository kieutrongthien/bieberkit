/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/cells.ts
 * @description A value of a field written as a person reads it, for the lists and pages of the entities of a project (UI-39).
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

/** What a value is written with, in the language of the admin and the zone of the person. */
export interface CellWords {
  readonly locale: string;
  readonly timeZone: string;
  readonly yes: string;
  readonly no: string;
  /** An amount with its currency. */
  readonly money: (amount: string, currency: string) => string;
  /** The name of a choice of a `oneOf` or a state. */
  readonly choice: (value: string) => string;
}

const dateOf = (value: string): Date | undefined => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const isMoney = (value: object): boolean => 'amount' in value && 'currency' in value;

export function cellText(words: CellWords, field: { readonly kind: string }, value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? words.yes : words.no;
  if (typeof value === 'object') {
    return isMoney(value)
      ? words.money(String(Reflect.get(value, 'amount')), String(Reflect.get(value, 'currency')))
      : JSON.stringify(value);
  }
  if (typeof value !== 'string') return typeof value === 'number' || typeof value === 'bigint' ? String(value) : '';
  if (field.kind === 'oneOf' || field.kind === 'state') return words.choice(value);
  if (field.kind === 'date' || field.kind === 'dateTime') {
    const date = dateOf(value);
    if (date === undefined) return value;
    // A date has no zone: it is the same day everywhere.
    return new Intl.DateTimeFormat(words.locale, {
      dateStyle: 'medium',
      ...(field.kind === 'dateTime' ? { timeStyle: 'short', timeZone: words.timeZone } : { timeZone: 'UTC' }),
    }).format(date);
  }
  return value;
}
