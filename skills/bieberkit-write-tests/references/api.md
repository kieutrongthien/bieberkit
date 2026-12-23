<!--
  BieberKit

  @file        skills/bieberkit-write-tests/references/api.md
  @description Reference of the API of @bieberkit/testing: the test app, the client, the factories and the generated suites.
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

# The API of `@bieberkit/testing`

Everything is exported from `@bieberkit/testing`. The full contract is `node_modules/@bieberkit/testing/docs/testing.md`.

## `createTestApp(options)`

```text
createTestApp({ modules?, entities?, roles?, open?, tenant? }): Promise<TestApp>
```

| Option     | Meaning                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------- |
| `modules`  | The `ModuleDef`s to boot: their entities, routes, jobs, subscriptions, workflows, services      |
| `entities` | Entities that belong to no module                                                               |
| `roles`    | `{ roleName: [permission, ...] }`, made once in the tenant of the view and given by `actingAs`  |
| `open`     | How to open the database. The default is SQLite in memory, or the database of `BK_TEST_DIALECT` |
| `tenant`   | The tenant of the app, when a test needs a fixed one                                            |

To test a plugin, put it in `modules` through its module: `plugin.module`. The framework tables, the auth tables and the tables of the entities are made for you, with the migration steps of the plugins.

## `TestApp`

| Member                          | Use                                                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `newUser()`                     | `{ id }` of a user that does not exist in the database yet. `actingAs` makes the role assignment, which is enough for the permission checks |
| `actingAs(user, roles?)`        | A `Client` that holds those roles (made from `roles`, plus `admin`)                                                                         |
| `actingWith(user, permissions)` | A `Client` that holds exactly those permissions                                                                                             |
| `anonymous()`                   | A `Client` with no identity                                                                                                                 |
| `withTenant(id)`                | The same database and server, with callers, factories and roles of another tenant                                                           |
| `factory(Entity)`               | `build(overrides?)`, `create(overrides?)`, `createMany(n, overrides?)`                                                                      |
| `runOutbox()`                   | Delivers the pending outbox events to their jobs. Answers how many it moved                                                                 |
| `queue`                         | The queue: `queue.settle()` waits for the jobs of the `sync` driver                                                                         |
| `services`                      | The container: `app.services.workflows`, `app.services.deals`, ...                                                                          |
| `db`                            | The `Database`, for `runInTransaction(app.db, ...)` and `runInUnitOfWork`                                                                   |
| `mailbox`                       | Mails sent through the memory transport                                                                                                     |
| `logger.lines`                  | `{ level, message, fields }` objects: the app logs nothing to the console                                                                   |
| `tenant`                        | The tenant of this view                                                                                                                     |
| `close()`                       | Closes the server, the queue and the database                                                                                               |

## `Client`

`get(url)`, `post(url, body)`, `patch(url, body, version)`, `delete(url, version)`. Each answers `{ status, headers, body }` (`body` is parsed JSON, or text). Errors answer `application/problem+json`: `body.code`, `body.detail`, `body.fix`, `body.traceId`.

## Factories

- `build()` is a body that the create schema accepts, for every kind of field, with values that differ at each call so unique fields do not collide. Optional fields, defaults and server fields are left out; an override wins. A relation is not in `build`, because the parent must be stored first.
- `create()` stores through the ORM in the tenant of the view, makes the required parents with their own factories, and answers the row as the API shows it (`id`, `version`, ...).
- A `f.custom` field has no sample: pass its value in the overrides, or the error names the field.

## Generated suites

| Function                                                                                  | Registers                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `describeEntityContracts({ modules, open?, values?, only? })`                             | For each entity with an API: the sample body is accepted; an unknown field is refused; each field refuses what its definition forbids (missing, null, too long, too short, out of range, not in the list, a bad address, a day that does not exist); server fields cannot be set; an update refuses the same and an empty body; a list pages 25 rows with a cursor to the end. `values` gives a field a value to use; `only` limits the entities |
| `describeEntityPermissions({ modules, open?, values?, only?, skip?, tenants?, matrix? })` | The permission and tenant matrix of `@bieberkit/auth/testing`: default deny, read does not give write, masks, scopes, tenant isolation (left out for an entity without `tenant: true`)                                                                                                                                                                                                                                                           |
| `describeDialects(name, ({ dialect, open }) => { ... })`                                  | Runs a suite on SQLite always, and on PostgreSQL and MySQL when their URLs are given                                                                                                                                                                                                                                                                                                                                                             |

## Helpers

`openMemoryDatabase`, `openTestDatabase` (the default `open`), `installNetworkGuard({ allow? })` (installed for every file by the project preset). `bieberkit test` writes `.bieberkit/vitest.config.ts` and `.bieberkit/vitest.setup.ts` (generated, not committed) with the preset: it includes `apps/**` and `packages/**` tests, supplies the test database URLs and installs the network guard.

## Not here

Browser tests (Playwright), a test clock, and a mock of mail (use `app.mailbox`). A step of a workflow is moved in time with `app.services.workflows.sweep({ now })`.
