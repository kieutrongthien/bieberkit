/**
 * BieberKit
 *
 * @file        packages/transfer/src/translate.ts
 * @description Says what is wrong with a row of an import in the language of the admin: by the rule of the schema or the code of the error, with the values that go in the sentence (IO-02, UI-40).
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

import { EMAIL_PATTERN, UTC_INSTANT_PATTERN } from '@bieberkit/data/schema';
import type { ValidationIssue } from '@bieberkit/data/build';
import { describeError, ValidationFailed } from '@bieberkit/http';
import { en } from './messages/en.ts';
import { vi } from './messages/vi.ts';
import { zh } from './messages/zh.ts';

/** Sentences by language, then by key: `rule.<rule>`, `cell.<kind>` or the code of an error. */
export type MessageCatalog = Readonly<Record<string, Readonly<Record<string, string>>>>;

export const LANGUAGES: readonly string[] = ['en', 'vi', 'zh'];
export const CATALOG: MessageCatalog = { en, vi, zh };

/** What is wrong with a row, as it is kept and shown. */
export interface Problem {
  readonly column?: string;
  readonly code: string;
  readonly message: string;
}

type Params = Readonly<Record<string, unknown>>;

const NO_TRACE = '0'.repeat(32);
const LONGEST = 500;

/** The text of a label in a language, in the language without its region, or in English. */
export function labelOf(label: Readonly<Record<string, string>>, language: string | undefined, key: string): string {
  for (const code of [language, language?.split('-')[0], 'en'])
    if (code !== undefined && Object.hasOwn(label, code)) return label[code] ?? key;
  return key;
}

const own = (record: Readonly<Record<string, string>> | undefined, key: string): string | undefined =>
  record !== undefined && Object.hasOwn(record, key) ? record[key] : undefined;

const textOf = (value: unknown): string | undefined => {
  if (Array.isArray(value))
    return value
      .filter((item) => item !== null)
      .map(String)
      .join(', ');
  return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;
};

/** The sentence with its values in it, or nothing when one of them is not known. */
function filled(sentence: string, params: Params): string | undefined {
  let complete = true;
  const text = sentence.replaceAll(/\{(\w+)\}/g, (_found, name: string) => {
    const value = textOf(params[name]);
    complete &&= value !== undefined;
    return value ?? '';
  });
  return complete ? text.slice(0, LONGEST) : undefined;
}

/** The sentence of a key in the language: first the ones of the transfer, then the ones of this package, then their English. */
export function sentenceOf(
  key: string,
  params: Params,
  language: string | null | undefined,
  declared?: MessageCatalog,
): string | undefined {
  const base = language?.split('-')[0] ?? 'en';
  for (const code of [base, 'en']) {
    const sentence = own(declared?.[code], key) ?? own(CATALOG[code], key);
    if (sentence !== undefined) return filled(sentence, params);
  }
  return undefined;
}

const FORMATS: Readonly<Record<string, string>> = {
  email: 'email',
  date: 'date',
  'date-time': 'dateTime',
  uuid: 'uuid',
  money: 'money',
  json: 'json',
};

/** The shape of the patterns that `decimalPattern` of `@bieberkit/data` makes. */
const DECIMAL = /^\^-\?(?:\\d\{1,(\d+)\}|0)(?:\(\\\.\\d\{1,(\d+)\}\)\?)?\$$/;

/** The key of the sentence of a rule that failed, with the values for it. */
function ruleOf(issue: ValidationIssue): { readonly key: string; readonly params: Params } {
  const params = issue.params ?? {};
  if (issue.keyword === 'format') {
    const named = own(FORMATS, String(params['format']));
    return { key: `rule.${named ?? 'format'}`, params };
  }
  if (issue.keyword === 'pattern') {
    const pattern = String(params['pattern']);
    if (pattern === EMAIL_PATTERN) return { key: 'rule.email', params };
    if (pattern === UTC_INSTANT_PATTERN) return { key: 'rule.dateTime', params };
    const found = DECIMAL.exec(pattern);
    if (found !== null) return { key: 'rule.decimal', params: { whole: found[1] ?? '0', scale: found[2] ?? '0' } };
  }
  return { key: `rule.${issue.keyword}`, params };
}

/**
 * The issues that say something. A value that may be empty is `anyOf` its own schema and `null`: the validator then also says
 * that the value is not `null` and that it matches neither, which tells a person nothing when another issue says what is wrong.
 */
function telling(issues: readonly ValidationIssue[]): readonly ValidationIssue[] {
  const kept = issues.filter(
    (issue) => issue.keyword !== 'anyOf' && !(issue.keyword === 'type' && issue.params?.['type'] === 'null'),
  );
  return kept.length === 0 ? issues : kept;
}

/** The sentences of an error that a database raises, which has one code for two things. */
const DATABASE: Readonly<Record<string, string>> = {
  UniqueConstraintViolationException: 'conflict.unique',
  ForeignKeyConstraintViolationException: 'conflict.reference',
};

const columnOf = (path: string): { column?: string } => {
  const column = path.replace(/^body\.?/, '');
  return column === '' ? {} : { column: column.slice(0, 200) };
};

/**
 * The problems of a row that was refused, in the language, or `undefined` for a failure that is a bug or may pass: that is thrown
 * again. An error that nobody wrote a sentence for keeps its own words.
 */
export function problemsOf(
  error: unknown,
  language: string | null | undefined,
  declared?: MessageCatalog,
): Problem[] | undefined {
  const { problem, bug } = describeError(error, {
    traceId: NO_TRACE,
    instance: '/api/v1/transfers/imports',
    showFix: false,
  });
  if (bug) return undefined;
  const { code } = problem;
  if (error instanceof ValidationFailed && error.issues.length > 0) {
    const said = telling(error.issues).map((issue) => {
      const rule = ruleOf(issue);
      // A transfer may name a rule of its own, which is then the key itself.
      const message =
        sentenceOf(issue.keyword, issue.params ?? {}, language, declared) ??
        sentenceOf(rule.key, rule.params, language, declared) ??
        issue.message.slice(0, LONGEST);
      return { ...columnOf(issue.path), code, message };
    });
    return [...new Map(said.map((item) => [`${item.column ?? ''}\n${item.message}`, item])).values()];
  }
  const database = own(DATABASE, String(Reflect.get(Object(error), 'name')));
  const params: Params = Object(Reflect.get(Object(error), 'params'));
  return [
    {
      code,
      message: sentenceOf(database ?? code, params, language, declared) ?? problem.detail.slice(0, LONGEST),
    },
  ];
}
