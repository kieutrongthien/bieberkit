<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-25-core-reliability.md
  @description Plan to fix the defects of the core that the review of 1.1.0 found: lost events and rows, leaks of masked fields, and tables that only grow.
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

# Core reliability after the review of 1.1.0: implementation plan

- Status: Done on 2026-12-25

> **For agentic workers:** Use `superpowers:executing-plans` inline. Work in the current checkout. Steps use checkbox (`- [ ]`) syntax.

**Goal:** no lost event, row or file, no value that a person may not read, and no 500 for input that a person can type.

**Architecture:** each defect is fixed where it is made, with no new contract. Part A may be done task by task. Part B touches authorization, authentication and tenant isolation: its tests are written first and shown to the maintainer, who decides before any code changes. Part C needs a server that this review did not have, or a decision.

**Tech Stack:** TypeScript, MikroORM 7 and Kysely, Fastify, vitest.

**Spec:** `docs/spec/SPEC.md` (AUTHZ-03, API-08, API-13, API-14, API-15, MOD-09, MOD-18, Q-01, Q-07, SR-01, S-02, RT-01, DATA-19). The admin is in [2026-12-25-admin-ux-fixes.md](2026-12-25-admin-ux-fixes.md).

## Global Constraints

- Test first. A test is named after its requirement. Run only the touched files while working, and `pnpm gate` before a task is called done.
- `pnpm check:api` when the exports of a package change (`pnpm api:update` writes the report).
- One commit for each task: `git commit -s`, Conventional Commits, files staged by name, no `Co-Authored-By`. A changeset for each published package that changes behavior.
- Nothing external inside a transaction, and only services open transactions (MOD-16). Errors are `BkError` subclasses with a stable code (MOD-17).
- No new runtime dependency, and no change under `.github/`, `.agents/`, `.claude/` or to the supply-chain settings.

## Evidence

The review ran on 2026-12-25 at `a335dae`. `pnpm gate` passed: 5579 tests passed and 452 were skipped, which are those of PostgreSQL, MySQL, Valkey and S3. "Run" means that a temporary test showed the defect on SQLite or in memory. "Read" means that it was found in the code and not shown.

| Task | What happens                                                                                                                                                            | Shown by                                                                        |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| A1   | `processOnce` takes a unique violation of the handler for "already handled": it answers `false`, rolls back, and the event is lost                                      | Run                                                                             |
| A2   | One schedule that fails to dispatch stops every later schedule of that minute, and `start()` does not try the minute again                                              | Run for the stop, read for `start()`                                            |
| A3   | `confirmUpload` deletes a good file when the disk has a network fault, and answers `STORAGE_UPLOAD_REJECTED`                                                            | Run                                                                             |
| A4   | A record with 201 lines shows 200, and saving what was shown deletes the 201st                                                                                          | Run                                                                             |
| A5   | After an open circuit, a trial that ends in `HTTP_FETCH_TOO_LARGE` leaves the host blocked until the process restarts                                                   | Run, read for `HTTP_FETCH_BLOCKED`                                              |
| A6   | A list sorted by a text of 255 Vietnamese characters answers 500, with `page=` too. An export reads by the same cursor                                                  | Run for the list, read for the export                                           |
| A7   | A NUL character in `q`, a filter or a body answers 500                                                                                                                  | Run                                                                             |
| A8   | `q=nguyen_v` does not find `nguyen_van`: the signs of a pattern are removed and not escaped                                                                             | Run                                                                             |
| A9   | A bulk update stores the id of a file that does not exist; the same single update is 400                                                                                | Run                                                                             |
| A10  | Every web process has its own idempotency store, so a retry that reaches another replica writes twice. The store never drops an expired key that is not asked for again | Read: `boot.ts` gives no store, and nothing calls `createCacheIdempotencyStore` |
| A11  | Finished jobs, processed event ids and the counters of the rate limits are never deleted. MOD-18 asks for 7 days                                                        | Read: nothing calls `queue.purge` or `purgeProcessed`                           |
| B1   | A 412 sends the fields that the caller may not read                                                                                                                     | Run                                                                             |
| B2   | `/aggregate` filters by a field that the caller may not read, so its value can be found by halving                                                                      | Run                                                                             |
| B3   | The ETag of a record is its version only: a caller who lost a right gets 304 and keeps the old body                                                                     | Run                                                                             |
| B4   | The same `Idempotency-Key` in a second tenant replays the answer of the first and writes nothing                                                                        | Run                                                                             |
| B5   | A stream that is busy is never asked for its session again: 10 minutes after the session ended it still got signals                                                     | Run                                                                             |

## Review Focus

