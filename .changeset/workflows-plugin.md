---
'@bieberkit/plugin-workflows': minor
---

<!--
  BieberKit

  @file        .changeset/workflows-plugin.md
  @description Records the new workflows plugin.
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

`@bieberkit/plugin-workflows` shows the runs of the workflows in the admin (WF-06, ADR 0063): the routes `GET /api/v1/workflows/runs[/:id]`, `POST .../:id/retry` and `POST .../:id/cancel`, the permissions `workflows.read` and `workflows.manage`, and the screen at `/workflows` with a filter by status, the history of every try of a run, and the retry and cancel actions. A run is shown without its input and its outputs.
