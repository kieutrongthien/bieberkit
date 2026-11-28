<!--
  BieberKit

  @file        docs/adr/0046-delete-rule-of-optional-tenant-relations.md
  @description Decision on what happens to a record that is pointed at by an optional relation between two tenant entities: it is not deleted while the pointer is there.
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

# 0046. The delete rule of an optional relation between tenant entities

- Status: Proposed
- Date: 2026-11-29
- Deciders: Bieber Kieu
- Requirements: DATA-20, DATA-26, DATA-27

## Context

A relation between two tenant entities is the foreign key `(tenant_id, x_id)` onto `UNIQUE (tenant_id, id)` (DATA-20). The ORM gives every nullable relation the rule `on delete set null`. On a key of two columns this empties both, and `tenant_id` is never empty. So `f.belongsTo(...).optional()` between two tenant entities did not work: MySQL refused to make the table, and on PostgreSQL and SQLite deleting a record that something pointed at answered 500.

## Options

| Option                                                                                                                     | For                                                         | Against                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| A. `on delete no action`, as a required relation has: the delete answers 409 while something points at the record (picked) | The same on three databases; no write that nobody asked for | A person removes the links first                                                                                      |
| B. The application empties the links, then deletes                                                                         | A delete goes through at once                               | It changes other records without asking what the person may change, without a new version, an event or an audit entry |
| C. `on delete set null (x_id)`                                                                                             | The database does it                                        | PostgreSQL 15 only: MySQL and SQLite have no such rule, and it has the faults of B                                    |
| D. A key of one column for an optional relation                                                                            | `set null` works                                            | The database no longer refuses a reference to another tenant (DATA-20)                                                |

## Decision

A, chosen in the plan that the maintainer approved on 2026-11-29. This record waits for the maintainer's review.

- An optional relation between two tenant entities has `deleteRule: 'no action'`. Deleting a record that something points at answers 409 `HTTP_CONFLICT`.
- `orm.properties` may still choose `cascade`. `set null` on such a relation is refused when the entities are compiled, with `DATA_ENTITY_INVALID`.
- A relation to an entity without a tenant, or from one, keeps `set null`: its key is one column.
- A record that is only marked as deleted (soft delete) is not affected: no row is deleted.

## Evidence

- `packages/testing/src/relations.dialects.test.ts` runs the whole life of such a relation on SQLite, PostgreSQL and MySQL. Before the change 14 of 24 cases failed; after it all pass. Emptying a link with `PATCH` or in bulk left `tenant_id` as it was, before and after.
- `tools/upgrade-relations.dialects.test.ts` fills a database that has the old rule, then upgrades it in development and by `migrate:make` and `migrate`, on SQLite and PostgreSQL. No row is lost, and the translations and the rows that go with a record by a cascade stay. On SQLite the migrator makes the table again with foreign keys off, outside the transaction, and counts broken keys before it commits.
- MySQL has no database to upgrade: it never made such a table.

## Consequences

- A migration of PostgreSQL drops each such key and adds it again. It is not destructive.
- A migration of SQLite makes the table again. The migrator reports `drop-table` and `rename` and asks for `--allow-destructive` (DATA-08).
- A project that wants the links emptied does so in a service, where permissions, versions and the audit log hold.

## Spec changes

DATA-20: the delete rule of an optional relation between tenant entities.

## Follow-ups

None.
