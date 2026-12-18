<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-18-wf-workflows.md
  @description Implementation plan of slice S5 of M2.4: the workflow engine with persistent runs, compensation and waits, tests first, then the plugin and admin view (WF-01 to WF-06).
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

# Workflows implementation plan

- Status: In progress

> **For agentic workers:** Use `superpowers:executing-plans` inline. All workers share the current checkout; do not make worktrees. Stage files by name. This is a maintainer-designed area: stop after the tests of Task 2.

**Goal:** `@bieberkit/workflows` runs persistent multi-step workflows with retry, compensation, and waits for an event or a timer (WF-01 to WF-05); the plugin and admin view follow (WF-06).

**Architecture:** ADR 0063. Run and step tables, a job that advances one step at a time with a compare-and-set, a sweep job for due runs, a job on `*` that wakes event waits.

**Tech stack:** Kysely (already a dependency of search and queue), Zod, Vitest. No new dependency.

**Spec:** `docs/adr/0063-workflows.md` (Proposed), `docs/modules/workflows.md`.

## Global constraints

- Delivery is at least once and not in order (Q-01): a duplicate claim or wake does nothing.
- Raw tables are outside the tenant filter (DATA-09): every query names `tenant_id`.
- Steps run outside the transaction that saves them; nothing external inside a transaction.
- Tests are named after the requirement: `it('WF-02 ...')`.

## Tasks

1. **Documents.** ADR 0063, `docs/modules/workflows.md`, this plan, the layer entry for the package.
2. **Tests first, then stop.** `packages/testing/src/workflows.dialects.test.ts` and unit tests of the definition: WF-01 definition checks; WF-02 crash after step 2 resumes at step 3; WF-03 retry with backoff, reverse compensation, `compensated` and `failed`, cancel; WF-04 timer and event waits survive a restart and hold no worker; WF-05 transition wakes its record only; tenant isolation; duplicate wake and claim.
3. **Engine** (done: the maintainer approved the tests on 2026-12-18): package, tables, jobs, boot wiring, testing support.
4. **Documents and gate.** Spec WF-01 to WF-05, roadmap, changeset, `pnpm gate`, `pnpm check:api`. Done.
5. **S5b** plugin and admin view (WF-06). Done: `plugins/workflows`, with routes, permissions, the screen at `/workflows` and texts in three languages. The plan stays In progress until the maintainer accepts ADR 0063.

## Review focus

- A run claimed by two workers at once runs its step once per version.
- An event of another tenant never wakes a run.
- A compensation that fails leaves `failed` with the error, not a silent stop.
- A cancel while a step is running waits for that step before it compensates.