- A handler that catches its own unique violation and goes on: `processOnce` must still answer `true` (A1).
- Two schedulers while one of them fails: a job that was sent is not sent twice by the second try (A2).
- An upload that the policy refuses must still be deleted after A3.
- A `q` that is only `%` or only `_` finds the rows that start with that character, and not every row (A8).
- A bulk call above 100 rows with a bad file id is refused before it is queued (A9).

## Order

A1 to A5 lose data or stop work, so they come first. Then Part B, which waits for the maintainer and should not wait for the rest. Then A6 to A11. The tasks do not depend on each other.

---

## Part A: fixes

Each task has the same steps, so they are written once: **(1)** write the tests listed under it, **(2)** run them and see them fail for the reason given in "Evidence", **(3)** make the change, **(4)** run them and see them pass, **(5)** add the changeset and commit.

### Task A1: `processOnce` tells its own duplicate from one of the handler

**Files:** `packages/data/src/orm/outbox.ts` (`processOnce`), test `packages/data/src/orm/outbox.dialects.test.ts`.

- [x] Test `MOD-18 a unique violation of the handler is thrown, and the event is delivered again`: a handler inserts a duplicate key. `await expect(processOnce(db, 'sub', id, handler)).rejects.toBeInstanceOf(UniqueConstraintViolationException)`; `bk_outbox_processed` has no row for the event; a second call with a good handler answers `true`.
- [x] Test `MOD-18 a handler that catches its own violation is handled once`: the violation happens in a fork of its own, and the call answers `true`.
- [x] Change: only the violation of the `em.flush()` that writes the `OutboxProcessed` row means "already handled". Turn it into a private error class there, and catch that class outside of the transaction.

### Task A2: a schedule that fails does not stop the others

**Files:** `packages/queue/src/scheduler.ts`, test `packages/queue/src/scheduler.dialects.test.ts`.

- [x] Test `Q-07 a schedule that cannot be dispatched does not stop the others`: three schedules on one minute, the first throws. `tick` rejects with an `AggregateError` of one error, and the jobs of the other two exist.
- [x] Test `Q-07 a tick that failed is tried again within its minute`: fake timers, `dispatch` fails once. After 2 seconds the job exists once, and `onError` was called once.
- [x] Change: `tick` tries every schedule, collects what failed and throws at its end. `start()` lets the minute be tried again when its tick failed, and reports the first failure of a minute only. The id `sched:<name>:<minute>` already makes the second try safe.

### Task A3: a fault of the disk does not delete an upload

**Files:** `packages/storage/src/storage.ts` (`confirmUpload`), test `packages/storage/src/storage.test.ts`.

- [x] Test `S-02 a fault of the disk keeps the upload, so that it can be confirmed again`: a disk whose `stream` throws `new Error('ECONNRESET')` once. The first call rejects with that error, `exists` is `true`, and the second call confirms.
- [x] Keep the test in which a file of the wrong content is deleted and answers `STORAGE_UPLOAD_REJECTED`.
- [x] Change: delete and reject only for `STORAGE_TOO_LARGE`, `STORAGE_CONTENT_MISMATCH` and `STORAGE_TYPE_NOT_ALLOWED`. Throw anything else as it came.

### Task A4: more lines than the limit are never deleted in silence

**Files:** `packages/http/src/inline.ts` (`writeInline`), test `packages/http/src/entity-inline.test.ts`.

- [x] Test `MOD-09 a record with more lines than the limit refuses a save of its lines`: 200 lines by the API and one more by SQL. A PATCH with the 200 that were shown answers 409 `HTTP_INLINE_TOO_MANY`, and 201 rows remain. A PATCH without the collection answers 200.
- [x] Change: `childEntities` already reads one row above the limit. When `held.length > MAX_INLINE_ROWS`, throw before anything is written; the `fix` says to change the lines through their own entity.

### Task A5: a circuit always leaves its trial

**Files:** `packages/http/src/http-fetch.ts`, test `packages/http/src/http-fetch.test.ts`.

- [x] Test `WH-04 a trial that ends in a refusal of ours does not block the host for ever`: `failureThreshold: 2`, two answers of 500, then after `openMs` one answer over `maxResponseBytes`, then a good one. The last call answers 200. The same with a trial that ends in `HTTP_FETCH_BLOCKED`.
- [x] Change: `HTTP_FETCH_TOO_LARGE` is recorded as a success, because the host answered. `HTTP_FETCH_BLOCKED` puts `trial` back to `false` and changes no count.

### Task A6: a long sort value has a cursor

**Files:** `packages/data/src/query/page.ts`, the nine places that write `maxLength: 1024` for a cursor (`routes/` of roles, settings, notifications and users, two each in audit-log and media, and `packages/transfer/src/routes.ts`), tests `packages/data/src/query/page.test.ts` and `packages/http/src/entity-routes.test.ts`.

