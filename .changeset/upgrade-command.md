---
'bieberkit': minor
---

<!--
  BieberKit

  @file        .changeset/upgrade-command.md
  @description Records the bieberkit upgrade command: one version for every @bieberkit package of a project, and the codemods in between.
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

`bieberkit upgrade` sets every pinned `bieberkit` and `@bieberkit/*` dependency of the project to one version (the installed one, or `--to`), runs the codemods of the releases in between and then `pnpm install`. `--dry-run` says what would change, `--no-install` leaves the installation to the person, and a downgrade, a failing codemod and a failing install leave the manifests as they were (UPG-01 to UPG-04, P11).
