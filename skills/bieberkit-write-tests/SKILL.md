---
name: bieberkit-write-tests
description: Write tests for a BieberKit project with @bieberkit/testing: a test app over a real database, callers with roles, factories, and the generated contract and permission tests. Use when asked to test an entity, a route, a service or a permission.
---

<!--
  BieberKit

  @file        skills/bieberkit-write-tests/SKILL.md
  @description Skill that writes the tests of a module of a generated project.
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

# Write tests

Tests run on the real thing: `createTestApp` boots the modules over a database, with the real HTTP server and the real authorizer.

## Steps

1. Put the test next to the code: `*.test.ts`. Name each test after the requirement or the behavior it proves.
2. Make the app: `const app = await createTestApp({ modules: [module] })`, and close it in `afterAll` with `app.close()`.
3. Call it as someone: `const client = await app.actingAs(app.newUser(), ['admin'])`, then `client.get('/api/...')`, `client.post(url, body)`, `client.patch(url, body, version)`, `client.delete(url, version)`. Each answers `{ status, headers, body }`. `app.anonymous()` has no identity.
4. A caller with exact permissions: `app.actingWith(user, ['crm.customer.read'])`. Another tenant: `app.withTenant(id)`.
5. Make rows with a factory, not by hand: `app.factory(Customer).create({ name: 'Ada' })`. `build()` gives a valid body, `createMany(n)` makes several.
6. Generated tests, one line each: `describeEntityContracts({ modules: [module] })` for validation and pagination, and `describeEntityPermissions({ modules: [module] })` for the permission and tenant matrix. A new field gets its tests with no edit.
7. Run `bieberkit test` (or `pnpm test <file>`).

## Rules

- No network outside the machine: a test that calls it fails.
- A service is tested through its route or its test app, not by mocking the database.
- To run a suite on PostgreSQL or MySQL, use `describeDialects` and the URLs that the project's CI gives (`DATABASE_URL_POSTGRES`, `DATABASE_URL_MYSQL`); `BK_REQUIRE_DIALECTS=all` fails a run that lacks one.
