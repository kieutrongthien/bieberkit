<!--
  BieberKit

  @file        registry/README.md
  @description Placeholder for copy-in UI blocks and module recipes.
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

# Registry

Copy-in blocks of the admin, the public site and the server. A project copies a block in with `bieberkit add <app>/<name>` and owns it from then on (spec section 16.8, ADR 0067). Copied files keep the BieberKit header, as Apache 2.0 section 4 requires; a person who changes one adds a `@modified-by` line.

```text
registry/
├── blocks/<app>/<name>.json   the descriptor of a block
├── admin/src/...              what installs into apps/admin/src
├── site/src/...               what installs into apps/site/src
├── server/src/...             what installs into apps/server/src
├── tests/                     tests of the blocks (not copied)
└── package.json  */tsconfig.json   the workspace that type-checks the blocks (not copied)
```

A file lies here at the path it will have in the app, so its relative imports hold in both places. `bieberkit add --list` prints the blocks.

| Block                                                                               | What it is                                                                                       |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `admin/dashboard-counts`                                                            | A block of the home page: the total of an entity and a count for each value of a field           |
| `admin/approval-panel`                                                              | A tab of a record: its state and the moves that the person may make, with a reason for a refusal |
| `admin/import-page`                                                                 | A page that lists what the person may import and opens the import wizard                         |
| `server/approvals`                                                                  | A module: requests for a decision, with approve, reject and withdraw                             |
| `site/ui-theme`, `site/ui-utils`, `site/ui-button`, `site/ui-card`, `site/ui-input` | The shadcn/ui components of the site on Base UI, with Tailwind CSS 4                             |

## Add a block

1. Put the files at their path under `registry/<app>/src/`, each with the header of spec section 23.
2. Describe it in `registry/blocks/<app>/<name>.json`: `title`, `description`, `files`, `dependencies` (exact versions, with an ADR line for each new one, P9), `registryDependencies`, `plugins` and `wiring`.
3. Write the test in `registry/tests/`, and run `pnpm --filter bieberkit-registry typecheck` and `pnpm test registry packages/cli`.
