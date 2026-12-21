/**
 * BieberKit
 *
 * @file        packages/testing/src/search-index.dialects.test.ts
 * @description Tests of the database driver of the search on the three dialects: words by prefix, tenants, entities, order, the limit, and a write that replaces the words of a record (SR-01).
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
import type { SearchEngine } from '@bieberkit/search';
import type { Database } from '@bieberkit/data/orm';
import { describeDialects } from './index.ts';

const T1 = '0190f6b2-7c4e-7000-8000-0000000000a1';
const T2 = '0190f6b2-7c4e-7000-8000-0000000000a2';
// Ids of UUIDv7 order: a higher one is newer.
const id = (n: number): string => `0190f6b2-7c4e-7000-8000-${String(n).padStart(12, '0')}`;

const person = (n: number, name: string, tenantId: string | null = T1) => ({
  entity: 'crm.Person',
  id: id(n),
  ...(tenantId === null ? {} : { tenantId }),
  fields: { name },
});

const ids = async (
  search: SearchEngine,
  text: string,
  rest: { tenantId?: string; entities?: string[]; limit?: number } = {},
) => (await search.query({ text, tenantId: T1, ...rest })).map((hit) => hit.id);

describeDialects('SR-01 the database driver of the search', ({ open }) => {
  async function engine(): Promise<{ db: Database; search: SearchEngine }> {
    const db = await open([]);
    return { db, search: createDatabaseSearch(db) };
  }

  it('SR-01 "nguyen lan" finds "Nguyễn Thị Lan", and so do the start of any of its words', async () => {
    const { search } = await engine();
    await search.index(person(1, 'Nguyễn Thị Lan'));
    await search.index(person(2, 'Trần Văn Minh'));
    for (const text of ['nguyen lan', 'lan', 'thi la', 'ng t l', 'NGUYỄN', 'Lan Nguyen'])
      expect({ text, found: await ids(search, text) }).toEqual({ text, found: [id(1)] });
    expect(await ids(search, 'zzz lan')).toEqual([]);
    expect(await ids(search, 'minh')).toEqual([id(2)]);
  });

  it('SR-01 a word is found by its start and not by its middle, and a query of signs finds nothing', async () => {
    const { search } = await engine();
    await search.index(person(1, 'Nguyễn Thị Lan'));
    expect(await ids(search, 'guyen')).toEqual([]);
    expect(await ids(search, '%')).toEqual([]);
    expect(await ids(search, '_')).toEqual([]);
    expect(await ids(search, '   ')).toEqual([]);
    expect(await ids(search, "n'; drop table bk_search_tokens; --")).toEqual([]);
    expect(await ids(search, 'nguyen')).toEqual([id(1)]);
  });

  it('SR-01 a tenant reads its own words and those of the entities that have no tenant, and no other tenant', async () => {
    const { search } = await engine();
    await search.index(person(1, 'Lan Anh', T1));
    await search.index(person(2, 'Lan Chi', T2));
    await search.index(person(3, 'Lan Dung', null));
    expect(await ids(search, 'lan', { tenantId: T1 })).toEqual([id(3), id(1)]);
    expect(await ids(search, 'lan', { tenantId: T2 })).toEqual([id(3), id(2)]);
    expect((await search.query({ text: 'lan' })).map((hit) => hit.id)).toEqual([id(3)]);
  });

  it('SR-01 only the entities that the caller names are read, and none named is none found', async () => {
    const { search } = await engine();
    await search.index(person(1, 'Lan Anh'));
    await search.index({ entity: 'crm.Company', id: id(2), tenantId: T1, fields: { name: 'Lan Corp' } });
    expect(await ids(search, 'lan')).toEqual([id(2), id(1)]);
    expect(await ids(search, 'lan', { entities: ['crm.Company'] })).toEqual([id(2)]);
    expect(await ids(search, 'lan', { entities: [] })).toEqual([]);
    expect((await search.query({ text: 'lan', tenantId: T1 })).map((hit) => hit.entity)).toEqual([
      'crm.Company',
      'crm.Person',
    ]);
  });

  it('SR-01 the newest record comes first, the limit holds, and a limit above 100 is 100', async () => {
    const { search } = await engine();
    for (let n = 1; n <= 150; n += 1) await search.index(person(n, `Lan ${String(n)}`));
    expect(await ids(search, 'lan', { limit: 3 })).toEqual([id(150), id(149), id(148)]);
    expect(await ids(search, 'lan')).toHaveLength(20);
    expect(await ids(search, 'lan', { limit: 1000 })).toHaveLength(100);
  });

  it('SR-01 the words of all the fields of a record are found, and a changed text drops its old words', async () => {
    const { search } = await engine();
    await search.index({ entity: 'crm.Person', id: id(1), tenantId: T1, fields: { name: 'Lan', note: 'Hà Nội' } });
    expect(await ids(search, 'ha noi')).toEqual([id(1)]);
    await search.index({ entity: 'crm.Person', id: id(1), tenantId: T1, fields: { name: 'Mai', note: null } });
    expect(await ids(search, 'lan')).toEqual([]);
    expect(await ids(search, 'noi')).toEqual([]);
    expect(await ids(search, 'mai')).toEqual([id(1)]);
  });

  it('SR-01 indexing a record twice leaves the same words, and removing it leaves none', async () => {
    const { db, search } = await engine();
    await search.index(person(1, 'Lan Anh'));
    await search.index(person(1, 'Lan Anh'));
    const count = async (): Promise<number> => {
      const rows: { n: number | string }[] = await db.orm.em
        .getConnection()
        .execute('select count(*) as n from bk_search_tokens');
      return Number(rows[0]?.n);
    };
    expect(await count()).toBe(2);
    await search.remove({ entity: 'crm.Person', id: id(1) });
    expect(await count()).toBe(0);
    await search.remove({ entity: 'crm.Person', id: id(1) });
    expect(await ids(search, 'lan')).toEqual([]);
  });

  it('SR-01 a text with no word leaves the record with no words, and it is found by nothing', async () => {
    const { search } = await engine();
    await search.index(person(1, 'Lan'));
    await search.index(person(1, '--- !!!'));
    expect(await ids(search, 'lan')).toEqual([]);
  });

  it('SR-01 a query uses its first 8 words, so a long text is not a long query', async () => {
    const { search } = await engine();
    await search.index(person(1, 'a b c d e f g h'));
    expect(await ids(search, 'a b c d e f g h')).toEqual([id(1)]);
    expect(await ids(search, 'a b c d e f g h zzz')).toEqual([id(1)]);
  });

  it('SR-01 making the engine runs no query, so an engine that is never used cannot fail on a closed database', async () => {
    const queries: string[] = [];
    const db = await open([], { queryLog: (text) => void queries.push(text) });
    queries.length = 0;
    createDatabaseSearch(db);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(queries).toEqual([]);
  });
});
