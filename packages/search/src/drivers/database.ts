/**
 * BieberKit
 *
 * @file        packages/search/src/drivers/database.ts
 * @description The database driver of the search: the words of each record in a token table, read by the start of a word and kept apart by tenant (SR-01).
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

import { rawKysely, retryOnDeadlock } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { searchError } from '../contract.ts';
import type { SearchDocument, SearchEngine, SearchHit, SearchQuery, SearchRecord } from '../contract.ts';
import { TOKENS_TABLE } from '../tables.ts';
import { tokensOf } from '../tokens.ts';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
/** A longer query is cut to this many words, so that a pasted text is not a query of a hundred joins. */
const MAX_QUERY_WORDS = 8;

function check(record: SearchRecord): void {
  if (record.entity === '' || record.entity.length > 200 || record.id === '' || record.id.length > 36) {
    throw searchError(
      'SEARCH_RECORD_INVALID',
      500,
      'A record of the index has an entity of 1 to 200 characters and an id of 1 to 36.',
      'Pass the name of the entity, such as crm.Person, and the id of the record.',
    );
  }
}

export interface DatabaseSearchOptions {
  /** Hears each query that is read, with its placeholders and their values, for a test that looks at the plan and for a diagnosis. */
  readonly log?: (statement: string, parameters: readonly unknown[]) => void;
}

/** The search on the database of the project, with the table of `searchMigrationSteps`. Its reads name the tenant themselves. */
export function createDatabaseSearch(db: Database, options: DatabaseSearchOptions = {}): SearchEngine {
  // Opened at the first use, so that an engine that is never used does not touch the database, and one that outlives it fails nowhere.
  let opened: ReturnType<typeof rawKysely> | undefined;
  const kysely = (): ReturnType<typeof rawKysely> => (opened ??= rawKysely(db));

  return {
    driver: 'database',

    async index(document: SearchDocument): Promise<void> {
      check(document);
      const text = Object.values(document.fields)
        .filter((value): value is string => typeof value === 'string')
        .join(' ');
      const words = tokensOf(text);
      const tenant = document.tenantId ?? '';
      const trx = await kysely();
      await retryOnDeadlock(() =>
        trx.transaction().execute(async (tx) => {
          await tx
            .deleteFrom(TOKENS_TABLE)
            .where('entity', '=', document.entity)
            .where('record_id', '=', document.id)
            .execute();
          if (words.length === 0) return;
          // Two runs for one record may meet here: the one that comes second finds the rows there already and leaves them.
          const insert = tx
            .insertInto(TOKENS_TABLE)
            .values(
              words.map((token) => ({ tenant_id: tenant, entity: document.entity, record_id: document.id, token })),
            );
          await (
            db.dialect === 'mysql' ? insert.ignore() : insert.onConflict((conflict) => conflict.doNothing())
          ).execute();
        }),
      );
    },

    async remove(record: SearchRecord): Promise<void> {
      check(record);
      await (
        await kysely()
      )
        .deleteFrom(TOKENS_TABLE)
        .where('entity', '=', record.entity)
        .where('record_id', '=', record.id)
        .execute();
    },

    async query(query: SearchQuery): Promise<SearchHit[]> {
      const words = tokensOf(query.text, MAX_QUERY_WORDS);
      if (words.length === 0 || query.entities?.length === 0) return [];
      const limit = Math.min(Math.max(Math.trunc(query.limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT);
      // The records of the tenant, and those of the entities that have no tenant, which are the empty text.
      const tenants = query.tenantId === undefined || query.tenantId === '' ? [''] : [query.tenantId, ''];
      const reader = await kysely();
      // A word is a start of one of the words of the record, so a record is in the answer of each word, and in the answer of the query
      // when it is in all of them. A word holds letters and digits only, so the `like` is never a pattern of the person.
      const reads = words.map((word) => {
        const read = reader
          .selectFrom(TOKENS_TABLE)
          .select(['entity', 'record_id'])
          .where('tenant_id', 'in', tenants)
          .where('token', 'like', `${word}%`);
        return query.entities === undefined ? read : read.where('entity', 'in', [...query.entities]);
      });
      const [first, ...rest] = reads;
      if (first === undefined) return [];
      const joined = rest.reduce((all, next) => all.intersect(next), first);
      const ordered = joined.orderBy('record_id', 'desc').orderBy('entity', 'asc').limit(limit);
      if (options.log !== undefined) {
        const compiled = ordered.compile();
        options.log(compiled.sql, compiled.parameters);
      }
      const rows = await ordered.execute();
      return rows.map((row) => ({ entity: String(row['entity']), id: String(row['record_id']) }));
    },
  };
}
