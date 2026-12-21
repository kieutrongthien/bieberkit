<!--
  BieberKit

  @file        examples/README.md
  @description The sample apps that bieberkit upgrade is tested on, one for each template, and how they are made.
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

# Examples

Sample apps that `bieberkit upgrade` and the codemods are tested against before every release (spec section 21 and 24.2). There is one for each template, and each one pins the release before the current one: `tools/upgrade-examples.test.ts` upgrades a copy of it to the current release, and fails when a template has no sample app here or when the sample app is not on an earlier release.

| Folder   | Template | Pins  |
| -------- | -------- | ----- |
| `blank/` | `blank`  | 0.5.0 |
| `cms/`   | `cms`    | 0.5.0 |

## What they are

A sample app is a project as `create-bieberkit` wrote it, without `.env` and without `node_modules`, and then it is left alone: the files stay as they were, so a change of a later template shows up as a difference that a codemod has to handle. They are not part of the workspace (`pnpm-workspace.yaml` does not list them), they are not linted, formatted or checked for the header of this repository (a project has its own, which `bieberkit check` reads), and nothing in them is installed.

## How they are made, and renewed at each release

1. In a scratch folder: `pnpm create bieberkit@<release> <template> --yes --template <template> --no-install --no-git` with the `create-bieberkit` of the release that the sample app stands for.
2. Delete `.env`, copy the folder to `examples/<template>`, and check that every `@bieberkit/*` pin in each `package.json` is that release.
3. Run `pnpm test tools/upgrade-examples.test.ts`.

The first two sample apps were made with the scaffolder of this repository at 0.6.1 and the pins of 0.5.0, because no 0.5.0 install was at hand: from the next release they are the real output of the release before it.

## Adding a template

A new template (`crm`, `saas`) needs its sample app here in the same change: the test lists the templates of `create-bieberkit` and fails for one that has none.