- [x] Test `DATA-11 a list sorted by a long text goes on to its next page`: an exact `f.string({ max: 255 }).index()`, three rows of `ế` repeated 254 times after a letter. With `pageSize=1`, the cursor walks through the three rows, and `page=1` answers 200.
- [x] Change: export `MAX_CURSOR_LENGTH = 8192` and use it in the routes. A position that is still longer is 400 `DATA_CURSOR_INVALID` with the fix "Sort by a shorter field.", and with `page=` the answer has no `nextCursor`.

### Task A7: a NUL character is a bad request

**Files:** `packages/http/src/server.ts` (the stage that validates), test `packages/http/src/entity-routes.test.ts`.

- [x] Test `SEC-04 a NUL character is refused with 400`: `q=%00`, `filter[code][eq]=%00` and the body `{"name":"a\u0000b"}` each answer 400 `HTTP_VALIDATION_FAILED` with the path of the value.
- [x] Change: after the schema, look for `\u0000` in every string of the query, the parameters and a JSON body, at any depth. A mounted handler, such as an upload, is not read.

### Task A8: a search takes `_`, `%` and `\` as they are

**Files:** `packages/data/src/orm/query.ts` (operators), `packages/http/src/search.ts`, test `packages/http/src/entity-search.test.ts`.

- [x] Test `SR-01 a search finds the signs of a pattern as characters`: rows `nguyen_van`, `nguyenxvan` and `100% cotton`. `q=nguyen_v` finds the first only, `q=100%25` the third only, `q=%25` none.
- [x] Change: a new operator `$startsWith` that folds as `$like` does and compiles to `like ? escape '!'`, as `likePrefix` in `packages/auth/src/user-service.ts` does. `searchWhere` uses it and drops `PATTERN_SIGNS`.
- [x] Look at the index on PostgreSQL. No test: `docs/modules/http.md` says already that PostgreSQL does not read a btree for this prefix with the collation of the columns, and that is so before and after.

### Task A9: a bulk update checks its files

**Files:** `packages/http/src/entity-routes.ts` (`bulk`), test `packages/http/src/entity-files.test.ts`.

- [x] Test `UI-11 a bulk update refuses a file that does not exist`: 400 with the path `body.data.contract` and no row changed; the same for 101 rows, with nothing queued.
- [x] Change: call `checkFiles(def, ctx, data)` beside `validateCustomFields`, only when `context.background !== true`: the request has the media service, and the data is the same for every row. `checkFiles` takes the prefix of its paths as an optional last argument, by default `body`.

### Task A10: one idempotency store for all web processes

**Files:** `packages/server/src/boot.ts`, `packages/http/src/idempotency.ts`, tests `packages/server/src/boot.test.ts` and `packages/http/src/idempotency.test.ts`.

- [x] Test `section 13.1: two web processes answer one Idempotency-Key once`: two servers over one cache; the second answer has `idempotency-replayed: true` and there is one row.
- [x] Test `the memory store drops the keys that expired`: 1,000 keys, the clock moves past `ttlMs`, one more `begin`; the store holds 1 entry. `createMemoryIdempotencyStore` returns `IdempotencyStore & { readonly size: number }` for this.
- [x] Change: `boot` gives `idempotencyStore: createCacheIdempotencyStore(platform.cache)`. The memory store sweeps at a `begin`, at most once a minute.
- [x] Say in the changeset that several web processes need a shared cache driver, and have `bieberkit doctor` warn when they have none. (No new warning: `core-env.ts` refuses `memory` and `file` in production without `APP_SINGLE_NODE=true` already.)

### Task A11: tables that only grow are cleaned

**Files:** create `packages/server/src/housekeeping.ts` and `packages/server/src/housekeeping.test.ts`; modify `packages/server/src/boot.ts` and `packages/auth/src/limits.ts`.

**Interfaces:** `purgeRateLimits(db: Database, olderThanMs?: number): Promise<number>` in `@bieberkit/auth`, by default one day; `housekeepingJob(options: { db: Database; queue: () => Queue }): JobDef<Record<string, never>>`, named `server.housekeeping`.

- [x] Test `MOD-18 what is older than seven days is deleted, and nothing else`: a finished job and a processed id of 8 days go, and those of 6 days stay. A counter of the rate limits goes after 2 days and stays for 1 hour. A waiting job and a dead job of 8 days stay.
- [x] Test: `boot` with the role `scheduler` has the schedule once a day, at `11 4 * * *`.
- [x] Change: the job calls `queue.purge()`, `purgeProcessed(db)` and `purgeRateLimits(db)`, each in its own try, so that one that fails does not stop the others.

---

## Part B: for the maintainer

These touch authorization, authentication and tenant isolation (AGENTS.md, Workflow, 2). The maintainer approved each change as it is recommended here on 2026-12-25.

