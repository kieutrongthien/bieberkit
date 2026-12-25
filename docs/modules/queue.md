<!--
  BieberKit

  @file        docs/modules/queue.md
  @description Module spec of @bieberkit/queue: the contract, the sync and database drivers, the worker, the outbox glue and the scheduler (slice Q1 of M1.5).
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

# @bieberkit/queue

- Package: `@bieberkit/queue`
- Layer: contracts (it may import `@bieberkit/core` and `@bieberkit/data`)
- Spec sections: 15.1, 7.5, ADR 0010
- Status: **Done on 2026-11-24.** Slice Q1 (the contract, `sync` and `database`) and slice Q2 (the `redis` driver on BullMQ) are merged, and the maintainer, who owns this item, asked the engineer to settle it and tick it.

## Purpose

Runs work after the request: jobs that are retried, delayed, scheduled and restored with the tenant and the user of the code that made them. One contract and one suite of tests for every driver, so switching `QUEUE_DRIVER` changes no application code.

## Public API (slice Q1)

```ts
defineJob<Input>({ name, queue?, input, attempts?, backoffMs?, timeoutMs?, handler(input, context) }): JobDef<Input>
createQueue({ driver: 'sync' | 'database', jobs, db?, logger?, now? }): Promise<Queue>

interface Queue {
  dispatch(job, input, { jobId?, delayMs?, queue? }): Promise<{ id, duplicate }>
  subscribe(event, job, map?): void                  // an event of the outbox is a job
  publisher: OutboxPublisher                         // for the dispatcher of the outbox
  createWorker({ queues?, concurrency?, pollMs?, leaseMs?, heartbeatMs?, stopTimeoutMs? }): Worker
  deadLetters({ queue?, limit?, cursor? }): Promise<{ jobs, nextCursor }>
  retry(jobId); discard(jobId); stats(); purge({ olderThanMs?, deadOlderThanMs? }); close()
}
registerOutbox(db, queue, options?): OutboxDispatcher   // the dispatcher of the outbox with the publisher of the queue
createScheduler(queue, schedules, { db, owner?, lockMs?, now? }): Promise<Scheduler>     // tick(at?), start(), stop()
parseCron(expression): { matches(date) }
queueMigrationSteps                                  // plugin '@bieberkit/queue': bk_jobs, bk_locks
// @bieberkit/queue/testing
queueContractSuite(name, make, { skip? })            // the nine cases of ADR 0010
```

`@bieberkit/data/orm` gains `rawKysely(db)` and exports `retryOnDeadlock`.

## Rules

