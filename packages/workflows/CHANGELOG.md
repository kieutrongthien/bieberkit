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
