<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-23-dev-runs-the-migrations.md
  @description Plan to implement ADR 0069: bieberkit dev applies the migrations of the project and makes no tables from the entities.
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

# Plan: `bieberkit dev` applies the migrations (ADR 0069)

- Status: Done on 2026-12-23

> **For agentic workers:** Use `superpowers:executing-plans` inline. Work in the current checkout. Stage files by name.

**Goal:** the role `dev` runs what `migrate` runs, writes `initial` when there is no migration, and stops when the entities differ from the snapshot. ADR 0069 is Proposed: the maintainer asked for the work on 2026-12-23 and changes its status.

| #   | Task                                                                                                                                                      | Proof                                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 1   | `Migrator.hasMigrations()` and `Migrator.drifted()` in `packages/data/src/orm/migrate.ts`: the snapshot against the entities, with no read of the tables  | `migrate.dialects.test.ts` on three dialects                    |
| 2   | `projectHeader` moves to `@bieberkit/server`; `makeMigration` writes the header of the project, and `migrate:make` stops adding it a second time          | `migrations` test of the server, the CLI test of `migrate:make` |
| 3   | `migrateDevelopment()` in `packages/server/src/migrations.ts`: `initial` when none, `BK_DEV_MIGRATION_PENDING` when drifted, then the steps and the files | test over a project folder                                      |
| 4   | The branch `dev` of `boot()` calls it, and `migrate()` loses its development branch; the tests that boot `dev` pass                                       | `boot.test.ts` and the other tests that boot `dev`              |
| 5   | `add` writes the migration of the tables of the plugin, as `remove` does                                                                                  | CLI test                                                        |
| 6   | The spec files that the ADR lists, the changesets, `pnpm gate`                                                                                            | gate                                                            |