1. **A job is a descriptor.** `name` is `<module>.<job>` in lower case, `queue` is `critical`, `default` or `reports`, `attempts` is 1 to 20 (3 by default), `backoffMs` is 200 ms doubled each time up to an hour, `timeoutMs` is 5 minutes. A module contributes jobs through the key `jobs` of `ModuleContributions`. A job that no module gave to `createQueue` is `QUEUE_JOB_UNKNOWN`.
2. **Input is checked twice (Q-02).** On `dispatch` (`QUEUE_INPUT_INVALID`, 400, nothing is stored) and again before the handler runs. A stored input that no longer fits is a dead job with the reason and is not retried.
3. **The context travels (Q-10).** `tenantId`, `userId` and `requestId` of `requestContext` are stored with the job, and the worker runs the handler inside that context. A job dispatched outside a request has none, and a tenant entity refuses it as everywhere else.
4. **Delivery is at least once (Q-01).** A dispatch with a `jobId` that exists answers `duplicate: true` and adds nothing, also for a finished job, until `purge` removes it (7 days). The attempt number is informational: a redelivery after a crash may count it again.
5. **The database driver** keeps jobs in `bk_jobs` (`status` `waiting`, `active`, `done`, `dead`). A claim is one short transaction: `FOR UPDATE SKIP LOCKED` on PostgreSQL and MySQL, and the one writer of SQLite. A claimed job is the worker's for a lease that a heartbeat renews. A job whose lease ran out is claimed again, and one that has no delivery left is dead. A failed delivery goes back to `waiting` after the backoff, and the last one is `dead` with its error. Times are epoch milliseconds, and ids are text, so the same statements work on every dialect and with the transaction that the outbox dispatcher hands to the publisher.
6. **The worker has slots for each queue (Q-03).** Each queue has its own loop and its own number of slots (`concurrency` is one number for every queue, or a number for each), so a busy `reports` never keeps `critical` waiting. `stop()` waits for the jobs that run, up to `stopTimeoutMs`. `crash()` is for tests: it leaves what runs unfinished and the lease unreleased.
7. **The outbox glue (Q-06, MOD-18).** `queue.subscribe(event, job)` says that an event is a job. The publisher inserts the job with the transaction that claimed the outbox row, with `job_id = ob-<id>`, so the move is one commit and a redelivered row cannot run twice. An input that the job refuses keeps the row. An event may have several jobs, and `queue.subscribe('*', job)` gives a job every event; a job that is on the event and on `*` runs once. With one job the id stays `ob-<id>`; with several each job has `ob-<id>:<job name>`, so that the deliveries are deduplicated apart. An event that no job asked for is not delivered by this dispatcher and is removed with its batch.
8. **The scheduler (Q-07).** Schedules are five field cron expressions in UTC. The lock of a schedule is a row of `bk_locks`, taken by `update ... where until < now` and a read of the owner, held for 50 s, and the job id names the tick (`sched:<name>:<minute>`). A tick that was missed is skipped. The table is made for every driver, not only `database`, and a schedule that fails does not stop the others of its minute: the tick goes to `onError` once (the server logs it) and is tried again every second until it passes or the minute is over.
9. **Dead letters (Q-04).** `deadLetters` pages by a cursor, newest first. `retry` puts a job back with its deliveries counted from zero, `discard` deletes it, and both refuse a job that is not dead (`QUEUE_JOB_NOT_DEAD`, 409) or does not exist (`QUEUE_JOB_NOT_FOUND`, 404). The routes and the screen are M1.8. `purge({ deadOlderThanMs })` deletes the ones that died longer ago; without the option dead jobs stay. The job `server.housekeeping` calls it every day with the setting `queue.dead-retention-days` (30, from `QUEUE_DEAD_RETENTION_DAYS`).
10. **The `sync` driver** runs the job in the process that dispatches it, with the same checks, the same context and the same backoff, and answers when the job is finished or dead. It has no crash and no second worker.
11. **The timeout (Q-16, ADR 0071).** `context.signal` is aborted when a delivery passes `timeoutMs`, with a `QUEUE_JOB_TIMEOUT` as its reason. Give it to what can be cancelled (`http.fetch`, a task of the pool) and call `signal.throwIfAborted()` between the parts of a long job. The delivery ends when the handler has, or after a grace as long as the timeout and at most 10 s, and the lease is kept until then, so a handler that listens never runs beside its own retry. One that does not listen is left behind with a warning. What a handler returns after its timeout is not kept.

## Errors

| Code                       | Status  | Fix                                                                                                           |
| -------------------------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| `QUEUE_INPUT_INVALID`      | 400     | Send the input that the job declares                                                                          |
| `QUEUE_JOB_INVALID`        | 500/400 | The name, the queue, the attempts, the id or the delay of a job                                               |
| `QUEUE_SCHEDULE_FAILED`    | 500     | Schedules of a minute that were not dispatched, by name. The others were, and the minute is tried again       |
| `QUEUE_JOB_UNKNOWN`        | 500     | Give the job to `createQueue`                                                                                 |
| `QUEUE_DRIVER_UNSUPPORTED` | 500     | Use `sync` or `database` (`redis` comes with slice Q2)                                                        |
| `QUEUE_JOB_NOT_FOUND`      | 404     | Check the id of the job                                                                                       |
| `QUEUE_JOB_TIMEOUT`        | 504     | Raise `timeoutMs` of the job, or split its work. It is the error of the delivery and the reason of its signal |
| `QUEUE_JOB_NOT_DEAD`       | 409     | Only a dead job can be retried or discarded                                                                   |
| `QUEUE_CRON_INVALID`       | 500     | Write five fields: minute hour day month weekday                                                              |

## Tests

`define-job`, `cron`, `sync`, `database.dialects` (the eleven cases of the contract suite and the rules of this driver), `worker.dialects`, `outbox.dialects`, `scheduler.dialects`. The contract suite is `queueContractSuite` and the `sync` driver skips the cases that need a crash, a second worker or queues that run beside each other (6, 7 and 8).