- [x] **B1, the 412 body (AUTHZ-03, API-13).** Test in `entity-routes.test.ts`: a caller without the mask of `visits` who sends a stale `If-Match` gets no `visits` in `current`. A caller who may update and not read gets only `id` and `version`. Recommended: `withCurrent` builds `current` with the same function as the answer of a write (`respond`), so that scope, masks and the audit of personal data are those of a read.
- [x] **B2, filters of an aggregate (AUTHZ-03, API-15).** Test in `entity-aggregate.test.ts`: `?count=true&filter[visits][gt]=70` is 403 without the mask, as it is for the list. Recommended: the handler makes the check that the list makes on its filters, before `whereOf`.
- [x] **B3, the ETag of a record (API-08).** Test in `entity-routes.test.ts`: after a right to a field is taken away, `If-None-Match` answers 200 without the field. A second test changes a line through its own route and gets 200. Recommended: `W/"<version>-<hash of the body as answered>"`, and `If-Match` reads the number before the `-`, so that a client that sends `W/"3"` still works.
- [x] **B4, `Idempotency-Key` and tenants (DATA-19).** Test in `idempotency.test.ts`: the same key and body in two tenants writes one row in each. Recommended: put `state.tenantId ?? ''` in the scope in `server.ts`. Keys that are in flight at a deploy are forgotten once.
- [x] **B5, the session of a busy stream (RT-01).** Test in `realtime.test.ts`: a signal every 10 seconds, and the session ends. The stream is closed within `heartbeatMs` and 5 seconds. Recommended: keep `checkedAt` for each stream apart from `lastWrite`, and ask when it is older than `heartbeatMs`.

---

## Part C: found by reading, to be shown or decided first

| What                                                                                                                                                                                                                                                                       | Why it waits                                                                                                                                                                     | Next step                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| On MySQL the outbox retries a delete **inside** its transaction. Error 1213 rolls back all of it, so the jobs that were inserted are gone while the retried deletes go through: events may be lost                                                                         | No MySQL here, and ADR 0010 rule 4 asks for this retry                                                                                                                           | A test in `outbox-retry.test.ts` with `DATABASE_URL_MYSQL` that forces a deadlock. Then retry the whole transaction, and amend the ADR |
| `filter[visits][eq]=` with 23 digits may answer 500 on PostgreSQL                                                                                                                                                                                                          | No PostgreSQL here                                                                                                                                                               | A dialect test. Refuse an integer outside of the range of the column                                                                   |
| A job that passes its `timeoutMs` goes on running while its retry starts                                                                                                                                                                                                   | `JobContext` is a public contract                                                                                                                                                | Done on 2026-12-25: ADR 0071 (Q-16)                                                                                                    |
| Deliveries of webhooks and dead jobs have no retention                                                                                                                                                                                                                     | How long is a choice of the product                                                                                                                                              | Done on 2026-12-25: 30 days, a setting each (Q-04, WH-05)                                                                              |
| The media quota loads every file of the tenant into memory at each upload, and two uploads at once may pass it together                                                                                                                                                    | Performance, measured; the second half was wrong: the check before the upload URL already refused both on one database, and could only miss a record on a replica that is behind | Done on 2026-12-25: a sum in SQL, 1.2 s to 8 ms with 100,000 files, and the check reads the primary (MED-07)                           |
| A redirect from https to http on the same host keeps `authorization`                                                                                                                                                                                                       | Done on 2026-12-25: shown by a test                                                                                                                                              | The origin is compared, and `cookie` and `proxy-authorization` go too                                                                  |
| The files of the admin count for the 1,200 requests a minute of an address (SEC-10). An opened screen asks for some 40 files, so people behind one address, or a fast browser test, get 429 for a script and then a page of JSON (shown by a run of `e2e/screens.spec.ts`) | Done on 2026-12-25: the maintainer approved it                                                                                                                                   | A file with a hash in its name is not counted                                                                                          |
| A required text takes a value of spaces only, such as `{"name":"   "}` (shown by a run)                                                                                                                                                                                    | Done on 2026-12-25: refused, not trimmed (SCH-09)                                                                                                                                | The maintainer decides                                                                                                                 |
| The list of webhook endpoints stops at 100 with no next page                                                                                                                                                                                                               | Shown by a test with 101 endpoints                                                                                                                                               | Done on 2026-12-25: `pageSize` and `cursor`, and the admin reads every page (WH-01)                                                    |

## Not reviewed

PostgreSQL, MySQL, Valkey and S3 at run time; the CLI and `create-bieberkit`; `site-kit`; documents; the engine of workflows; the services of pages, menus, SEO, privacy and custom fields; the role service and Better Auth itself. The open items A6, A7, B3 and half of B6 of the [security review](../../audits/2026-12-22-security-review.md) stay open.
