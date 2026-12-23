---
name: bieberkit-write-tests
description: Write tests for a BieberKit project with @bieberkit/testing: a test app over a real database, callers with roles and tenants, factories, jobs and the generated contract and permission suites. Use when asked to test an entity, a route, a service, a job, a permission, or before you say a change is done.
---

<!--
  BieberKit

  @file        skills/bieberkit-write-tests/SKILL.md
  @description Skill that writes the tests of a module of a generated project with the test app, callers with roles, factories and the generated suites.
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

Tests run on the real thing. `createTestApp` boots the modules over a database with the real HTTP server, the real authorizer and a queue on the `sync` driver. The only fakes are the two headers that put a user and a tenant on a request. A test that reaches outside the machine fails (`TEST_NETWORK_BLOCKED`).

## Steps

1. Put the test next to the code: `crm.test.ts` for the module, `services/deals.test.ts` for a service. Name each `it` after the behavior or the requirement it proves.
2. **Get the generated tests first.** Two lines give the validation, pagination and permission tests of every entity that has an API, and a new field gets its tests with no edit:
   `describeEntityContracts({ modules: [crm] })` and `describeEntityPermissions({ modules: [crm] })`.
3. **Make the app once per file**: `app = await createTestApp({ modules: [crm], roles: { sales: ['crm.deal.read'] } })` in `beforeAll`, `await app.close()` in `afterAll`. Roles are declared here, with their permissions. `admin` always exists and holds every permission.
4. **Call it as someone**: `const client = await app.actingAs(app.newUser(), ['sales'])`, then `client.get(url)`, `client.post(url, body)`, `client.patch(url, body, version)`, `client.delete(url, version)`. Each answers `{ status, headers, body }`. `app.anonymous()` has no identity (401). `app.actingWith(user, ['crm.deal.read'])` holds exactly those permissions. `app.withTenant(id)` is the same app in another tenant.
5. **Make rows with a factory**, never by hand: `await app.factory(Deal).create({ title: 'Big' })` stores a valid row (and its parents), `build()` gives a valid body, `createMany(n)` several.
6. **Test the effects after the commit**: `await app.runOutbox()` delivers the outbox events to their jobs on the `sync` queue; `await app.queue.settle()` lets the jobs finish. Read the effect from the database, `app.mailbox`, `app.logger.lines` (objects with `message` and `fields`).
7. Run only what you touched: `bieberkit test <file>` (or `pnpm test <file>`). Run all before you finish, then `bieberkit check`.

## Rules

- **Test through the route or the service of the test app, never by mocking the database.** A mock cannot catch a wrong migration, a tenant leak or a missing permission.
- Prove the refusal as well as the success: a caller without the permission (403), anonymous (401), another tenant (404), a stale `If-Match` (412), an invalid body (422).
- For a job, test twice: the second delivery must change nothing.
- For a workflow, test success and compensation (`bieberkit-add-workflow`).
- To run a suite on PostgreSQL or MySQL use `describeDialects(name, ({ open }) => ...)`, and `BK_TEST_DIALECT=postgres|mysql` for a whole run. `BK_REQUIRE_DIALECTS=all` fails a run that lacks a database URL.
- Do not call the network. Mail goes to `app.mailbox`; for an outbound HTTP call use `http.fetch` of the project with a local server or a stub of the service.

## Common errors

| Code                         | Fix                                                                 |
| ---------------------------- | ------------------------------------------------------------------- |
| `TEST_ROLE_UNKNOWN`          | A role in `actingAs` was not declared in `roles` of `createTestApp` |
| `TEST_NETWORK_BLOCKED`       | The test called a host outside the machine. Stub it                 |
| `DATA_TENANT_REQUIRED`       | Code ran with no tenant. Run it with `runAsTenant(app.tenant, fn)`  |
| A factory fails on an entity | A `f.custom` field has no sample: pass its value in `create({...})` |

## References

- [A complete test file](references/example.md): entity, module and a test file that runs: contracts, permissions, tenants, versions.
- [The API of the test app](references/api.md): `createTestApp`, `TestApp`, `Client`, factories, the generated suites and the dialect helpers.

Docs: `node_modules/@bieberkit/testing/docs/testing.md`.
