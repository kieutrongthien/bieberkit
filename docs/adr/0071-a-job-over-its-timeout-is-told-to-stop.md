<!--
  BieberKit

  @file        docs/adr/0071-a-job-over-its-timeout-is-told-to-stop.md
  @description ADR 0071: a job that passes its timeout is told to stop by an AbortSignal, and its next delivery waits for it, for a while (Q-01, Q-16).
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

# 0071. A job over its timeout is told to stop

- Status: Proposed
- Date: 2026-12-25
- Deciders: Bieber Kieu
- Requirements: Q-01, Q-05, Q-16, WF-03, WH-04, API-14

## Context

A job has a `timeoutMs` (5 minutes unless it says). `runDelivery` raced the handler against a timer, and at the timeout it recorded a failed delivery. Nothing told the handler. It went on, and with the default backoff of 200 ms its next delivery started beside it. Three things follow:

- Two deliveries of one job run at once, although one worker holds the lease. A handler that is safe to run twice, one after the other, is not always safe to run twice at once.
- A bulk call (API-14) has one attempt. It was recorded as dead while it went on and could still commit, so a person read "failed" about rows that had changed.
- A slow job gets slower: every retry adds one more copy of the same work.

JavaScript cannot end a function from outside, so the handler has to take part. A step of a workflow already gets a `signal` for this (WF-03).

## Options

| Option                                                                     | For                                                       | Against                                                                                                     |
| -------------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| A. Do nothing, and document it                                             | No change                                                 | The three problems stay                                                                                     |
| B. `signal` in `JobContext`, and the failed delivery is recorded at once   | Small, as in a workflow                                   | The next delivery may start while the handler still rolls back                                              |
| C. `signal`, and the delivery ends when the handler has, or after a grace  | No overlap for a handler that listens; bounded for others | A slot of the worker is held for the grace; a handler that does not listen can still overlap after it       |
| D. `signal`, and the delivery ends only when the handler has, however long | Never an overlap in one worker                            | A handler that hangs holds its slot for ever: the timeout would no longer protect the queue                 |
| E. Run every job in a thread or a process of its own, and end it           | Works for a handler that does not listen                  | A handler uses the services, the ORM and the context of the process. The worker pool (Q-09) is there for it |

## Decision

C.

1. **The signal.** `JobContext.signal` is aborted when the delivery passes `timeoutMs`. Its reason is a `QueueError` with the code `QUEUE_JOB_TIMEOUT`, which is also the error of the delivery.
2. **The grace.** The delivery then waits for the handler to end, for as long as the timeout of the job and at most 10 seconds. The worker keeps the lease meanwhile, so no other worker takes the job. After the grace the delivery is recorded as failed and a warning names the job.
3. **Late is failed.** What a handler returns after its timeout is not kept, and the delivery is a failed one. A handler that returns early because it was told to stop cannot be told from one that finished.
4. **`http.fetch` takes a `signal`.** It ends the call, the body and the waits between retries, throws the reason, and does not count for the circuit of the host. Without it a job could not cancel its calls, since `fetch` itself is refused in a project (`BK_OUTBOUND_RAW`).
5. **The jobs of the framework that listen** are those that can be long: a bulk call (before each row and before the write, so it changes all or nothing), an export (before each page and before the file), and the delivery and the pruning of webhooks. An import runs in turns of a minute, and the PDF, the sheets and the images have a limit of their own.

## Evidence

Case 11 of the contract suite of the queue drivers: a handler that needs 60 ms to end after the abort runs twice and never beside itself. Without the change its signal is missing and the case fails. `sync.test.ts` holds the handler that does not listen, and the one that ends in the grace.

## Consequences

- A job that listens never runs beside its own retry in the normal case. Q-01 is unchanged: delivery is at least once, and a worker that lost its lease may still overlap with the next.
- A job that passes its timeout holds its slot for up to 10 seconds more.
- `signal` is a new required property of `JobContext`. A handler needs no change. A test that builds a context by hand has to add one, such as `new AbortController().signal`.
- Not decided here: the signal is not aborted when the worker shuts down. `stop` waits for the jobs that run, as before (Q-05).

## Spec changes

- Section 15.1: the new Q-16.
- `docs/modules/queue.md`, `docs/modules/http.md` and `docs/modules/webhooks.md`.

## Follow-ups

- None.
