<!--
  BieberKit

  @file        plugins/workflows/README.md
  @description The readme of the workflows plugin: the screen of the runs, its routes and its permissions (WF-06).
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

# @bieberkit/plugin-workflows

Shows the runs of the workflows of a project in the admin, and lets a person retry or cancel one.

- In the admin it gives the screen at `/workflows`, through its export `./admin`: the runs with their status, a filter by status, the history of every try of a run, and the actions retry (a run that needs attention) and cancel (a run that has not ended). React and Ant Design are optional peers, so a server installs it without them.
- Routes: `GET /api/v1/workflows/runs`, `GET /api/v1/workflows/runs/:id`, `POST .../:id/retry` and `POST .../:id/cancel`. Reading needs `workflows.read`, and retry and cancel need `workflows.manage`.
- A run is shown without its input and its outputs, which hold what the steps worked on.
- The engine is `@bieberkit/workflows`: this plugin only shows it.
- Design: [docs/modules/workflows.md](../../docs/modules/workflows.md).

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
