---
name: bieberkit-debug
description: Diagnose a failure in a BieberKit project: a bieberkit check violation, an error code (BK_, DATA_, HTTP_, AUTH_, AUTHZ_, QUEUE_, CFG_, PLG_), a boot that stops, a 4xx or 5xx answer, a job that does not run, or a blank admin screen. Use when something fails and you need the cause and the fix, before you change code.
---

<!--
  BieberKit

  @file        skills/bieberkit-debug/SKILL.md
  @description Skill that finds and fixes a failing check, an error code, a boot failure or a wrong API answer in a generated project.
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

# Debug

Every failure of the framework has a **stable code**, a message and a **fix** in one line. Read the code first; do not guess from the text. Reproduce with a test before you change code.

## The order

1. **Read the code and the fix.** In a terminal: `error[CODE]: message` and `fix:`. In an HTTP answer (problem+json): `code`, `detail`, `traceId`, and `fix` outside production. In `--json`: `error.code`, `error.fix`, `error.docs`. Search the docs for the code: `grep -rn "THE_CODE" node_modules/@bieberkit/*/docs` ([the codes](references/codes.md)).
2. **Is it a check?** `bieberkit check` (or one rule: `bieberkit check transactions`) prints each violation with file, line, code and fix; exit code 3. The table in [the checks](references/checks.md) says what each rule means and how to fix it. A real exception goes in a comment `// bieberkit-ignore BK_CODE: the reason`; without a reason it does not count.
3. **Does the app start?** `bieberkit env:check` (every bad or missing key at once), `bieberkit doctor` (database, Valkey, mail, storage), `bieberkit plugins` (the graph), `bieberkit migrate --status` (pending files). A stop at boot is `CFG_*`, `PLG_*`, `CORE_SERVICE_*` or `BK_DEV_MIGRATION_PENDING`.
4. **A wrong answer?** Take the `traceId` or the `x-request-id` header from the response, and find it in the logs (JSON lines on stdout, `LOG_LEVEL` sets the detail). `bieberkit routes` shows the permission of each route; `bieberkit mcp` lets an agent list routes, describe an entity, read recent logs and run the check.
5. **A job or an event that does nothing?** The `worker` role must run (`bieberkit dev` runs all roles). Is the job in `jobs` and the event in `subscriptions` of the module? Is the event emitted with `emitEvent` in a transaction that committed? `queue.deadLetters()` lists dead jobs. In a test, call `await app.runOutbox()` first.
6. **Write a test that fails for that reason, then fix it** (`bieberkit-write-tests`). Fix the cause, not the symptom: do not catch and ignore, do not relax a check, do not lower `minimumReleaseAge` or add to `allowBuilds`.
7. Run `bieberkit check` and `bieberkit test` again.

## Quick map: the symptom, the likely cause

| Symptom                                       | Look at                                                                                   |
| --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 401                                           | No session or token. In a test, `app.actingAs(...)`                                       |
| 403 `AUTHZ_DENIED`                            | The role lacks the permission: `bieberkit routes`, then give it (`bieberkit-permissions`) |
| 404 on a row that exists                      | Another tenant, or outside a scoped permission, or soft deleted                           |
| 400 `HTTP_VALIDATION_FAILED`                  | `errors[].path` names the field (`body.name`)                                             |
| 412 / 428                                     | `If-Match` stale or missing: send the `version` of the row                                |
| 409 `HTTP_CONFLICT`                           | A unique value exists, or a foreign key is in use                                         |
| 500 `HTTP_INTERNAL`                           | A bug: the `traceId` finds the logged cause. Never in the body                            |
| The list is slow, or `DATA_FIELD_NOT_INDEXED` | A filter or sort on a field with no `.index()`                                            |
| The table or column is missing                | `bieberkit migrate:make`, then `bieberkit migrate` (`bieberkit-migrations`)               |
| The admin is blank                            | The browser console, `BK_ADMIN_*`, `pnpm build`, `bieberkit-plugins`                      |
| Types out of date                             | `bieberkit generate`                                                                      |

## Rules

- A `BkError` carries its `code`, `status` and `fix`; the `message` and `cause` never reach the client. Do not return error text to a client yourself.
- Never swallow an error to make a test pass.
- A bug in a `@bieberkit/*` package is not fixed in `node_modules`: report it with the steps that show it.
- Touching authentication, authorization, tenant isolation, the deploy or the CI is not a small fix: report it with the fix you recommend.

## References

- [The codes](references/codes.md): the prefixes, and the codes you will meet with what each means.
- [The checks](references/checks.md): every rule of `bieberkit check`, its codes, why it exists and how to fix a violation.

Docs: `node_modules/bieberkit/docs/cli.md` ("Behavior of C2"), `node_modules/@bieberkit/http/docs/http.md` ("Errors"), `node_modules/@bieberkit/mcp/docs/mcp.md`.