## Left out of slice Q1

- **The `redis` driver on BullMQ** and the `LISTEN/NOTIFY` wake on PostgreSQL (slice Q2, with `bullmq` and `ioredis`, and a row in ADR 0015).
- **`worker_threads` pool** (Q-09), **bulk requests of 101 to 500 rows as a job** (API-14, PERF-05) and **`bieberkit doctor`** reading `maxmemory-policy`.
- **MariaDB.** ADR 0010 measured it, and it is not in the dialects of this repository, so the suite does not run on it.
- **Time zones for cron.** Schedules are in UTC.
- **Mail, cache, storage and the error reporter**, the other items of M1.5, each with its own slice and its own ADR for its library (0016 to 0018, accepted).

## Found while implementing

- **A job id is text, and the job table has no UUID type.** The dispatcher of the outbox hands its raw Kysely transaction to the publisher, with no conversion of values, so `bk_jobs` keeps ids as `varchar(36)` and times as `bigint`.
- **An `active` job whose lease ran out may have no delivery left.** The claim counts the delivery and would run it once more than `attempts`, so it is made dead instead, with the reason.
- **Case 6 needs a slot count for each queue.** One shared pool lets four slow `reports` jobs keep `critical` waiting, so each queue has its own loop and slots.

## The result of a job (Q-15)

Prepared on 2026-11-24. A handler may return JSON, and the queue keeps it for the caller: a bulk call that runs as a job (API-14), an export, an import with its failed rows (IO-02).

```ts
handler(input, context): Promise<JobResult | void>          // JobResult is any JSON value
queue.status(jobId): Promise<JobStatus | undefined>          // { id, name, queue, status, attempts, result?, error?, tenantId?, userId?, createdAt, finishedAt? }
```

1. **What is kept.** The value that a handler returns is stored as JSON with the job when it is done, in the new column `bk_jobs.result` (migration step `jobs-result`, version 0.2.0: `MEDIUMTEXT` on MySQL, because `TEXT` holds 64 KB and the answer of a bulk call of 500 rows is more; `TEXT` elsewhere). A job that returns nothing has no `result`.
2. **Limits.** A result that is not JSON (a `bigint`, a cycle) or is over 1 MiB is not kept, a warning is logged, and the job is still done: its work was done, and a retry would do it twice.
3. **`status(jobId)`** answers where the job is (`waiting`, `active`, `done`, `dead`), its attempts, its result when done, its last error when it failed, and the tenant and the user that dispatched it, so that a route can show a job to its owner only. An id that does not exist is `undefined`. It lasts as long as the job does: 7 days after it ends.
4. **Same on every driver.** The contract suite has a tenth case for it.
5. **The input too.** An input of a job is at most 1 MiB as JSON on every driver (`QUEUE_INPUT_TOO_LARGE`, 413): a job that fits on one driver fits on all. On MySQL the column `input` is made `MEDIUMTEXT` by the step `jobs-input-wide` (0.2.0), because `TEXT` holds 64 KB.

## Worker pool for CPU-heavy work (Q-09)

Prepared on 2026-11-23. `createWorkerPool` runs a task on a `worker_threads` thread, so a PDF, a spreadsheet or an image transform that holds the CPU for seconds does not stop the timers, the heartbeats and the other jobs of the worker role. It needs no dependency.

```ts
createWorkerPool({ size?, maxQueued?, idleMs?, maxHeapMb?, logger? }): WorkerPool
pool.run<Result>(task: URL | string, input, { timeoutMs?, signal?, transfer? }): Promise<Result>
pool.stats(): { threads, busy, queued, completed, failed }
pool.close()
```

