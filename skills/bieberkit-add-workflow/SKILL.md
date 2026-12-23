---
name: bieberkit-add-workflow
description: Add a workflow to a BieberKit project: steps that survive a crash, undo themselves, wait for a time or an event. Use for work of many steps across systems, such as an order, an onboarding or an approval that must not be left half done.
---

<!--
  BieberKit

  @file        skills/bieberkit-add-workflow/SKILL.md
  @description Skill that adds a workflow with steps, compensation, timers and waits to a module of a generated project.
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

# Add a workflow

A workflow is a list of named steps. Its state is saved after each step, so a crash resumes where it stopped. A step that fails for good makes the finished steps undo themselves in reverse order. A wait holds no worker. Use a plain job (`bieberkit-add-job`) when there is one step, and a state transition of an entity (`bieberkit-add-entity`) for an approval rule.

## Steps

1. Write `workflows/<name>.ts` in the module. Name it `<module>.<workflow>`.
2. Declare it with `defineWorkflow({ name, input, steps })`. `input` is a Zod mini schema. A step is `{ name, run(ctx), compensate?(ctx), attempts?, backoffMs?, timeoutMs? }`, with unique names ([the example](references/workflow.md)).
3. `ctx` has `input`, `outputs` (what the finished steps returned, by step name), `runId`, `idempotencyKey`, `tenantId`, `log` and `signal` (aborted when a try passes `timeoutMs`). A step must be safe to run twice: give what is external the `idempotencyKey`.
4. To wait without holding a worker: `waitForTimer({ name, ms })`, `waitForEvent({ name, event, match?, timeoutMs? })`, or `waitForTransition({ name, entity, transition, recordId })`. An approval is a transition of an entity, never an `if` in the workflow.
5. List it in the module: `defineModule({ ..., workflows: [fulfil] })`.
6. Start it from a service, after the commit that decided it: `await services.workflows.start(fulfil, input)` answers `{ runId }`. `get(runId)` reads the run and its history; `retry(runId)` goes on from a failed one; `cancel(runId)` compensates a running or waiting one.
7. Apply the migration: the tables `bk_workflow_runs` and `bk_workflow_steps` come with the framework steps (`bieberkit migrate`). The plugin `workflows` adds the admin screen of the runs and the permissions `workflows.read` and `workflows.manage`.
8. Test the path of success and the path of compensation ([the tests](references/workflow.md)).

## Rules

- A run belongs to a tenant, runs as that tenant, and is woken only by an event of that tenant.
- A compensation that fails for good stops the run as `failed`, for a person to look at. A `failed` run is the only one that `retry` accepts.
- A step that waits for an event does not see an event that came before the wait began: check the state of the record first.
- A step may call outside systems: a workflow runs in the worker, not inside a transaction of a request.
- Keep the output of a step small and JSON: it is stored.

## Common errors

| Code                                | Fix                                                                               |
| ----------------------------------- | --------------------------------------------------------------------------------- |
| `WORKFLOW_DEFINITION_INVALID` (500) | The name is `<module>.<workflow>` and the steps are one or more with unique names |
| `WORKFLOW_UNKNOWN` (404)            | The workflow is not in `workflows` of a module                                    |
| `WORKFLOW_INPUT_INVALID` (400)      | The input does not match the schema                                               |
| `WORKFLOW_RUN_STATE` (409)          | Retry only a `failed` run; cancel only a running or waiting one                   |

## References

- [A workflow, a start and its tests](references/workflow.md): an example that compiles, and how to test success, compensation and waits.

Docs: `node_modules/@bieberkit/workflows/docs/workflows.md` (WF-01 to WF-06, the engine API, the admin routes).
