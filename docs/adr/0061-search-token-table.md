<!--
  BieberKit

  @file        docs/adr/0061-search-token-table.md
  @description Decision record: the search contract with a database driver that keeps the words of each searchable field in a token table, filled by a job on every write event (SR-01, SR-02).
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

# 0061. Search: a contract with a token table

- Status: Proposed
- Date: 2026-12-18
- Deciders: Bieber Kieu
- Requirements: SR-01, SR-02, DATA-09, DATA-21, UI-11, Q-01, MOD-18, P1

## Context

SR-01 says that search is a contract with a `database` driver that matches the start of each word of a field, on a folded copy of the words kept in a token table: "nguyen lan" finds "Nguyễn Thị Lan". SR-02 says that fields marked `searchable()` are indexed by a job on every write event. `@bieberkit/search` is an empty stub.

What exists is the search of a list, `q` (UI-11): the folded text of a searchable field is kept in a shadow column, and a row matches when that text starts with the text of the person. It is the start of the whole field, not of a word: `q=lan` finds nothing in "Nguyễn Lan", and a test pins that. The master plan of M2.4 recommended changing SR-01 to describe the shadow column. That was based on the belief that the list already matches by word, which it does not, so the choice was put to the maintainer, who chose the token table on 2026-12-18.

Facts that bind the design: the ORM tenant filter does not apply to the raw queries that the framework tables use (DATA-09), so the driver filters by tenant itself. A queue event has one job (`QUEUE_SUBSCRIPTION_DUPLICATE`). Delivery is at least once and not in order (Q-01). PostgreSQL serves `LIKE 'x%'` from a btree only for the C collation or a pattern operator class (ADR 0008).

## Options

| Option                                     | For                                                                                      | Against                                                                                                              |
| ------------------------------------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| A. Token table and an index job            | SR-01 as written. Matches by the start of any word, across entities, with a plain index. | A table in each project, so a migration. Reads are eventually consistent: a word is findable after the job ran.      |
| B. Change SR-01 to the shadow column       | No new table. Least work.                                                                | "nguyen lan" never finds "Nguyễn Thị Lan", and SR-02 has nothing to index. Search stays a prefix of the whole field. |
| C. Per word on the shadow column with LIKE | No table.                                                                                | `LIKE '% w%'` has a leading wildcard, so it scans: the dialect test of UI-11 forbids that, and 20,000 rows show why. |

## Decision

Option A.

**Contract.** `@bieberkit/search` gives `SearchEngine`: `index(document)`, `remove(ref)` and `query({ text, tenantId, entities, limit })`, which answers hits `{ entity, id }`. The `database` driver is `createDatabaseSearch(db)`. A dedicated engine is a plugin that implements the same interface (SR-02); the `pg_trgm` driver is one of them and is not built here.

**Words.** A text is folded as a `ci_ai` field is (`fold`, the one function of `@bieberkit/data`: NFC, lower case, no combining marks, `đ` is `d`) and cut at every character that is not a letter or a digit. A word is at most 64 characters, a record keeps at most 200 distinct words, and a query has at most 8. A run of Chinese, Japanese or Thai text has no spaces and is one word, so it is found by its start only: segmenting is for an engine plugin.

**Table.** `bk_search_tokens(tenant_id, entity, record_id, token)`, whose primary key is the four columns, the record first, so that the words of one record are one range of the key and a record is removed by its entity and id alone. `tenant_id` is the empty text when the entity has no tenant, because a null in a key is not unique on every dialect. A second index on `(tenant_id, token)` serves the prefix, with `varchar_pattern_ops` on PostgreSQL so that `LIKE 'w%'` reads it. It is created by `searchMigrationSteps`, as the queue and transfer tables are (DATA-24).

**Query.** Every word of the query is a prefix, and a record matches when each word starts one of its words. The answer is the newest records first (the UUIDv7 order), at most 20 and never more than 100. There is no ranking: a ranked search is what an engine plugin adds. The query reads the rows of `tenantId` and those of the entities that have no tenant, which every tenant may read, and only the entities that the caller names, which is how a caller keeps out the entities that the person may not read. The record-level scope (rows of one's own) is not in the index: the caller loads the hits through the read path of the entity, which applies it, and drops what it does not return.

**Index job.** One job, `search.index`, with `{ entity, id }`. It reads the record as it is now, with the tenant filter off and the tenant taken from the row, writes the words of its searchable fields in one transaction (the old ones removed, the new ones inserted), and removes them when the record is gone or soft-deleted. It does not look at what the event said, so created, updated and deleted are the same job, and a repeated or reordered delivery ends in the same rows (Q-01). An entity subscribes its `<entity>.created`, `.updated` and `.deleted` events when it has a searchable string, email or text field that is not encrypted.

**Rows that already exist.** `reindex(entity)` pages through the rows of an entity and indexes each, for the rows that were written before search was on and for a change of the searchable fields. A command in the CLI is a follow-up.

**The list `q` stays.** It is the filter of one list (UI-11): the start of the whole field, in the same request and the same transaction, so a row is found the moment it is written. Search is for the words of any field across entities, a moment after the write. They have two names and two jobs; the list does not use the table.

## Consequences

- Each project gets one table. Existing rows are not indexed until `reindex` runs, and a record that was written by code that emits no event (a raw bulk write) is not indexed either.
- A write is findable by search only after the outbox, the queue and the job ran, and not before. A test or a screen that needs it at once calls `queue.settle()`.
- **Risk:** the queue gives one job to an event. Search takes the three events of each searchable entity, so a webhook (WH-01) or a workflow (WF-02) that wants the same events needs the queue to fan an event out to several jobs. ADR 0062 makes that change of `@bieberkit/queue`: an event may have several jobs.
- No new runtime dependency.

## Spec changes

- SR-01: the words, the limits, the table name and that the list `q` is another feature.
- SR-02: the job `search.index`, its input and that it re-reads the record.
- `docs/modules/search.md` is new. `docs/modules/data.md` (Search) says where the list stops and search starts. `docs/ROADMAP.md` ticks the item with its evidence.