1. **A task is a module.** Its default export is `async (input) => result`. `task` is the URL or the absolute path of a file of the project, never a value that a user can choose: a relative path, a name, `http:`, `data:` or `node:` is `QUEUE_TASK_INVALID`. Input and result are copied (structured clone); an input that cannot be cloned is `QUEUE_TASK_INVALID`, and `transfer` moves buffers instead.
2. **A job uses it.** A handler of a job calls `pool.run`, so retries, the dead-letter list, the context of the dispatcher and the lease are the ones of any job. The thread has no request context, so the task gets the ids it needs in its input.
3. **Size and queue.** At most `size` threads (cores minus one, between 1 and 4), made when needed. A task waits in a FIFO queue of at most `maxQueued` (100), and one that does not fit is `QUEUE_POOL_FULL` (503). A thread with no task for `idleMs` (30 s) ends, and the next task starts a new one.
4. **A task that goes wrong costs its thread, not the process.** Over its `timeoutMs` (60 s): the thread is ended and the call is `QUEUE_TASK_TIMEOUT` (504). A thread that ends (`process.exit`), throws outside the task or passes `maxHeapMb` (256): `QUEUE_TASK_CRASHED`. A task that throws: `QUEUE_TASK_FAILED`, with the error of the task, its name, message and stack, as the `cause`, and the thread goes on. In every case the tasks behind it run on a thread of their own.
5. **Cancelling.** An `AbortSignal` takes a task out of the queue, or ends the thread of a task that runs (`QUEUE_TASK_ABORTED`).
6. **Closing.** `close` fails the tasks that wait and the ones that run with `QUEUE_POOL_CLOSED` and ends the threads. A closed pool refuses tasks.
7. **Source and build.** The code of a thread is a string inside the pool, so it works the same from the source and from the build. A task in TypeScript runs on Node 24.12 and later, which strip the types.

Tests: `pool.test.ts` (22 cases, on Node 24.12 and 26): result and clone, the task URL, errors, an event loop that stays free (a task that burns 400 ms does not delay a timer of 10 ms by more than 150 ms), size, order, reuse, a full queue, idle threads, a timeout, an exit, an error outside the task, memory, aborting and closing.

## Wake by LISTEN/NOTIFY on PostgreSQL (Q-06, ADR 0019)

Prepared on 2026-11-24.

```ts
interface WakeSource { listen(onWake: (queue: QueueName | undefined) => void): Promise<() => Promise<void>> }
createWorker({ pollMs?, wake?: WakeSource, ... })
// @bieberkit/queue/postgres
pgWakeSource({ url, logger?, retryMs?, maxRetryMs? }): WakeSource
```

1. **The notification is part of the insert.** On PostgreSQL `insertJob` also runs `pg_notify('bk_jobs', <queue>)` in the same transaction, for a job that was added (a duplicate `jobId` adds none). PostgreSQL holds it until the commit, so a worker never wakes for a job that is not there, and an insert that is rolled back wakes nobody. The path of the outbox is the same: the publisher inserts in the claiming transaction of the dispatcher.
2. **The worker takes a hint.** `start()` calls `wake.listen`, and `stop()` and `crash()` call the function that it answered. A hint wakes the loops of the worker at once. If `listen` fails, the worker logs one warning and polls.
3. **The poll stays.** A hint is never the truth. With a source the poll can be long (`pollMs: 30_000`), and it also covers a job whose `delayMs` has just passed, which no notification announces.
4. **`pgWakeSource`** holds one connection of its own (`application_name = bieberkit-queue-listener`), outside the pool, with `LISTEN`. It needs a direct connection or a pooler in session mode: PgBouncer in transaction mode cannot serve `LISTEN`. When the connection is lost it connects again after 500 ms, doubled up to 30 s, with one warning for a loss; each time it is connected it calls `onWake(undefined)`, "look at every queue", because the notifications of the time away are gone. A payload that is not a queue name is the same hint. A notification on another channel is ignored.
5. **Other dialects** have no notification and poll as before. A `WakeSource` is a port, so another one (a broker) is a new adapter.

Tests: `wake.dialects.test.ts`, on PostgreSQL: a worker that polls every 30 s takes a job of another queue object within a moment (and does not without a source), the hint carries the queue, a duplicate announces once, a rolled back insert and an uncommitted one wake nobody, the connection that is killed comes back and the next job wakes, `stop` closes the connection, other channels and bad payloads, a source that cannot connect, a source that throws; on every dialect, a worker that stops before its source is ready stops it.

## The redis driver on BullMQ and Valkey (ADR 0010, ADR 0020)

