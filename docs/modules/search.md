<!--
  BieberKit

  @file        docs/modules/search.md
  @description Module spec of @bieberkit/search: the search contract, the database driver with its token table, the job that indexes every write, and reindex.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# @bieberkit/search

- Package: `@bieberkit/search`
- Layer: contracts (it may import `@bieberkit/core`, `@bieberkit/data` and `@bieberkit/queue`)
- Spec sections: 15.7 (SR-01, SR-02), DATA-09, DATA-21, Q-01, MOD-18
- Status: **Built on 2026-12-18.** ADR 0061 (Proposed) records the token table.

## Purpose

Finds a record by the start of any word of its searchable fields, across entities, in the tenant of the caller: "nguyen lan" finds "Nguyễn Thị Lan". It keeps the words right with a job that every write event starts. It does not rank, does not segment Chinese, Japanese or Thai text, and does not read the data of a hit: that comes from the read path of the entity, which checks the permissions of the person.

The filter `q` of a list (UI-11) is another feature and does not use this package: it is the start of the whole text of one field, answered in the request that writes it.

## Public API

```ts
interface SearchEngine {
  readonly driver: string
  index(document: { entity, id, tenantId?, fields: Record<string, string | null | undefined> }): Promise<void>   // replaces the words of the record
  remove(record: { entity, id }): Promise<void>                                                                   // in any tenant; nothing if it is not there
  query(query: { text, tenantId?, entities?, limit? }): Promise<{ entity, id }[]>
}
createDatabaseSearch(db, { log? }): SearchEngine          // the `database` driver
createSearchIndexing({ db, schemas, engine }): { job, subscriptions, reindex(entity, { batch? }) }
tokensOf(text, limit?): string[]                          // the words of a text
searchMigrationSteps, SEARCH_PLUGIN, TOKENS_TABLE         // the table, for the migrator
INDEX_JOB = 'search.index'
// the service of the container: services.search
```

## Behavior

1. **SR-01 Words.** A text is folded as a `ci_ai` field is (`fold` of `@bieberkit/data`) and cut at every character that is not a letter or a digit. A word has at most 64 characters, a record keeps at most 200 distinct words, and a query uses its first 8 words. A run of CJK text is one word.
2. **SR-01 Query.** Every word of the query starts one of the words of the record. The answer is the newest records first (the UUIDv7 order), 20 by default and at most 100. A text with no word finds nothing. No sign of a person's text is a pattern.
3. **SR-01 Tenants.** `query` reads the rows of `tenantId` and those of entities that have no tenant, and only the entities in `entities` (an empty list finds nothing). Whoever calls it passes the entities that the person may read, and reads the hits through the read path of each entity, which applies the row scope and the permissions of the person and drops what it does not return.
4. **SR-02 The job.** `search.index` takes `{ entity, id }`, reads the record as it is now (the tenant filter of the job; a tenant entity written with no tenant is read with `asSystem`, which is audited), writes its words in one transaction (the old removed, the new inserted), and removes them when the record is gone or soft-deleted. It does not read the event, so it is idempotent and does not depend on the order of deliveries (Q-01). It reads the version again after writing, and writes again when the record moved, up to three reads, so that the words that stay are the last ones.
5. **SR-02 Events.** An entity that has a searchable string, email or text field that is not encrypted subscribes its `created`, `updated` and `deleted` events to the job. An entity with none has no subscription.
6. **Reindex.** `reindex(entity)` pages through the rows in the tenant of the caller, indexes each and answers their number. For the rows written before search was on, and for a change of the searchable fields.
7. **The table.** `bk_search_tokens(tenant_id, entity, record_id, token)`, primary key in that order of the record first, `tenant_id` the empty text for an entity with no tenant. The lookup index `(tenant_id, token)` is read by `like 'word%'` on SQLite (`nocase`), PostgreSQL (`varchar_pattern_ops`) and MySQL.

## Errors

| Code                    | Status | Fix                                                                                   |
| ----------------------- | ------ | ------------------------------------------------------------------------------------- |
| `SEARCH_RECORD_INVALID` | 500    | Pass the name of the entity (1 to 200 characters) and the id of the record (1 to 36). |
| `SEARCH_ENTITY_UNKNOWN` | 404    | `reindex` of an entity with no searchable text: mark a field with `.searchable()`.    |

## Configuration

None. The driver is the database of the project.

## Tests

SR-01 on SQLite, PostgreSQL and MySQL: `packages/testing/src/search-index.dialects.test.ts` (words by prefix, tenants, entities, order and limit, replace and remove) and `search-plan.dialects.test.ts` (the query reads the index of the words; the plain index of PostgreSQL fails it). SR-02: `search-job.dialects.test.ts` (created, updated, deleted and soft deleted, tenants, repeated and raced jobs, reindex) and the case of `packages/server/src/boot.test.ts` (a booted server). The words: `packages/search/src/tokens.test.ts`.

## Open questions

- A command `bieberkit search:reindex`, and a reindex when the searchable fields of an entity change.
- A search route and a search box of the admin: this package gives the engine and the service, not the screen.
- The queue gives one job to an event. Search takes the entity events, so a webhook (WH-01) or a workflow (WF-02) that wants the same events needs the queue to fan an event out to several jobs.
- Ranking, fuzzy matching (the `pg_trgm` driver) and a dedicated engine are plugins of SR-02.
