---
name: bieberkit-add-workflow
description: Add a workflow to a module of a BieberKit project: steps with compensation, timers and waits. Use for work of many steps that must survive a crash, such as an order, an onboarding or an approval.
---

<!--
  BieberKit

  @file        skills/bieberkit-add-workflow/SKILL.md
  @description Skill that adds a workflow to a module of a generated project.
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

A workflow is a list of named steps. Its state is saved after each step, so a crash resumes where it stopped, and a step that fails for good undoes the finished steps in reverse order.

## Steps

1. Write the file `workflows/<name>.ts` of the module. Name it `<module>.<workflow>`.
2. Declare it:
   `defineWorkflow({ name: 'orders.fulfil', input, steps: [...] })`. `input` is a Zod schema. A step is `{ name, run(ctx), compensate?(ctx), attempts?, backoffMs? }`. Step names are unique in the workflow.
3. `ctx` has `input`, `outputs` (what the finished steps returned), `runId`, `idempotencyKey`, `tenantId` and `log`. `tenantId` is as that of a route: none in a project with one tenant, so do not require it. A step must be safe to run twice: use `idempotencyKey` for what is external.
4. To wait without holding a worker: `waitForTimer({ name, ms })`, `waitForEvent({ name, event, match?, timeoutMs? })`, or `waitForTransition({ name, entity, transition, recordId })`. An approval is a transition of an entity, never an `if` in the workflow.
5. Put it in the module: `defineModule({ ..., workflows: [fulfil] })`.
6. Start it from a service: `services.workflows.start(fulfil, input)`. Retry or cancel a run with `retry(runId)` and `cancel(runId)`; the admin shows the runs.
7. Test the path of success and the path of compensation (skill `bieberkit-write-tests`).

## Rules

- A run belongs to a tenant and is woken only by an event of that tenant.
- A compensation that fails for good stops the run as `failed`, for a person to look at.