Prepared on 2026-11-24. **It installs only after a maintainer adds `allowBuilds: { msgpackr-extract: false }` to `pnpm-workspace.yaml` (ADR 0020).** Until then the branch `feat/queue-redis` is not for `main`.

```ts
// @bieberkit/queue/redis
createRedisQueue({ url, jobs, prefix?, logger?, errorReporter?, now? }): Promise<Queue>
createQueueFromConfig({ QUEUE_DRIVER, REDIS_URL }, { jobs, db?, prefix?, logger?, errorReporter? }): Promise<Queue>
```

1. **Same contract, same suite.** The queue has `dispatch`, `subscribe`, `publisher`, `createWorker`, `deadLetters`, `retry`, `discard`, `stats`, `purge` and `close`, and passes the nine cases of ADR 0010 and the tenth of the result of a job (`queueContractSuite`), with none skipped. `status` reads the state, the `returnvalue` and the failed reason of the job of BullMQ.
2. **A BullMQ queue and a worker for each of `critical`, `default` and `reports`**, so a busy `reports` never keeps `critical` waiting (Q-03). A worker takes its slots from `concurrency`. Keys are under `prefix` (`bk` by default), so apps can share one Valkey.
3. **The job.** The input is stored as text with the tenant, the user, the request id and a token. `jobId` is the id of BullMQ, written with `j-` in front and `%` and `:` as percent codes, because BullMQ refuses ids that are whole numbers or have a colon. `add` with an id that exists answers the first job, so the token says who was first: `duplicate` is true when it is not ours (Q-01). Finished jobs are kept for 7 days, as in the table of the database driver, so the id keeps deduplicating.
4. **Retries.** `attempts` of the job, and a backoff strategy that calls `backoffMs(attempt)` of the job. A job whose stored input no longer fits, or that is not registered, is an `UnrecoverableError`: no second attempt (Q-02).
5. **Dead jobs.** BullMQ keeps them as failed. `deadLetters` pages them newest first (the cursor is an offset), `retry` puts one back with its attempts counted again from zero, and `discard` removes it. A job that fails for good, and one that stalls more than twice, is logged and reported once (OBS-06).
6. **A worker that dies.** The lock of a job lasts `leaseMs` and is renewed every `heartbeatMs`. The stalled check of any worker, every `leaseMs`, gives the job to another worker (case 7). A job that stalls three times is dead.
7. **The outbox.** The publisher adds the job to Valkey and does not use the transaction of the dispatcher. If the row is not deleted afterwards, it is published again, and the id of the message (`ob-<id>`) makes the second add a no-op.
8. **The scheduler** is the same one (`createScheduler`): it takes the lock of a tick in the database of the project, and the id of a job that names the tick makes a lost lock harmless.
9. **Valkey needs `maxmemory-policy noeviction`** (Q-08): a job that is evicted is lost. `checkRedisInstances` of `@bieberkit/cache/bentocache` checks it for `doctor`, and BullMQ logs a warning of its own.
10. **Not done.** The wake is BullMQ's own (blocking commands), so `wake` is ignored. A cursor by offset can skip or repeat a job when dead jobs are added or removed between two pages.

Tests: `adapters/redis/redis.test.ts` against a Valkey with `noeviction` (`QUEUE_TEST_REDIS_URL`; `BK_REQUIRE_DIALECTS=all` makes a missing URL fail): the nine cases, the ids, dead letters (pages, retry, discard, refusals), an input that no longer fits, a poison job that stalls, the outbox, stats and purge, two prefixes on one server, the config.

## Two fixes of the wake and the claim (2026-11-24)

1. **A wake is kept (Q-06).** A hint that arrived while a loop of the worker was in the middle of a claim used to be lost, and the loop then slept a whole poll (30 seconds, with a wake source). Each loop now has a `createWakeSignal()` (exported from `@bieberkit/data/orm`, where the outbox dispatcher uses it for the same reason): a wake that finds nobody asleep is kept for the next sleep. Test: `wake.dialects.test.ts`, eight rounds in which the job is added and the hint comes at once, with a poll of 30 seconds; `wake-signal.test.ts` in the data package for the signal itself.
2. **The claim is READ COMMITTED on MySQL.** The default isolation (REPEATABLE READ) keeps gap locks, so the claims of `critical`, `default` and `reports`, woken together, locked each other's rows, and `SKIP LOCKED` skipped a job that was due until the next poll. PostgreSQL is READ COMMITTED already, and SQLite has one writer.

