/**
 * BieberKit
 *
 * @file        packages/transfer/src/translate.test.ts
 * @description Tests of the sentences of an import: the three languages say the same things with the same values, and every rule of the schema of every kind of field has one (IO-02, UI-40).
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

import { describe, expect, it } from 'vitest';
import { defineEntity, f } from '@bieberkit/data';
import { createAjv, issuesOf } from '@bieberkit/data/build';
import { toJsonSchema } from '@bieberkit/data/schema';
import { HttpError, ValidationFailed } from '@bieberkit/http';
import { CATALOG, LANGUAGES, problemsOf } from './translate.ts';
import type { MessageCatalog } from './translate.ts';

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((found) => found[1] ?? '').toSorted((a, b) => a.localeCompare(b));

const byName = (names: readonly string[]): string[] => names.toSorted((a, b) => a.localeCompare(b));

const Target = defineEntity({ name: 'say.Target', table: 'say_targets', fields: { id: f.id() } });

/** One field of each kind that a file can fill. */
const Thing = defineEntity({
  name: 'say.Thing',
  table: 'say_things',
  fields: {
    id: f.id(),
    string: f.string({ min: 2, max: 4 }),
    text: f.text({ max: 4 }),
    email: f.email(),
    oneOf: f.oneOf(['a', 'b']),
    int: f.int({ min: 2, max: 4 }),
    boolean: f.boolean(),
    date: f.date(),
    dateTime: f.dateTime(),
    decimal: f.decimal({ precision: 5, scale: 2 }),
    whole: f.decimal({ precision: 5, scale: 0 }),
    money: f.money({ currency: 'USD' }),
    optionalMoney: f.money({ currency: 'USD' }).optional(),
    belongsTo: f.belongsTo(() => Target),
    optionalOneOf: f.oneOf(['a', 'b']).optional(),
  },
});

const VALUES: readonly unknown[] = [
  null,
  true,
  1.5,
  1,
  99,
  '',
  'x',
  'much-too-long',
  {},
  [],
  { amount: 'x' },
  { amount: '1', currency: 'EUR' },
  { amount: '1', more: 1 },
];

/** The bodies that a write could send wrongly: each field with each of these values, a field too many and nothing at all. */
function bodies(): Record<string, unknown>[] {
  const keys = Object.keys(Object(toJsonSchema(Thing, 'create')['properties']));
  return [{}, { extra: 1 }, ...keys.flatMap((key) => VALUES.map((value) => ({ [key]: value })))];
}

describe('IO-02 the sentences of an import', () => {
  it('UI-40 are the same in the three languages, each with the same values in it', () => {
    expect(LANGUAGES).toEqual(['en', 'vi', 'zh']);
    const english = CATALOG['en'] ?? {};
    for (const language of LANGUAGES) {
      const sentences = CATALOG[language] ?? {};
      expect(byName(Object.keys(sentences)), `in ${language}`).toEqual(byName(Object.keys(english)));
      for (const [key, sentence] of Object.entries(sentences)) {
        expect(sentence.trim(), `the sentence ${language} ${key}`).not.toBe('');
        expect(placeholders(sentence), `the values of ${language} ${key}`).toEqual(placeholders(english[key] ?? ''));
      }
    }
  });

  it('IO-02 there is one for every rule that the schema of each kind of field can fail', () => {
    const ajv = createAjv();
    const seen = new Set<string>();
    const raw: string[] = [];
    for (const mode of ['create', 'update'] as const) {
      const validate = ajv.compile({ ...toJsonSchema(Thing, mode), $id: `urn:say:${mode}` });
      for (const body of bodies()) {
        if (validate(body)) continue;
        const issues = issuesOf(validate.errors).map((issue) => ({ ...issue, path: `body.${issue.path}` }));
        const said = problemsOf(new ValidationFailed(issues), 'vi') ?? [];
        expect(said.length, `for ${JSON.stringify(body)}`).toBeGreaterThan(0);
        for (const issue of issues) seen.add(issue.keyword);
        const english = new Set(issues.map((issue) => issue.message));
        raw.push(...said.filter((problem) => english.has(problem.message)).map((problem) => problem.message));
      }
    }
    expect([...new Set(raw)], 'the sentences that stayed as the validator writes them').toEqual([]);
    // What the schemas of the fields use, so that this test would notice if it stopped reaching one.
    for (const keyword of [
      'required',
      'additionalProperties',
      'type',
      'minLength',
      'maxLength',
      'minimum',
      'maximum',
      'enum',
      'const',
      'format',
      'pattern',
      'minProperties',
      'anyOf',
    ])
      expect([...seen], `the rule ${keyword}`).toContain(keyword);
  });

  it('SCH-09 a required text of white space only says that the value is required', () => {
    const validate = createAjv().compile({ ...toJsonSchema(Thing, 'update'), $id: 'urn:say:blank' });
    expect(validate({ text: '  ' })).toBe(false);
    expect(problemsOf(new ValidationFailed(issuesOf(validate.errors)), 'vi')).toMatchObject([
      { message: 'Cần có giá trị này.' },
    ]);
  });

  it('IO-02 say what is wrong once: the other branch of a value that may be empty is not said', () => {
    const validate = createAjv().compile({ ...toJsonSchema(Thing, 'update'), $id: 'urn:say:once' });
    expect(validate({ optionalMoney: { amount: '1.234' } })).toBe(false);
    const said = problemsOf(new ValidationFailed(issuesOf(validate.errors)), 'en');
    expect(said).toEqual([
      {
        column: 'optionalMoney.amount',
        code: 'HTTP_VALIDATION_FAILED',
        message: 'Write a number with at most 13 digits before the point and 2 after it.',
      },
    ]);
  });

  it('IO-02 keep the words of an error that nobody wrote a sentence for', () => {
    const error = new HttpError('SHOP_CLOSED', 422, 'The shop is closed today.', 'Come back.');
    expect(problemsOf(error, 'vi')).toEqual([{ code: 'SHOP_CLOSED', message: 'The shop is closed today.' }]);
  });

  it('IO-02 take the sentences that a transfer declares, with their values, before their own', () => {
    const own: MessageCatalog = {
      en: { SHOP_CLOSED: 'Closed until {day}.' },
      vi: { SHOP_CLOSED: 'Đóng cửa đến {day}.' },
    };
    const error = Object.assign(new HttpError('SHOP_CLOSED', 422, 'The shop is closed.', 'Wait.'), {
      params: { day: 'Monday' },
    });
    expect(problemsOf(error, 'vi', own)?.[0]?.message).toBe('Đóng cửa đến Monday.');
    // A language that the transfer does not have is said in its English.
    expect(problemsOf(error, 'zh', own)?.[0]?.message).toBe('Closed until Monday.');
    expect(problemsOf(error, 'vi-VN', own)?.[0]?.message).toBe('Đóng cửa đến Monday.');
    expect(problemsOf(error, undefined, own)?.[0]?.message).toBe('Closed until Monday.');
  });

  it('IO-02 never leave a value of a sentence unfilled', () => {
    const own: MessageCatalog = { en: { SHOP_CLOSED: 'Closed until {day}.' } };
    const error = new HttpError('SHOP_CLOSED', 422, 'The shop is closed.', 'Wait.');
    expect(problemsOf(error, 'en', own)?.[0]?.message).toBe('The shop is closed.');
  });

  it('MOD-17 pass on an error that is a bug, so that the job tries it again', () => {
    expect(problemsOf(new Error('boom'), 'vi')).toBeUndefined();
  });
});
