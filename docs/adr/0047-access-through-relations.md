<!--
  BieberKit

  @file        docs/adr/0047-access-through-relations.md
  @description Decision on what a caller may see and change through a relation: `include` and the inline lines of a record ask for the permission, the rows and the fields of the entity that they reach.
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

# 0047. Access through a relation is the access of a direct call

- Status: Proposed
- Date: 2026-11-29
- Deciders: Bieber Kieu
- Requirements: AUTHZ-02, AUTHZ-03, AUTHZ-04, MOD-09, META-04

## Context

The entity routes checked the permission of the entity of the route, and then answered other entities with it without asking. Tests on 2026-11-29 showed all of these:

1. `?include=` answered the target row to a caller who got 403 for it directly.
2. It answered a target row outside the rows of the caller, which got 404 directly.
3. It answered the masked fields of the target.
4. A read of a record answered its inline lines, masked fields included, to a caller with no right to read the line entity.
5. A caller who may not write a masked field of a line could overwrite it: the write answered 200 and the database changed.
6. A write of a record answered its lines to a caller who may not read the record.

Spec 0.8.33 says that lines are saved with the permissions of the line entity. It says nothing of how they are read.

## Options

| Option                                                                              | For                                                           | Against                                                                          |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| A. The same checks as a direct call; `include` refuses with 403                     | One rule to learn; default deny (AUTHZ-04); nothing is silent | A role of a project may need more permissions; a client that included must stop  |
| B. As A, but `include` answers `null` for a target that the caller may not read     | No client breaks                                              | `null` also means that there is no relation, so a refusal cannot be told from it |
| C. Lines follow the right to read the record; only their masks and rows are applied | A role that reads a record keeps seeing its lines             | The read permission of the line entity means nothing                             |
| D. Do nothing and document it                                                       | Nothing changes                                               | Masks and scoped permissions do not hold, and a masked field can be overwritten  |

## Decision

A. Going through a relation shows and changes no more than going directly. The maintainer approved the plan with this choice on 2026-11-29; the record stays `Proposed` until the maintainer accepts it.

- `include` of an entity that the caller may not read is 403, also when there is no row to include. A target outside the rows of the caller is `null`, and its id stays, which whoever reads the record sees already. Masked fields of the target are left out.
- A collection of lines that the caller may not read has no key in an answer. An empty list would be sent back by a form, and would remove every line.
- Only the lines that the caller may read are changed or removed by a write. Each new or changed line passes the permission, the rows and the fields of the line entity. A line that is sent as it is needs no right to change it.
- A masked field that the caller may not write is refused whatever its value, before the line is compared with what is stored. Otherwise the answer would tell a caller who may not read the field whether a guess was right.
- `_meta` leaves out the lines and the line fields that the caller may not read, marks the ones that it may not write as read-only, and marks a relation to an entity that it may not read with `target.readable: false`.

The two steps are the ones of a direct call: `can(permission)`, then `access(entity, action)`. An authorizer without `access` therefore still refuses by permission.

## Evidence

`packages/testing/src/relation-access.dialects.test.ts` fails on the code before this decision in 14 of 15 cases, and passes after it on SQLite, PostgreSQL and MySQL.

## Consequences

- A role of a project that reads a record and its lines needs the read permission of the line entity. A role that uses `include` needs the read permission of the target. The `admin` role has every permission.
- Each included relation with a scoped permission costs one more query for a page.
- A custom route of a plugin that answers a related entity must make the same checks itself.

## Spec changes

AUTHZ-03, MOD-09, META-04 and the row "Relations and fields" of section 13.1.

## Follow-ups

- The answer of a write holds the record also when the new state is outside the rows that the caller may read, as before.
