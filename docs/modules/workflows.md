<!--
  BieberKit

  @file        docs/modules/workflows.md
  @description Module spec of the workflows package: defineWorkflow, the run and step tables, the advance, sweep and wake jobs, compensation and the waits (WF-01 to WF-05).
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

# @bieberkit/workflows

- Package: `@bieberkit/workflows`
- Layer: contracts (it may import `@bieberkit/core`, `@bieberkit/data` and `@bieberkit/queue`)
- Spec sections: 10.7 (WF-01 to WF-06), MOD-04, Q-01, Q-06, DATA-09
- Status: Draft. ADR 0063 (Proposed). The tests are written first and the engine waits for the maintainer.

## Purpose

Runs a multi-step operation that touches several modules or outside systems, so that it survives a crash, undoes itself when it fails, and can wait for an event or a time without holding a worker. It does not decide who may approve (that is an entity transition) and does not draw a screen (the plugin `workflows` does, in S5b).

## Public API

```ts
defineWorkflow<Input>({ name, input, steps }): WorkflowDef<Input>
step: { name, run(ctx): Promise<Output>, compensate?(ctx): Promise<void>, attempts?, backoffMs? }
waitForTimer({ name, ms }): Step
waitForEvent({ name, event, match?(payload, ctx), timeoutMs? }): Step
waitForTransition({ name, entity, transition, recordId(ctx) }): Step
ctx: { input, outputs, runId, idempotencyKey, tenantId, log }
// the service of the container: services.workflows
start(workflow, input, { id? }): Promise<{ runId }>
get(runId), list(query), retry(runId), cancel(runId)
workflowsMigrationSteps, WORKFLOWS_PLUGIN, tables bk_workflow_runs and bk_workflow_steps
jobs: workflows.advance, workflows.wake (on *), workflows.sweep (every minute)
```

## Behavior

1. **WF-01** A workflow is a list of named steps, each with `run` and `compensate`; a module contributes it as `workflows`. A name is `<module>.<workflow>`, a step name is unique in its workflow, and a duplicate stops the boot. It runs in the worker role.
2. **WF-02** The run row is saved after every step, with the output and the next step, in one transaction with its history row. A crash resumes at the step that was running, and a finished step does not run again.
3. **WF-03** A step is retried by its backoff. After its last attempt the compensations of the finished steps run in reverse order and the run is `compensated`, or `failed` when a compensation fails for good.
4. **WF-04** A timer or an event wait stores `wake_at` or `wait_event` and the run is `waiting`: no worker is held and a restart loses nothing. A sweep every minute wakes due runs. An event wakes the waiting runs of its own tenant that wait for it.
5. **WF-05** `waitForTransition` waits for the event of an entity transition, so an approval rule is the rule of the entity.
6. **DATA-09** A run belongs to a tenant, runs as that tenant, and is woken only by an event of that tenant.
7. **Cancel** enters the compensation path from `running` or `waiting` and ends `cancelled`, or `failed`.

## Errors

| Code                          | Status | Fix                                                                  |
| ----------------------------- | ------ | -------------------------------------------------------------------- |
| `WORKFLOW_DEFINITION_INVALID` | 500    | A name `<module>.<workflow>`, 1 or more steps with unique names.     |
| `WORKFLOW_UNKNOWN`            | 404    | Contribute the workflow in `workflows` of a module.                  |
| `WORKFLOW_INPUT_INVALID`      | 400    | Send the input that the workflow declares.                           |
| `WORKFLOW_RUN_NOT_FOUND`      | 404    | Check the id of the run.                                             |
| `WORKFLOW_RUN_STATE`          | 409    | Retry only a `failed` run, and cancel only a running or waiting one. |

## Configuration

None. The tables come from `workflowsMigrationSteps`.

## Tests

`packages/testing/src/workflows.dialects.test.ts` on SQLite, PostgreSQL and MySQL, and the unit tests of `packages/workflows/src`. Per requirement: a crash after step 2 resumes at step 3 (WF-02); retry, reverse compensation, `compensated` and `failed` (WF-03); a timer and an event wait survive a restart and hold no worker (WF-04); a transition wakes the run of its record and no other (WF-05); another tenant's event wakes nothing (DATA-09); a duplicate event and a duplicate claim are harmless.

## Open questions

- Retention of finished runs.
- The realtime signal for the admin view (S5b).
