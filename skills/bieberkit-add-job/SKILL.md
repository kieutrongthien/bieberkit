---
name: bieberkit-add-job
description: Add background work to a BieberKit project: a job, a cron schedule, or a job that an event starts, with retries and tests. Use when asked for something to run later, every night, after a record is saved, in the worker, or when mail, webhooks or exports must not slow the request.
---

<!--
  BieberKit

  @file        skills/bieberkit-add-job/SKILL.md
  @description Skill that adds a background job, a schedule or an event subscription to a module of a generated project.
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

# Add a job

A job is a named function with a validated input that the worker role runs. Delivery is at least once, so a job must give the same result when it runs twice. The tenant and the user of the code that dispatched it travel with it.

## Steps

1. `bieberkit make:job <module>.<name>` (the name is lower case with dashes). It writes `jobs/<name>.ts` and lists the job in `module.ts` between the markers.
2. Declare the input with Zod mini (`import * as z from 'zod/mini'`). It is checked when the job is dispatched and again before the handler runs.
3. Write `handler: async (input, context) => { ... }`. `context` has `log`, `jobId`, `attempt`, `tenantId`, `userId`, `requestId` and `signal`. A job gets no services: a service of the module binds what the job needs when the container makes it ([the example](references/job.md)).
4. Start it in one of three ways:
   - **From an event** (the usual way): add `subscriptions: [{ event: 'crm.deal.won', job }]` to the module. The event is written by `emitEvent` in the transaction of the service (`bieberkit-services-and-events`).
   - **On a clock**: add `schedules: [{ job, cron: '0 6 * * *', input: {} }]`. Five fields, in UTC. Only the `scheduler` role runs them, and a missed tick is skipped.
   - **From code**: `await services.queue.dispatch(job, input, { jobId?, delayMs? })`, never inside a transaction (`BK_TX_EXTERNAL_CALL`). A `jobId` that exists answers `duplicate: true` and adds nothing.
5. List the job in `jobs: [...]` of the module. A job that is only in `subscriptions` or `schedules` still needs to be in `jobs`.
6. Choose the policy: `attempts` (1 to 20, default 3), `backoffMs(attempt)` (default 200 ms doubled, at most an hour), `timeoutMs` (default 5 minutes), `queue` (`critical`, `default` or `reports`).
7. Test it with `createTestApp`: do the action, `await app.runOutbox()`, assert the effect. Test the second run too ([the tests](references/job.md)).

## Rules

- Be idempotent: check before you write, or write under a unique key.
- Put an external call (mail, HTTP, search) in a job, never in the transaction that decided it.
- Keep the input small: ids and what changed, not whole rows. Read the row again in the job.
- A job that throws is retried until `attempts` runs out, then it is dead. The admin and `queue.deadLetters()` list dead jobs; `queue.retry(id)` and `queue.discard(id)` act on them.
- A schedule, and an event emitted outside a request, have no tenant. A job over a `tenant: true` entity then fails with `DATA_TENANT_REQUIRED`: carry the tenant id in the input and use `runAsTenant(id, fn)`, or `db.asSystem('why', fn)` for every tenant.
- At `timeoutMs` the delivery fails and `context.signal` is aborted. Give the signal to `http.fetch`, and call `signal.throwIfAborted()` between the parts of a long job. A job that does not listen goes on, and after at most 10 seconds its retry runs beside it.

## Common errors

| Code                           | Fix                                                           |
| ------------------------------ | ------------------------------------------------------------- |
| `QUEUE_INPUT_INVALID` (400)    | The input does not match the schema. Nothing was stored       |
| `QUEUE_SUBSCRIPTION_DUPLICATE` | The same job is subscribed twice to one event                 |
| `QUEUE_JOB_NOT_DEAD` (409)     | `retry` and `discard` act only on dead jobs                   |
| `BK_TX_EXTERNAL_CALL`          | A dispatch inside a transaction: emit an outbox event instead |

## References

- [A job, a schedule and a subscription](references/job.md): a complete example that compiles, and how to test it.

Docs: `node_modules/@bieberkit/queue/docs/queue.md` (rules 1 to 9, "Contributed outbox subscriptions"), `node_modules/@bieberkit/data/docs/data.md` ("Slice 6: outbox and audit log").
