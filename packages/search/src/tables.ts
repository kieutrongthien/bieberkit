/**
 * BieberKit
 *
 * @file        packages/search/src/tables.ts
 * @description The token table of the search and the steps that make it (SR-01, ADR 0061).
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

import { sql } from 'kysely';
import type { PluginMigrationStep } from '@bieberkit/data';

/** The name of this package in the ledger of plugin steps. */
export const SEARCH_PLUGIN = '@bieberkit/search';

export const TOKENS_TABLE = 'bk_search_tokens';

function step(id: string, up: PluginMigrationStep['up'], version = '0.1.0'): PluginMigrationStep {
  return { plugin: SEARCH_PLUGIN, version, id, kind: 'expand', up };
}

/**
 * The words of the records (version 0.1.0). `tenant_id` is the empty text for a record with no tenant, because a null in a key
 * is not unique on every dialect. The lookup index is made so that `like 'word%'` reads it: PostgreSQL needs a pattern operator
 * class for it, and SQLite reads a `like` from an index that is `nocase` (the words are lower case, so nothing else changes).
 */
export const searchMigrationSteps: readonly PluginMigrationStep[] = [
  step('tokens-create', async (trx) => {
    await trx.schema
      .createTable(TOKENS_TABLE)
      .addColumn('tenant_id', 'varchar(36)', (c) => c.notNull())
      .addColumn('entity', 'varchar(200)', (c) => c.notNull())
      .addColumn('record_id', 'varchar(36)', (c) => c.notNull())
      .addColumn('token', 'varchar(64)', (c) => c.notNull())
      // The record first, so that the words of one record, in whatever tenant, are one range of the key.
      .addPrimaryKeyConstraint('bk_search_tokens_pkey', ['entity', 'record_id', 'tenant_id', 'token'])
      .execute();
  }),
  step('tokens-lookup-index', async (trx, dialect) => {
    if (dialect === 'postgres') {
      await sql`create index bk_search_tokens_lookup on ${sql.table(TOKENS_TABLE)} (tenant_id, token varchar_pattern_ops)`.execute(
        trx,
      );
    } else if (dialect === 'sqlite') {
      await sql`create index bk_search_tokens_lookup on ${sql.table(TOKENS_TABLE)} (tenant_id, token collate nocase)`.execute(
        trx,
      );
    } else {
      await trx.schema
        .createIndex('bk_search_tokens_lookup')
        .on(TOKENS_TABLE)
        .columns(['tenant_id', 'token'])
        .execute();
    }
  }),
];
