/**
 * BieberKit
 *
 * @file        packages/testing/src/search-plan.dialects.test.ts
 * @description The query of the search reads the index of the words and does not scan the token table, on the three dialects (SR-01).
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

import { expect, it } from 'vitest';
import { createDatabaseSearch } from '@bieberkit/search';
import { rawKysely } from '@bieberkit/data/orm';
import { analyze, describeDialects, fullScans, planOf } from './index.ts';

const TENANT = '0190f6b2-7c4e-7000-8000-0000000000a1';
const ROWS = 20_000;

const inline = (statement: string, parameters: readonly unknown[]): string => {
  let at = 0;
  return statement.replaceAll(/\?|\$\d+/g, () => {
    const value = parameters[at++];
    return typeof value === 'number' ? String(value) : `'${String(value).replaceAll("'", "''")}'`;
  });
};

describeDialects('SR-01 the plan of the search query', ({ open, dialect }) => {
  it('SR-01 the words of a query are read from the index of the words', { timeout: 120_000 }, async () => {
    const queries: string[] = [];
    const db = await open([]);
    const search = createDatabaseSearch(db, { log: (text, values) => void queries.push(inline(text, values)) });
    const kysely = await rawKysely(db);
    for (let from = 0; from < ROWS; from += 1000) {
      const rows = Array.from({ length: 1000 }, (_, n) => ({
        tenant_id: TENANT,
        entity: 'crm.Person',
        record_id: `0190f6b2-7c4e-7000-8000-${String(from + n).padStart(12, '0')}`,
        token: `item${String(from + n)}`,
      }));
      await kysely.insertInto('bk_search_tokens').values(rows).execute();
    }
    await search.index({
      entity: 'crm.Person',
      id: '0190f6b2-7c4e-7000-8000-999999999999',
      tenantId: TENANT,
      fields: { name: 'Nguyễn Lan' },
    });
    await analyze(db, 'bk_search_tokens');
    queries.length = 0;
    expect(await search.query({ text: 'nguyen lan', tenantId: TENANT })).toHaveLength(1);
    const select = queries.find((text) => /from\s+["`]?bk_search_tokens\b/i.test(text) && /intersect/i.test(text));
    expect(select, `no query was logged: ${queries.join(' | ').slice(0, 300)}`).toBeDefined();
    const plan = await planOf(db, String(select));
    // MySQL reads the answer of an intersect from a temporary table, which is not a scan of the words.
    const scans = fullScans(plan, dialect).filter((line) => !line.startsWith('<'));
    expect({ plan, scans }).toEqual({ plan, scans: [] });
  });
});
