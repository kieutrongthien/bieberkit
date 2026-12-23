<!--
  BieberKit

  @file        skills/bieberkit-migrations/references/recipes.md
  @description Recipes of the migration commands for the situations a project meets, in order.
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

# Recipes

Run each from the root of the project.

## A new field on an entity

```text
# 1. edit apps/server/src/modules/<module>/entities/<name>.ts
bieberkit migrate:make add-<field>      # 2. writes the file and updates the snapshot
# 3. read migrations/Migration<timestamp>_add-<field>.ts
bieberkit dev                            # 4. applies it at the start (or: bieberkit migrate)
bieberkit generate && bieberkit check    # 5. types, client, rules
git add migrations apps                  # 6. the file, the snapshot and the entity go together
```

A required field with no default fails for existing rows (`not-null-without-default`). Make it `.optional()` or give it `.default(...)` first, backfill, and tighten in a later release.

## A new project, first start

`bieberkit dev` finds no file in `migrations/`, writes `Migration<timestamp>_initial.ts` for every entity of the project and its plugins, writes the snapshot, and applies it. Commit both.

## I installed a plugin

```text
bieberkit add @bieberkit/plugin-webhooks      # installs, edits bieberkit.config.ts, adds env keys
bieberkit env:check                            # fill the keys it added in .env
bieberkit migrate:make add-webhooks            # the plugin's entity tables
bieberkit dev
```

## Production release

```text
bieberkit migrate --status       # in CI or in the release job: what is pending
bieberkit migrate                # the migrate role, with MIGRATE_DATABASE_URL, before the web role starts
```

The `migrate` role runs first and the web, worker and scheduler roles start after it. See `node_modules/@bieberkit/core/docs/deploy.md`.

## The development database is a mess

Drop it and start again; development data is not precious. With SQLite, delete the file under `data/`. With PostgreSQL or MySQL, drop and recreate the database that `DATABASE_URL` names (`docker compose down -v` removes the volume of `compose.yaml`). `bieberkit dev` then applies the migrations from the start, and `bieberkit db:seed` fills the starter data.

## `DATA_MIGRATION_OBJECT_EXISTS`

The file creates a table or a column that is already there. Causes, in order of likelihood: the database was made by an older `bieberkit dev` (which made tables from the entities) and only some tables exist; a migration was run by hand; two branches made the same migration. Use an empty database, or drop the tables, or merge the two migration files into one and rebuild the snapshot with the entities of the merged branch.

## Merging two branches that both changed entities

Both branches have a migration file and a snapshot. After the merge: delete the two new files, restore the snapshot of the branch you merge into, and run `bieberkit migrate:make <name>` once for both changes. If one of the files already ran in a shared database, keep that one and make a second file for the other change.

## More rules and codes

The skill keeps what you meet most. These complete it.

- The migrator role (`MIGRATE_DATABASE_URL`) owns the schema. The web, worker and scheduler roles never get it.
- The migrations are of **one dialect**: the one in `DB_CONNECTION`. Develop on the dialect you deploy to.
- `bieberkit backup:verify` restores the newest backup to a scratch database and checks that nothing is left to migrate.

| Code                              | Meaning and fix                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------- |
| `DATA_MIGRATE_CONNECTION_MISSING` | Set `MIGRATE_DATABASE_URL`                                                      |
| `BK_MIGRATION_DESTRUCTIVE`        | `bieberkit check` found a destructive statement in a file                       |
| `DATA_MIGRATION_SNAPSHOT_MISSING` | There is a migration but no snapshot for this dialect: restore it from git      |
| `PLG_CONTRACT_SAME_DEPLOY` (409)  | A contract step ran in the deploy of its expand step: wait for the next release |
