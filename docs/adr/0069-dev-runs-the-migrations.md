<!--
  BieberKit

  @file        docs/adr/0069-dev-runs-the-migrations.md
  @description ADR 0069: bieberkit dev applies the migrations of the project, as migrate does, and no longer makes tables from the entities on its own (DATA-08, DATA-25, P1).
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

# 0069. `bieberkit dev` applies the migrations of the project

- Status: Accepted
- Date: 2026-12-23
- Deciders: Bieber Kieu
- Requirements: DATA-08, DATA-24, DATA-25, P1

## Context

Two things make the tables of a project, and they do not know of each other.

- **`bieberkit dev`** (role `dev`) calls `migrate()` of `packages/server/src/migrate.ts`: the steps of the framework, and then, because `APP_ENV` is not `production`, `getUpdateSchemaSQL({ safe: true, dropTables: false })` over the entities. It adds tables and columns and never drops one. It reads the live database.
- **`bieberkit migrate`** (and the role `migrate` in production) runs the steps, and then the files of `migrations/`, which `migrate:make` wrote from the difference between the entities and the **snapshot** (`.snapshot-<dialect>.json`), never from the live database (ADR 0008).

A project that runs `dev` and then `migrate` on the same database fails: the first migration creates tables that `dev` made. It was `BK_UNEXPECTED` with the text of the driver; it is now `DATA_MIGRATION_OBJECT_EXISTS`, which says it but does not prevent it. The same happens at every later change: an entity is edited, `dev` adds the column, and the migration that adds it fails. The tables of the plugins are in the same position, because the tables of a plugin entity are in the migrations of the project (`docs/modules/plugins.md`, decision 1).

What is true today: `create` writes no migration, so a new project reaches its first table through `dev`; `remove` already writes a migration (it drops the tables of the plugin); `add` writes none. A database that `dev` made has no row in `bk_migrations`, so nothing records what is in it.

## Options

| Option                                                                                                                                                                                                                                   | For                                                                                                              | Against                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| A. Keep both and document the order (make and run the migration before `dev`)                                                                                                                                                            | No change of code; the error already says what to do                                                             | Two ways to make a table (P1); the rule is kept by the person, and the first mistake costs the database                         |
| B. `dev` applies the migrations when `migrations/` has files, and makes tables itself when it has none                                                                                                                                   | A new project still needs no command                                                                             | The switch between the two modes is the same trap, one time: the database that the first mode made fails the first migration    |
| C. `dev` writes a migration at each start when the entities changed, and applies it                                                                                                                                                      | Nothing to type                                                                                                  | A file for each save of an entity; the history of the project is noise; a rename is written as a drop and an add                |
| D. `dev` always applies the migrations, with no table made from the entities. With no migration at all, it writes the first one (`initial`) and applies it. When the entities differ from the snapshot, it says so and gives the command | One way, the one of production (P1); the database always says what ran; plugin and project entities are one flow | A change of an entity needs `migrate:make` before it shows in `dev`; a database that `dev` made before this ADR must be rebuilt |

## Decision

D. The role `dev` runs what `migrate` runs (`runMigrations`: the steps, then the files, under the lock) and no longer calls `getUpdateSchemaSQL`.

1. **The first start.** A project with no file in `migrations/` gets `Migration<timestamp>_initial.ts` and its snapshot, written by the same code as `migrate:make`, and applied. Every entity of the project and of its plugins is in it.
2. **A change of an entity, a new plugin, a new version of a plugin.** `dev` compares the entities with the snapshot, with no database. When they differ it does not start the web role, and it prints `bieberkit migrate:make <name>` as the fix. A file that is pending is applied at the start, as `migrate` does.
3. **`add` names the migration and does not write it.** The environment of the project must load to compile the entities, and a key of the plugin that is not filled in yet stops it. `add` says `bieberkit migrate:make add-<name>`, and `dev` stops with the same command until it is run. `remove` still writes its own, because the plugin is gone by then.
4. **A database that an earlier `dev` made.** When it has every table of the entities, `initial` is recorded as run and nothing is created (the baseline of the migrator: the tables are only looked up, as the migrator does for a first migration). When it has some of them and not all, it is `DATA_MIGRATION_OBJECT_EXISTS` and the fix says to use an empty database. A production database is never in this state: it never ran `dev`.
5. **The migrations are of one dialect.** A snapshot is kept for each dialect, and a file holds the SQL of the dialect that made it, so the project develops on the dialect that it deploys on. The default of `dev` follows from that and is not changed here.

## Consequences

- `dev` and `migrate` cannot disagree: the database of development is the database of production at an earlier release.
- The rule of the order disappears. What stays is one habit: after a change of an entity, `migrate:make`, as for production.
- `bieberkit dev` is slower to start by the time of the comparison with the snapshot (no database), and by one lock round.
- Every project that runs `dev` today has to rebuild its development database once.
- Not changed here: the role `migrate` outside production still makes the tables of the entities with `migrate()`. Only tests start it; moving them to a migration is a follow-up.
- Ruled out: tables made from the entities in the role `dev`, and a second command that writes the migration on its own.

## Spec changes

- `docs/modules/cli.md`, behavior of `dev` ("with the tables made first"): it applies the migrations, writes `initial` when there is none, and stops when the entities differ from the snapshot.
- `docs/modules/server.md`, boot of the role `dev`; `docs/modules/data.md`, the use of `migrate()` and `getUpdateSchemaSQL` in development (the drift tests that use it stay).
- `docs/modules/cli.md`, behavior of `add`: it names the migration of the tables of the plugin.

## Follow-ups

- `packages/server/src/boot.ts`: the branch of the role `dev` calls `runMigrations`; `packages/server/src/migrate.ts` loses its development branch.
- A check of the snapshot against the entities that needs no database, shared by `dev` and `bieberkit check` (`Migrator.drifted()` exists; `check` does not use it yet).
- Move the tests that boot the role `migrate` outside production to a migration, and remove the development branch of `migrate()`.
- A command to rebuild the development database (not written: not decided here).
- The tests of the boot that start `dev` on an empty folder (`packages/server/src/boot.test.ts`) and the browser tests that rely on tables made by `dev`.
