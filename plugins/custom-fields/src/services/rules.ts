/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/services/rules.ts
 * @description The rules of a custom field that need no database: a key, the options of a select, the check of a value and the reading of a filter value (CF-02, CF-03, CF-05).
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

import type { FieldType, ValueProblem } from './types.ts';

export const KEY: RegExp = /^[a-z][A-Za-z0-9]{0,39}$/;
export const TEXT_MAX = 4000;
export const OPTIONS_MAX = 50;
export const OPTION_LENGTH = 100;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const NUMBER = /^-?\d+(?:\.\d+)?$/;

export interface Rule {
  readonly key: string;
  readonly type: FieldType;
  readonly options: readonly string[] | null;
  readonly required: boolean;
  readonly archived: boolean;
}

/** A date as `YYYY-MM-DD` that exists on the calendar. */
export function isDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const found = DATE.exec(value);
  if (found === null) return false;
  const year = Number(found[1]);
  const month = Number(found[2]);
  const day = Number(found[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const wrongType: Readonly<Record<FieldType, string>> = {
  text: `Must be text of at most ${String(TEXT_MAX)} characters.`,
  number: 'Must be a number.',
  date: 'Must be a date as YYYY-MM-DD.',
  boolean: 'Must be true or false.',
  select: 'Must be one of the options of the field.',
};

/** Whether `value` fits the type of a rule. A value of `null` is the caller's to judge: it means no value. */
export function fits(rule: Pick<Rule, 'type' | 'options'>, value: unknown): boolean {
  switch (rule.type) {
    case 'text':
      return typeof value === 'string' && value.length <= TEXT_MAX;
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'date':
      return isDate(value);
    case 'boolean':
      return typeof value === 'boolean';
    default:
      return typeof value === 'string' && (rule.options?.includes(value) ?? false);
  }
}

/**
 * The problems of the values of a record. A key with a definition, archived or not, must fit its type. A key with none was never a
 * field, or was purged, and is refused. A key that is required needs a value unless its definition is archived.
 */
export function problemsOf(rules: readonly Rule[], values: Readonly<Record<string, unknown>>): ValueProblem[] {
  const out: ValueProblem[] = [];
  const known = new Set(rules.map((rule) => rule.key));
  for (const key of Object.keys(values)) {
    if (!known.has(key)) out.push({ key, message: 'Is not a custom field of this entity.' });
  }
  for (const rule of rules) {
    const value = values[rule.key];
    if (value === undefined || value === null) {
      if (rule.required && !rule.archived) out.push({ key: rule.key, message: 'Is required.' });
      continue;
    }
    // White space only is no value of a required text (SCH-09).
    if (rule.required && !rule.archived && typeof value === 'string' && value !== '' && value.trim() === '') {
      out.push({ key: rule.key, message: 'Is required.' });
      continue;
    }
    if (!fits(rule, value)) out.push({ key: rule.key, message: wrongType[rule.type] });
  }
  return out;
}

/** What a filter says, read as the value of the type. `undefined` when it does not fit. */
export function filterValue(rule: Pick<Rule, 'type' | 'options'>, text: string): string | number | boolean | undefined {
  switch (rule.type) {
    case 'text':
      return text.length >= 1 && text.length <= 255 ? text : undefined;
    case 'number':
      return NUMBER.test(text) && Number.isFinite(Number(text)) ? Number(text) : undefined;
    case 'date':
      return isDate(text) ? text : undefined;
    case 'boolean':
      return text === 'true' ? true : text === 'false' ? false : undefined;
    default:
      return rule.options?.includes(text) === true ? text : undefined;
  }
}

/** The options of a select, checked: 1 to 50 distinct values of 1 to 100 characters. `undefined` when they are fine. */
export function optionsProblem(type: FieldType, options: readonly string[] | undefined): string | undefined {
  if (type !== 'select') return options === undefined ? undefined : 'Only a select field has options.';
  if (options === undefined || options.length === 0 || options.length > OPTIONS_MAX)
    return `A select field has 1 to ${String(OPTIONS_MAX)} options.`;
  if (new Set(options).size !== options.length) return 'The options of a select field are all different.';
  if (options.some((option) => option.length === 0 || option.length > OPTION_LENGTH))
    return `An option has 1 to ${String(OPTION_LENGTH)} characters.`;
  return undefined;
}
