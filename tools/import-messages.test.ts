/**
 * BieberKit
 *
 * @file        tools/import-messages.test.ts
 * @description A guard: every code that writing a row of an import can refuse it with has a sentence in each language, or says why a row never meets it (IO-02, UI-40).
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

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATALOG, LANGUAGES } from '../packages/transfer/src/translate.ts';
import { PEOPLE_MESSAGES } from '../plugins/users/src/routes/people-messages.ts';

const ROOT = join(import.meta.dirname, '..');

/** The files whose code runs while a row is written: of an entity, and of a person. A new one is added here. */
const SOURCES = [
  ...['entity-routes', 'entity-access', 'conditions', 'files', 'problem'].map((name) => `packages/http/src/${name}.ts`),
  ...['references', 'mapper', 'subscriber', 'state-guard', 'version', 'localize', 'tenant', 'sequence'].map(
    (name) => `packages/data/src/orm/${name}.ts`,
  ),
  ...['user-service', 'role-service', 'admin-guard', 'authorizer'].map((name) => `packages/auth/src/${name}.ts`),
];

/** The codes of these files that a row of an import never meets, and why. */
const NEVER: Readonly<Record<string, string>> = {
  AUTH_ROLE_EXISTS: 'An import makes no role.',
  AUTH_ROLE_INVALID: 'An import makes and changes no role.',
  AUTH_ROLE_SYSTEM: 'An import renames, deletes and changes no role.',
  DATA_CURSOR_INVALID: 'An import pages through no list.',
  DATA_LOCALE_INVALID: 'The write of a row carries no header, so its locale is the default.',
  DATA_VERSION_INVALID: 'The version of a row that is overwritten is the one that the import read.',
  HTTP_BULK_TOO_LARGE: 'Rows are written one at a time.',
  HTTP_FIELDS_INVALID: 'It refuses the `fields` parameter of a read, which an import does not send.',
  HTTP_PAGE_TOO_DEEP: 'An import pages through no list.',
  HTTP_PRECONDITION_REQUIRED:
    'It is about the `If-Match` header of a request. An import writes with the version that it read.',
  USERS_EXTERNAL_INVALID: 'A file names no external identity.',
  USERS_NOT_INVITED: 'An import sends no invitation again.',
  USERS_QUERY_INVALID: 'An import lists no users.',
};

const RAISED = /'((?:AUTH|AUTHZ|USERS|ROLES|GROUPS|DATA|HTTP)_[A-Z0-9_]+)',\s*(\d{3})\b/g;

/** The codes that these files refuse a request with. A status of 500 or more is a bug: the job tries again and says no row. */
function refusals(): Map<string, string> {
  const found = new Map<string, string>();
  for (const file of SOURCES)
    for (const match of readFileSync(join(ROOT, file), 'utf8').matchAll(RAISED))
      if (Number(match[2]) < 500) found.set(match[1] ?? '', file);
  return found;
}

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((found) => found[1] ?? '').toSorted((a, b) => a.localeCompare(b));

const byName = (names: readonly string[]): string[] => names.toSorted((a, b) => a.localeCompare(b));

describe('IO-02 every refusal of a row has a sentence', () => {
  const codes = refusals();

  it('IO-02 finds the codes that it guards', () => {
    expect([...codes.keys()]).toEqual(
      expect.arrayContaining(['AUTHZ_DENIED', 'DATA_REFERENCE_NOT_VISIBLE', 'USERS_EMAIL_TAKEN', 'ROLES_ESCALATION']),
    );
  });

  it.each(LANGUAGES)('UI-40 in %s, or a reason why a row never meets the code', (language) => {
    const sentences = { ...CATALOG[language], ...PEOPLE_MESSAGES[language] };
    const missing = [...codes].filter(([code]) => !(code in sentences) && !(code in NEVER));
    expect(missing).toEqual([]);
  });

  it('IO-02 names no code that these files do not raise, and none that has a sentence, in the reasons', () => {
    const stale = Object.keys(NEVER).filter(
      (code) => !codes.has(code) || code in (CATALOG['en'] ?? {}) || code in (PEOPLE_MESSAGES['en'] ?? {}),
    );
    expect(stale).toEqual([]);
  });

  it('UI-40 the sentences of people are the same in the three languages, with the same values', () => {
    const english = PEOPLE_MESSAGES['en'] ?? {};
    for (const language of LANGUAGES) {
      const sentences = PEOPLE_MESSAGES[language] ?? {};
      expect(byName(Object.keys(sentences)), `in ${language}`).toEqual(byName(Object.keys(english)));
      for (const [key, sentence] of Object.entries(sentences))
        expect(placeholders(sentence), `the values of ${language} ${key}`).toEqual(placeholders(english[key] ?? ''));
    }
  });
});
