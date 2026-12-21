---
'@bieberkit/queue': patch
'@bieberkit/server': patch
---

<!--
  BieberKit

  @file        .changeset/scheduler-locks-every-driver.md
  @description Records that the scheduler lock table is made for every queue driver and that a failed tick is logged.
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

The scheduler of a project with the `sync` queue (the default of `bieberkit dev`) or the `redis` queue never ran a schedule: it takes its lock in the table `bk_locks`, which the migrate role made only for the `database` driver, and a tick that failed was dropped without a word. So `workflows.sweep`, the prune jobs and every other schedule did nothing. The migrate role and `bieberkit migrate` now make the steps of the queue for every driver (Q-07), `createScheduler` takes `onError` to hear a failed tick, and the server logs it as `a tick of the scheduler failed`. A project that exists runs `bieberkit migrate` once to get `bk_locks`.
