/**
 * BieberKit
 *
 * @file        packages/testing/src/filter-values.dialects.test.ts
 * @description Tests on three dialects that a filter with a value that a column cannot hold is a refusal of the request, and not an error of the database (SEC-04).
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

/* oxlint-disable vitest/no-disabled-tests -- a dialect without a server is a skipped suite on purpose. */

import { expect, it } from 'vitest';
import { defineModule } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';
import { createTestApp } from './app.ts';
import { describeDialects } from './database.ts';

const BOOKS = '/api/v1/lib/books';

const Book: EntityDef<'lib.Book'> = defineEntity({
  name: 'lib.Book',
  table: 'lib_books',
  fields: {
    id: f.id(),
    pages: f.int({ min: 0 }).default(1).index().aggregatable(),
    day: f.date().optional().index(),
    at: f.dateTime().optional().index(),
  },
  api: { list: true, create: true },
});

describeDialects('SEC-04 the values of a filter', ({ open }) => {
  it('SEC-04 a value that the column cannot hold is a 400, and one at the edge is an answer', async () => {
    const app = await createTestApp({ modules: [defineModule({ name: 'lib', entities: [Book] })], open });
    const admin = await app.actingAs(app.newUser(), ['admin']);
    const made = await admin.post(BOOKS, { pages: 3, day: '2028-02-29', at: '2026-01-02T00:00:00.000Z' });
    expect(made.status).toBe(201);

    const endless = '9'.repeat(400);
    const refused = [
      `filter[pages][eq]=${endless}`,
      `filter[pages][gt]=-${endless}`,
      `filter[pages][in]=3,${endless}`,
      'filter[day][eq]=yesterday',
      'filter[day][gt]=',
      'filter[day][gt]=2026-02-29',
      'filter[day][lt]=2026-13-01',
      'filter[day][lt]=0000-01-01',
      'filter[day][lt]=99999-01-01',
      'filter[at][gt]=0000-01-01T00:00:00Z',
      'filter[at][lt]=-000001-01-01T00:00:00Z',
      'filter[at][gt]=%2B275000-01-01T00:00:00Z',
      'filter[createdAt][lt]=%2B275000-01-01T00:00:00Z',
    ];
    const answers: Record<string, unknown> = {};
    for (const query of refused) {
      const reply = await admin.get(`${BOOKS}?${query}`);
      answers[query] = [reply.status, reply.body['code']];
    }
    expect(answers).toEqual(Object.fromEntries(refused.map((query) => [query, [400, 'DATA_QUERY_INVALID']])));
    const sum = await admin.get(`${BOOKS}/aggregate?sum=pages&filter[pages][eq]=${endless}`);
    expect([sum.status, sum.body['code']]).toEqual([400, 'DATA_QUERY_INVALID']);

    // A number that is larger than the column takes is still a number to compare with.
    const taken: Readonly<Record<string, number>> = {
      'filter[pages][lt]=99999999999999999999999': 1,
      'filter[pages][eq]=99999999999999999999999': 0,
      'filter[pages][gte]=-2147483649': 1,
      'filter[day][eq]=2028-02-29': 1,
      'filter[day][gte]=0001-01-01': 1,
      'filter[day][lte]=9999-12-31': 1,
      'filter[day][null]=false': 1,
      'filter[at][gte]=0001-01-02T00:00:00Z': 1,
      'filter[at][lte]=9999-12-30T00:00:00Z': 1,
      'filter[at][gt]=2026-01-01': 1,
    };
    const found: Record<string, unknown> = {};
    for (const query of Object.keys(taken)) {
      const reply = await admin.get(`${BOOKS}?${query}`);
      const data = reply.body['data'];
      found[query] = Array.isArray(data) ? data.length : reply.status;
    }
    expect(found).toEqual(taken);
    await app.close();
  });
});
