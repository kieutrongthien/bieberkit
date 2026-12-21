---
'bieberkit': minor
---

<!--
  BieberKit

  @file        .changeset/registry-add-blocks.md
  @description Records that bieberkit add installs registry blocks as owned source, and that the package carries the registry.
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

`bieberkit add <app>/<name>` copies a block of the registry into `apps/<app>` as source that the project owns: the files as they are with the BieberKit header, the dependencies at exact versions, an error and nothing written when a file would be replaced (`--overwrite` replaces it), and an undo when pnpm fails. `bieberkit add --list` prints the blocks and `--dry-run` says what would happen. The package carries the registry in `dist/registry`: the admin blocks `dashboard-counts`, `approval-panel` and `import-page`, the module `server/approvals`, and the shadcn/ui components of the site on Base UI with Tailwind CSS 4 (REG-01 to REG-08, ADR 0067).
