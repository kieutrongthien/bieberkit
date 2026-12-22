<!--
  BieberKit

  @file        docs/adr/0063-workflows.md
  @description Decision record: workflows as a package with persistent runs, retry, compensation in reverse, and waits for an event or a timer that hold no worker (WF-01 to WF-06).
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

# 0063. Workflows: a package with persistent runs, waits and compensation

- Status: Accepted
- Date: 2026-12-18
- Deciders: Bieber Kieu
- Requirements: WF-01 to WF-06, MOD-04, Q-01, Q-06, MOD-16, MOD-18, DATA-09, P1, P9

## Context

MOD-04 says that a multi-step operation across modules or external systems is a workflow, each step with a compensation. WF-01 to WF-06 ask for `defineWorkflow`, state saved after every step, retry with backoff, compensation in reverse, waits for an event or a timer that hold no worker, approvals as entity transitions, and an admin view with retry and cancel. The module contribution `workflows` is named in the spec (section 8) and in `ModuleContributions`, and nothing implements it.

What exists and binds the design: a queue with at-least-once delivery and no order (Q-01), jobs that carry the tenant of the code that dispatched them, a queue that now gives an event to several jobs and has `*` (ADR 0062), entity transitions that emit `<entity>.<transition>` events (MOD-06), a `schedules` contribution, and `PluginMigrationStep` tables for packages (search, transfer). The `sync` queue driver runs a delayed job by sleeping inline, so a timer cannot rest on delayed jobs.

The maintainer chose on 2026-12-18: a new package for the engine and a plugin for the admin view, and a cancel that runs the compensations.

## Options

| Option                                | For                                                                                            | Against                                                                                           |
| ------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| A. New package `@bieberkit/workflows` | Optional, own tables, own tests. Layer `contracts` like search and transfer. Queue stays thin. | A new package: an ADR line, a layer entry, a release unit.                                        |
| B. Inside `@bieberkit/queue`          | No new package.                                                                                | The queue gains persistent multi-step state and tables that every project carries.                |
| C. In `@bieberkit/core`               | One import for modules.                                                                        | Core is the foundation layer, with Node.js built-ins only (PKG-04). It cannot know data or queue. |

## Decision

Option A, with the admin part in `plugins/workflows` (later slice S5b).

**Declaration.** `defineWorkflow({ name, input, steps })`. A step is `{ name, run(ctx), compensate?(ctx), attempts?, backoffMs? }`; the three wait helpers `waitForTimer`, `waitForEvent` and `waitForTransition` make steps of another kind. `ctx` has `input`, `outputs` by step name, `runId`, `idempotencyKey` (`<runId>:<step>`), `tenantId` and `log`. A module contributes `workflows: [...]`; the server registers them and a duplicate name stops the boot.

**State.** `bk_workflow_runs` holds one row for each run: `id, tenant_id, workflow, status, input, step_index, outputs, attempt, wake_at, wait_event, error, version, created_at, updated_at, finished_at`. `bk_workflow_steps` holds one row for each attempt of a step: `run_id, step, phase (run or compensate), attempt, outcome, error, at`. Statuses: `running`, `waiting`, `compensating`, `completed`, `compensated`, `failed`, `cancelled`. Both tables are made by `workflowsMigrationSteps`. A raw table is outside the ORM tenant filter (DATA-09), so every query of the engine names `tenant_id`.

**One step at a time.** The job `workflows.advance { runId }` takes the step before it runs it: a compare-and-set on `version` writes a lease in `wake_at` (the time of a try, `timeoutMs`, and 30 seconds), and `turn` reads a `wake_at` in the future as a wait, so a second worker, a duplicate delivery or a sweep that meets the lease leaves the step alone. The worker then runs the step, and in one transaction writes its output, the new `step_index` and the history row (a second compare-and-set), and dispatches `workflows.advance` again. A step runs outside that transaction (it may call anything). A try that takes longer than `timeoutMs` (5 minutes unless the step says) fails as a try and aborts `ctx.signal`. After a crash, or when a worker is held for longer than its lease, the sweep gives the run again and the step runs again; so a step runs once at a time, and twice only after a crash or a timeout. Steps are idempotent by contract and get `idempotencyKey`. (Amended 2026-12-22: the first version claimed the run only when it saved the step, so two workers could run the same step at once.)

**Failure.** A step that throws writes a history row and sets `attempt` and `wake_at` by its backoff (3 attempts, 1 s doubling, by default). After the last attempt the run is `compensating`: `compensate` of every finished step that has one runs in reverse, each with its own attempts. The run ends `compensated`, or `failed` when a compensation fails for good, and `failed` is for a person to look at. A step with no `compensate` is skipped. Cancel marks a `running` or `waiting` run, and the next turn enters `compensating`, so a step that is running is not cut off: when it ends, the run keeps it as finished and undoes it with the steps before it. The run ends `cancelled`, or `failed` when a compensation fails. `retry` of a `failed` run goes on from the compensation that failed.

**Waits.** A timer step stores `wake_at`; an event step stores `wait_event` (and `wake_at` for its timeout) and the status `waiting`, and the job returns: no worker is held. A scheduled job `workflows.sweep` (`* * * * *`) dispatches `workflows.advance` for runs whose `wake_at` is due, which also serves the backoff of a retry, so no delayed job is used and the three queue drivers behave alike. A job `workflows.wake`, subscribed to `*` (ADR 0062), reads the `waiting` runs of the tenant of the event whose `wait_event` is that name (an index on `(tenant_id, wait_event)`), asks `match(payload, ctx)`, stores the payload as the output of the step and advances. An event that arrives twice finds the run already moved. A timeout that passes without the event is the failure of the step.

**Approvals.** `waitForTransition({ entity, transition, recordId })` is `waitForEvent` on `entityEventName(entity, transition)` that matches the id of the record. The rule of who may approve stays in the entity (MOD-06 and its permission), and the workflow only waits.

## Consequences

- Each event costs one more job (`workflows.wake`), also when no run waits. It is one indexed read, and none when no workflow waits for that event. A project that declares no workflow registers no job, no subscription and no schedule.
- Timers and retries have the granularity of the sweep, one minute.
- A step that is not idempotent can run twice after a crash or a timeout (the lease has passed and the sweep gave the run again). The contract says so and gives the key. A step that does not stop at `ctx.signal` goes on running after its timeout, so its effects can overlap with the next try.
- Runs and history are never pruned by the engine. A retention rule is a follow-up.
- A step that is cancelled while it runs may have done its work: it is undone, so its `compensate` must cope with a step that did not finish all its effects.
- `sweep({ now })` is a test seam: the work that the call starts counts the time as `now`, through the async context of the call. Stored times are always the real clock.
- A job that advances a run reads the row by its id, and runs the step as the tenant of the row. The calls of a person (`get`, `list`, `retry`, `cancel`) name the tenant of the caller, and the sweep reads the ids of the due runs of every tenant, as the scheduler does.
- A wait helper takes the type of the input by name (`waitForEvent<Input>`): the type of the outer call is not fixed yet when TypeScript checks the helper.
- No new runtime dependency.

## Spec changes

- WF-01 to WF-05: the declaration, the tables, the statuses, the compensation and the waits as above. WF-06 waits for S5b.
- Section 4.1: the package `@bieberkit/workflows` in the contracts layer. `docs/modules/workflows.md` is new, and the roadmap item is ticked in two parts.

## Follow-ups

- S5b: `plugins/workflows` with the routes, permissions and the admin view.
- Retention of finished runs. A shipped skill to add a workflow (M3.3).
