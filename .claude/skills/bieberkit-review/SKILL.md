---
name: bieberkit-review
description: BieberKit's review checklist for a change before a pull request, or for a reviewer subagent. Use with superpowers:requesting-code-review and /code-review, and when asked to review a BieberKit diff or branch.
---

<!--
  BieberKit

  @file        .claude/skills/bieberkit-review/SKILL.md
  @description Agent skill with the review checklist of the failure modes that are specific to BieberKit.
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

# Review a BieberKit change

`pnpm gate` already proves headers, layers, file layout, `process.env` access, formatting, lint, types and tests. Do not spend the review on those. Spend it on what no checker sees. Give this list to the reviewer subagent of `superpowers:requesting-code-review` together with the diff range.

## Checklist

Ask each question of the diff. A "no" is a finding, with the file and line.

1. **Transactions (MOD-16).** Does every new write go through a service that opens the transaction? A route, action, job or subscriber that calls the ORM to write is a finding.
2. **Nothing external inside a transaction.** Is there an HTTP call, queue push, mail or cache write between the start and the commit of a transaction? It must be an outbox record that the worker sends after commit.
3. **Tenant isolation (DATA-09, DATA-19).** Does a new query on a tenant entity go through the tenant filter? Is a new route of a first-party plugin declared in `tools/tenant-isolation.test.ts`, so that a person of another tenant is refused?
4. **Errors (MOD-17).** Is every new error a `BkError` subclass with a stable code and a one-line fix? A thrown string or a bare `Error` in package code is a finding.
5. **Evidence.** For each requirement the change touches, is there a test named after its ID? `pnpm spec <ID>` lists the tests that cite it. A behavior with no test that would fail without it is a finding.
6. **Spec and records.** Does the spec, the module spec or an ADR still say what the code does? Is there a changeset for a published package that changes, and an updated API report (`pnpm check:api`) when exports changed?
7. **Dependencies (P9).** Does a new runtime dependency have its ADR line (reason, maintainer, Apache-2.0 compatible license)? Is a driver library imported only under `src/adapters/<driver>/`?
8. **One way (P1).** Does the change add a second way to do something the framework already does? That needs an ADR, not a pull request.
9. **Maintainer areas.** Does the diff touch the public API of `defineEntity` or `definePlugin`, authentication, authorization, tenant isolation or the release pipeline? Then it must have come through plan mode, and it is the maintainer who merges.
10. **Scope.** Does the diff hold only this task's files, and each side fix in a commit of its own?

## Report

Group the findings as Critical (data of another tenant, a lost write, a secret), Important (a rule above broken, a missing test), Minor. Give for each: the question number, `file:line`, what goes wrong for a person using the software, and the fix.