## Traces and metrics (OBS-02, OBS-03, ADR 0023)

`createQueue`, `createRedisQueue` and `createQueueFromConfig` take `tracer` and `metrics`. A dispatch is a `producer` span named `dispatch <job>` (`bk.job.name`, `bk.queue`), and each delivery is a `consumer` span named `job <job>` (`bk.job.attempt`) that is a child of the code that dispatched. The trace travels in the job: `traceparent` is a column of `bk_jobs` (step 0.3.0), a field of the BullMQ data, and a field of the outbox row (step 0.4.0 of `@bieberkit/data`), so a request, the event that it emitted and the job that the event became are one trace. A row from before the column has none, and its delivery starts a trace. The log lines of the handler carry the `traceId` and the `spanId` of the delivery, also when no tracer is set (the trace of the caller). A failed delivery fails its span with the class and the code of the error, never its message. `bk_job_duration_seconds{queue,job,outcome}` times each delivery, and `bk_queue_jobs{queue,status}` is read from `stats()` when the metrics are scraped.

## Contributed outbox subscriptions (S0, BPL-04)

A module or plugin contributes `jobs` and `subscriptions` through `ModuleContributions`. The public API is:

```ts
interface QueueSubscription<Input = unknown> {
  readonly event: string;
  readonly job: JobDef<Input>;
  readonly map?: (message: OutboxMessage) => Input;
}
applySubscriptions(queue: Queue, subscriptions: readonly QueueSubscription[]): void;
```

Without `map`, job input is the event payload. Boot and seed install these mappings through their shared platform setup; the test app installs them on its sync queue. Only worker/dev starts the real outbox loop. Tests explicitly call `app.runOutbox()` after the service transaction has committed; a rollback leaves no row and runs no job. Delivery keeps the existing stable outbox job id and Q-01 guarantees; the helper does not promise exactly-once side effects beyond the queue's deduplication window.

Every driver shares the registration check: the same job twice for one event (or twice for `*`) throws `QUEUE_SUBSCRIPTION_DUPLICATE` (500). This replaces silent overwrites and preserves the original mapping. Another job on the same event is allowed (Q-06, ADR 0062): the event goes to each job, in the order they were subscribed.

Tests: `subscriptions.test.ts`, the `BPL-04` shared queue-contract case on sync/database/Redis, and boot/test-app integration cases. Media-object deletion is an application delivered in S4 rather than part of this generic mechanism.

Subscription registration rejects a job absent from the queue registry with `QUEUE_JOB_UNKNOWN` (500), before an outbox batch can be claimed. The runtime owns the built-in `mail.send` subscription for transactional authentication mail. Boot, seed and test-app initialization release acquired resources if registration fails, preserving the original configuration error.

## Realtime signals (RT-02, ADR 0059)

The worker role sends a signal for each outbox row that makes one, and the web role receives them. The ports are `SignalSender` and `SignalSource` of `@bieberkit/queue`, and `withSignals(publisher, sender)` wraps the publisher of the queue: the row goes to the queue first, then the signal is sent, so a publisher that fails sends none. `registerOutbox(db, queue, { signals })` does the wrapping.

`createValkeyRealtime({ url, prefix?, logger? })` of `@bieberkit/queue/redis` is the driver, on the pub/sub channel `<prefix>:rt` (`bk:rt` by default). Its sender never throws and never waits for the network: it keeps at most 1,000 signals in flight, gives each command 2 seconds, and logs one warning for each loss. Its source calls `onLost` when the connection came back after a loss, because the signals of the time away are gone. If Valkey refuses the subscription when the web role starts, `subscribe` still answers, logs one warning and subscribes when the connection is ready, then calls `onLost`. A message that is not a signal is ignored, with one warning until a good one comes. Pub/sub holds nothing in memory, so `noeviction` (Q-08) is no concern of the channel. Tests: `realtime.test.ts` and `adapters/redis/realtime.test.ts` (an in-memory connection, and a real Valkey when `QUEUE_TEST_REDIS_URL` is set).
