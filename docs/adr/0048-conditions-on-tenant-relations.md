<!--
  BieberKit

  @file        docs/adr/0048-conditions-on-tenant-relations.md
  @description Decision on how a condition on a relation of a tenant entity is run, whose foreign key holds the tenant too: the condition is written on the id of the target, and one function of MikroORM is corrected at run time.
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

# 0048. Conditions on a relation whose foreign key holds the tenant

- Status: Proposed
- Date: 2026-11-29
- Deciders: Bieber Kieu
- Requirements: DATA-07, DATA-09, DATA-10, DATA-20, AUTHZ-02

## Context

A relation between tenant entities has the foreign key `(tenant_id, x_id)` on `(tenant_id, id)` (DATA-20). The primary key of the target is `id` alone. MikroORM runs conditions on such a relation as if the key had two columns, and its choice of a column for the id of the target is wrong. Tests on 2026-11-29, on SQLite, PostgreSQL and MySQL:

| Written as                                           | What happened                                                                    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------- |
| `{ desk: id }`, `$eq`, `$ne`, inside `$or`           | An error                                                                         |
| `{ desk: { $in } }`, `{ desk: entity }`              | No row, with no error (an error on PostgreSQL for some)                          |
| `{ desk: { $nin: [id] } }` in a find                 | Every row                                                                        |
| `{ desk: { id } }` in a find                         | Right                                                                            |
| `{ desk: { id } }` in an update, a delete, a builder | Run on `tenant_id`: `{ desk: { id: { $ne: x } } }` named every row of the tenant |
| `hasMany` with `populate` or `init()`                | Empty, with no error (an error on PostgreSQL for some)                           |
| `filter[deskId][eq]` of the API, a scope of a role   | 500 (a scope failed closed)                                                      |

The last but two can remove every row of a tenant. All of this is older than this record.

The fault of the column is in `ObjectCriteriaNode.getChildKey` of `@mikro-orm/sql`: it takes the place of `id` among the primary keys of the target, 0, and reads that place in the columns of the foreign key, where 0 is `tenant_id`. The newest release on 2026-11-29, 7.2.13, has the same code.

## Options

| Option                                                                             | For                                                | Against                                                                                                |
| ---------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| A. Write conditions on the id of the target, and correct `getChildKey` at run time | No change of any schema; one place for every query | A function that MikroORM does not publish as an extension point is replaced                            |
| B. A foreign key on `x_id` alone for the ORM                                       | The ORM works as it is meant to                    | The database no longer keeps a relation inside its tenant (DATA-20), and every project has a migration |
| C. A patch of the package with pnpm                                                | The code of the library is changed in one place    | A patch does not go to the projects that install `@bieberkit/data`                                     |
| D. Refuse the forms that are wrong                                                 | No change of the library                           | A relation of a tenant entity could not be filtered, scoped or collected                               |

## Decision

A.

- `BieberEntityManager` writes every condition on such a relation as `{ relation: { id: condition } }`, in `processWhere`, which every find, count, native update, native delete and load of a relation goes through, and in the `where` of its query builders and their clones. The compiler marks these relations, and no other condition is touched. A condition that is written again keeps every other property, symbols included: the key of a condition that is written as SQL is a symbol, and a copy that lost it would name more rows.
- `getChildKey` is wrapped, once, when the package is loaded. For a marked relation it reads the place among the columns that the key references. Every other relation goes to the original. When the function is not there, the application does not start: a delete must not run with the fault.

## Evidence

- `packages/testing/src/relation-conditions.dialects.test.ts` runs the same cases on tenant and on global entities, on three databases. Before the change every case of a tenant entity failed and every case of a global one passed.
- The `CREATE` statements of tenant and global relations are the same before and after, on three databases.

## Consequences

- An upgrade of MikroORM must keep these tests green. When MikroORM runs such a key correctly itself, both parts go away.
- Not covered: a condition that is given to `join` or `having` of a query builder in a form other than `{ relation: { id } }`, and a query builder of the driver that code makes without the EntityManager.

## Spec changes

DATA-20.

## Follow-ups

- Report the fault of `getChildKey` to MikroORM.
