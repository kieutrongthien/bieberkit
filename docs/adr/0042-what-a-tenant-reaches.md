<!--
  BieberKit

  @file        docs/adr/0042-what-a-tenant-reaches.md
  @description Decision record: what a request of one tenant may reach of the things that are not rows of a tenant, such as accounts and notifications, and how this is held.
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

# 0042. A tenant reaches only what is its own

- Status: Proposed
- Date: 2026-11-28
- Deciders: Bieber Kieu
- Requirements: DATA-09, DATA-19, ROL-01, USR-03, USR-07, NTF-01, NTF-07

## Context

An entity with `tenant: true` is filtered by the data layer, and nothing has to remember it. Accounts, groups and notifications are not such entities, and a role has a tenant column that its service does not read. There each route had to check, and no test called a route from a second tenant. In a `shared-schema` project, a person with the permissions of one tenant could: rename a role of another tenant, or of none; set the groups of any person; read and delete the notifications of everyone; send to anyone; and change the email of, disable or delete a person who is also in another tenant, which with a password reset takes the account over.

## Options

| Option                                                                | For                                                | Against                                                                                            |
| --------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| A. Check in each route that needs it, and hold all routes by one test | No change of schema or of the framework; works now | A route still has to check; the test is what finds one that does not                               |
| B. Make accounts and notifications rows of a tenant                   | The data layer holds them                          | Changes the schema, sign in and what an account is; a large design of its own                      |
| C. System-only permissions in the framework                           | The rule is declared once                          | A change of the public API of `definePlugin` and of authorization, for what two plugins need today |

## Decision

A, with these rules for a request that names a tenant. A request with none, or the nil tenant, is of the whole system and is unchanged.

- A person's account is changed only when all of its roles are of that tenant: else `USERS_SHARED_ACCOUNT` (403).
- A person added there needs a role of the tenant, and the request is refused before anything is written: `USERS_ROLE_REQUIRED` (422).
- A notification is sent to people of the tenant only: `NOTIFICATIONS_RECIPIENT_UNKNOWN` (422).
- The support list of notifications reaches no row. It is of the whole system.
- A role is looked for in the tenant before it is changed.

`tools/tenant-isolation.test.ts` holds this: it lists the routes from the server, fails on a route that is not declared there, and calls each from a tenant that holds every permission.

## Evidence

The test failed on the code before the change, on the routes named in Context, and on the bulk route of the notifications, which a reading of the code had not found. It passes after it.

## Consequences

- Easier: a new route of a first-party plugin cannot be added without saying how another tenant fares.
- Harder: a person of two tenants is changed by an administrator of the whole system only.
- Still open, before a project serves tenants that do not trust each other: a role of a tenant can be given to any account whose id is known, which makes the account shared and the other tenant unable to change it (it needs invitations); groups are of the whole system; a person's notifications and sessions are one list across tenants, and a manager of a tenant reads the sessions of a member who is also elsewhere.
- A project's own plugins are not covered by the test. A helper for them in `@bieberkit/testing` is a later change of its public API.

## Spec changes

- DATA-19: a request of a tenant reaches only what is of that tenant, held by a test of every route of the first-party plugins.
- USR-03, USR-07, NTF-01, NTF-07: the rules above.
