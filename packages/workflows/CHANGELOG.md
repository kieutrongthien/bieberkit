<!--
  BieberKit

  @file        packages/workflows/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/workflows.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm changeset version (license header normalized)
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

## 1.2.0

### Patch Changes

- Updated dependencies [05adaf5]
- Updated dependencies [439fa00]
- Updated dependencies [b0e8364]
- Updated dependencies [38c2462]
- Updated dependencies [53399cd]
- Updated dependencies [b703703]
- Updated dependencies [467167c]
- Updated dependencies [6e592e4]
- Updated dependencies [21fdcd2]
- Updated dependencies [bb75a3a]
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0
  - @bieberkit/queue@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/data@1.1.0
  - @bieberkit/queue@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/queue@1.0.0

## 0.7.2

### Patch Changes

- 2344346: A step runs once at a time. A worker takes a step with a lease before it runs it (`wake_at`, the time of a try and 30 seconds), so a second worker, a duplicate job or the sweep leaves it alone; before, two of them could run the same step together and only one result was saved. After a crash, or a try that outlives its lease, the sweep gives the run again and the step runs again, so a step must still be idempotent (`idempotencyKey`). A step has `timeoutMs` (1 ms to 1 hour, 5 minutes unless it says): a try that takes longer fails as a try, and `ctx.signal` is aborted so that a call that can be cancelled is. The admin does not show the lease of a run that is on its first try as its next try. No migration.
- Updated dependencies [f727da9]
  - @bieberkit/core@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/queue@0.7.2

## 0.7.1

### Patch Changes

- 57df08c: In a project with `tenancy.mode: 'single'`, a workflow step now has the roles and the settings of a request. It ran with the default tenant as the tenant of the request, where a person has no roles.

  What a project may have to change:

  - `context.tenantId` of a step is now empty, as `ctx.tenantId` of a route is. A step that needs a value must handle that.
  - A step reads and writes settings as a request does, not as settings of the default tenant.
  - A step that drew sequence numbers with `context.tenantId` now uses the counter of the routes, which does not continue from the one that the step used. Check for duplicate numbers before the upgrade.

- 05d4993: In a project with `tenancy.mode: 'single'`, `waitForEvent` and `waitForTransition` now resume. The event of a request names no tenant, and it did not wake the runs of the default tenant. A run that is waiting after the upgrade needs the event again, because its earlier one has passed.
- @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/queue@0.7.1

## 0.7.0

### Minor Changes

- 40dc40a: `@bieberkit/workflows` runs multi-step workflows that survive a crash (WF-01 to WF-05, ADR 0063): `defineWorkflow` with steps, retry with backoff, compensation in reverse order, cancel, and waits for a timer, an event or the transition of a record that hold no worker. A module contributes `workflows`; the server registers the jobs `workflows.advance`, `workflows.wake` and `workflows.sweep` (every minute) and the service `workflows`, and a migration makes the tables `bk_workflow_runs` and `bk_workflow_steps`. A project that declares no workflow registers no job.

### Patch Changes

- Updated dependencies [0e54351]
- Updated dependencies [f3c55fb]
- Updated dependencies [601a1ad]
- Updated dependencies [156fd37]
- Updated dependencies [1477a26]
- Updated dependencies [e93728e]
- Updated dependencies [97dc105]
- Updated dependencies [56df728]
- Updated dependencies [ea9e5b5]
  - @bieberkit/core@0.7.0
  - @bieberkit/data@0.7.0
  - @bieberkit/queue@0.7.0
