---
name: bieberkit-upgrade
description: Upgrade a BieberKit project to a newer release: one version for every @bieberkit package, the codemods, the plugin migrations and the generated files. Use when asked to update, upgrade or bump the framework or a @bieberkit package, or when a dependency version mismatch is reported.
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

All `@bieberkit/*` packages and `bieberkit` share one version, so one command moves the project. Never bump one package alone.

## Steps

1. Start from a clean git tree (`git status`) and a backup of the database. Read the notes of the release (the changelog of `bieberkit`, and `docs/releases` of the repository when it is there).
2. See what would change: `bieberkit upgrade --dry-run`. It lists the manifests and the codemods that run between your version and the target.
3. Upgrade: `bieberkit upgrade` (or `--to <version>`). It sets every pinned `bieberkit` and `@bieberkit/*` dependency in the root, `apps/*` and `packages/*` to one version, runs the codemods of the releases in between, and runs `pnpm install`. If a codemod or the install fails, the manifests are put back.
4. A package that is linked (`workspace:`, `catalog:`, `link:`, `file:`), a range, and a community plugin are not moved: update them yourself.
5. Make and apply the migrations: `bieberkit migrate --status` shows the steps of the plugins; `bieberkit migrate:make upgrade-<version>` writes a file when an entity (yours or a plugin's) changed; then `bieberkit migrate`. The upgrade never opens the database ([the checklist](references/checklist.md)).
6. Regenerate and verify: `bieberkit generate`, `bieberkit env:check`, `bieberkit check`, `bieberkit test`, `pnpm build`. Read the diff of git before you commit, including `packages/client`.
7. Fix every deprecation warning: each names its replacement and the release where it goes.

## Rules

- Never relax `minimumReleaseAge` or add to `allowBuilds` to make an install pass. Report the failure.
- A file that you copied from the registry (`bieberkit add <app>/<name>`) is yours, and the upgrade does not touch it. Compare it with the new block by hand: `bieberkit add <app>/<name> --dry-run`.
- Do not skip a major release: upgrade through each one.
- Do not hand-edit a lockfile; `pnpm install` writes it.
- Production: run `bieberkit migrate` (the `migrate` role) before the new web, worker and scheduler start, and keep the expand and contract order across releases (`bieberkit-migrations`).

## Common errors

| Code                                | Fix                                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| `BK_UPGRADE_NO_FRAMEWORK`           | No `bieberkit` or `@bieberkit/*` dependency is pinned in the project                       |
| `BK_UPGRADE_DOWNGRADE`              | The target is older than the project: pick a newer one                                     |
| `BK_USAGE_UPGRADE_VERSION` (exit 2) | `--to` is not a version                                                                    |
| `BK_UPGRADE_CODEMOD`                | A codemod failed and the manifests were put back: read its message, fix, run again         |
| `BK_PNPM_FAILED`                    | The install failed: read its output; never relax the supply chain settings                 |
| `PLG_*` after the upgrade           | A plugin does not support this core or dialect: update the plugin, or wait for its release |

## References

- [The checklist](references/checklist.md): before, during and after an upgrade, what the command does and does not do, a production release and how to go back.

Docs: `node_modules/bieberkit/docs/cli.md` ("Behavior of `upgrade`"), `node_modules/@bieberkit/core/docs/deploy.md`.
