---
name: bieberkit-upgrade
description: Upgrade a BieberKit project to a newer release: one version for every @bieberkit package, the codemods, the migrations. Use when asked to update, upgrade or bump the framework.
---

<!--
  BieberKit

  @file        skills/bieberkit-upgrade/SKILL.md
  @description Skill that upgrades a generated project to a newer release of the framework.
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

# Upgrade the project

All `@bieberkit/*` packages share one version, so one command moves the project.

## Steps

1. Start from a clean git tree and a backup of the database. Read the notes of the release (`docs/releases` of the repository, or the changelog of `bieberkit`).
2. See what would change: `bieberkit upgrade --dry-run`. It lists the manifests and the codemods that run between your version and the target.
3. Upgrade: `bieberkit upgrade` (or `--to <version>`). It sets every pinned `bieberkit` and `@bieberkit/*` dependency to one version, runs the codemods of the releases in between and runs `pnpm install`. If a codemod or the install fails, the manifests are put back.
4. A package that you linked (`workspace:`) or a community plugin is not moved: update it yourself.
5. Run the migrations of the plugins: `bieberkit migrate --status`, then `bieberkit migrate`. The upgrade does not open the database.
6. Run `bieberkit generate`, `bieberkit check` and the tests. Read the diff of git before you commit.

## Rules

- Never relax `minimumReleaseAge` or add to `allowBuilds` to make an install pass. Report the failure.
- A file that you copied from the registry (`bieberkit add <app>/<name>`) is yours, and the upgrade does not touch it.
- A deprecation logs a warning with its replacement: fix them before the next major.
