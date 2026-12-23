---
name: bieberkit-migrations
description: Change the database of a BieberKit project safely: after editing an entity, adding or removing a plugin, renaming or dropping a column, or when migrate or dev reports a migration error. Use when the tables do not match the entities, on BK_DEV_MIGRATION_PENDING, DATA_MIGRATION_OBJECT_EXISTS, or before a release that changes the schema.
---

<!--
  BieberKit

  @file        skills/bieberkit-migrations/SKILL.md
  @description Skill that keeps the database in step with the entities of a generated project: make, read, apply and ship migrations.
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

# Migrations

One flow for development and production: the migration files in `migrations/`. `bieberkit dev` applies them at its start and `bieberkit migrate` applies them in production. Nothing makes tables from the entities behind your back.

## After you change an entity, a plugin or its version

1. `bieberkit migrate:make <name>` writes `migrations/Migration<timestamp>_<name>.ts` from the difference between the entities (project and plugins) and `migrations/.snapshot-<dialect>.json`. It never reads the live database, so it gives the same file on every machine. "Nothing to make" is a success.
2. **Read the file.** Is the SQL what you meant? A rename is written as a drop and an add, which loses the data: edit it by hand to a rename, or split it ([expand and contract](references/expand-contract.md)).
3. `bieberkit dev` applies the pending files when it starts (or `bieberkit migrate` on its own). In production the `migrate` role runs `bieberkit migrate` before the new release starts.
4. Commit the migration file **and** the changed snapshot together with the entity.
5. `bieberkit generate` and `bieberkit check` (the rule `migrations` reads the files).

If you skip step 1, `bieberkit dev` stops with `BK_DEV_MIGRATION_PENDING` and prints the command. A new project has no file: the first `dev` writes `initial` and applies it.

## Adding or removing a plugin

- `bieberkit add <plugin>` installs it and prints `bieberkit migrate:make add-<name>`: run it, read it, commit it.
- `bieberkit remove <plugin>` lists the tables it owns, and with `--yes` (or after the prompt) writes the migration that drops them. It is destructive: it needs `--allow-destructive` to apply.
- The plugin's own framework tables (`bk_*`) come from its **steps**, which `bieberkit migrate` runs before your files, in boot order. You never write those.

## Commands

| Command                                 | Use                                                            |
| --------------------------------------- | -------------------------------------------------------------- |
| `bieberkit migrate --status`            | List the pending and the executed files and steps              |
| `bieberkit migrate`                     | Apply them under a lock (one run at a time on every dialect)   |
| `bieberkit migrate --allow-destructive` | Let a pending file drop or narrow something. Say it on purpose |
| `bieberkit migrate --rollback`          | Undo the last file: a repair, never part of a deploy           |

## Rules

- **Never edit a migration that has run anywhere.** Make a new one. Never edit or delete a `.snapshot-*.json`.
- **Never run `migrate` against a database that an older `bieberkit dev` filled without a plan** (older versions made tables from the entities on their own): it fails with `DATA_MIGRATION_OBJECT_EXISTS`. Use an empty database, or drop the old tables. When every table of the entities exists, `initial` is recorded as run instead.
- A destructive change (drop, rename, narrow a type, a `not null` column with no default) is shipped in two releases: expand first, contract later ([expand and contract](references/expand-contract.md)).

## Common errors

| Code                                 | Meaning and fix                                                        |
| ------------------------------------ | ---------------------------------------------------------------------- |
| `BK_DEV_MIGRATION_PENDING`           | The entities differ from the snapshot: `bieberkit migrate:make <name>` |
| `DATA_MIGRATION_OBJECT_EXISTS` (409) | A table or column the file makes is there: empty database, or drop it  |
| `DATA_MIGRATION_DESTRUCTIVE` (409)   | A pending file drops or narrows: split it, or `--allow-destructive`    |

## References

- [Expand and contract](references/expand-contract.md): how to ship a rename, a drop or a `not null` column without losing data or stopping the app, and what each destructive finding means.
- [Recipes](references/recipes.md): the commands for the common situations, in order.

Docs: `node_modules/@bieberkit/data/docs/data.md` ("Slice 5: migrations"), `node_modules/bieberkit/docs/cli.md` ("Behavior of C7"), `node_modules/@bieberkit/server/docs/server.md` (the boot of each role).
