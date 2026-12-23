<!--
  BieberKit

  @file        skills/bieberkit-migrations/references/expand-contract.md
  @description Reference for shipping destructive schema changes in two releases, with the findings that the check reports.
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

# Expand and contract

A release that changes the schema runs while the old release still serves requests (a rolling deploy), and a failed release is rolled back to the old code. So the schema must work with both. Two rules follow (DATA-08).

1. **Expand** (release N): add what the new code needs, and keep what the old code needs. Add a table, a nullable column, a column with a default, an index. Nothing is removed.
2. **Migrate** (release N, in a job or a step): copy or fill data into the new place.
3. **Contract** (release N+1 or later): remove what no code reads any more.

## What the check calls destructive

`bieberkit check migrations` (`BK_MIGRATION_DESTRUCTIVE`) and `bieberkit migrate` (`DATA_MIGRATION_DESTRUCTIVE`) read the `up()` of each file and name one of these:

| Finding                     | What it means                             | Safe way                                                                         |
| --------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------- |
| `drop-column`, `drop-table` | Data is lost, and the old code fails      | Contract only, after no code reads it                                            |
| `rename`                    | The old code looks for the old name       | Add the new column, copy, switch the code, drop the old one later                |
| `alter-type`                | A narrower type can lose or refuse values | Add a new column of the new type, copy, switch, drop later                       |
| `not-null-without-default`  | Inserts of the old code fail              | Add it nullable or with a default; make it `not null` once every row has a value |

## Example: rename `phone` to `mobile`

Release 1 (expand + migrate)
: Add `mobile` to the entity as `.optional()`. `bieberkit migrate:make add-mobile`. Write the code to write both columns and read `mobile` first, falling back to `phone`. Fill the old rows in a job.

Release 2 (switch)
: Read and write only `mobile`. Make it required with a default if it must be, in its own migration.

Release 3 (contract)
: Remove `phone` from the entity. `bieberkit migrate:make drop-phone` writes a `drop-column`. Run it with `bieberkit migrate --allow-destructive`, knowing that nothing reads the column.

Each release is deployable and reversible on its own.

## Plugin steps have the same rule

A plugin's migration steps are `expand`, `migrate` or `contract`. A `contract` step names the expand step it finishes (`after`) and is refused in the deploy that ran that step (`PLG_CONTRACT_SAME_DEPLOY`, 409). The refusal is a signal, not an error: the step waits for the next deploy. `bieberkit check plugin-steps` reports a drop or a rename in a step that is not `contract` (`BK_STEP_DESTRUCTIVE`) and a `contract` step with no `after`.

## Things the migrator does for you

- SQLite: foreign keys are switched off around a step and checked before it commits.
- MySQL: a step with more than one DDL statement and no existence guard is flagged, because MySQL cannot roll back DDL.
- Each plugin step runs in its own transaction together with its ledger row (`bk_plugin_migrations`), so a failed step leaves no trace.

## When it goes wrong

- A pending file fails halfway on a dialect with DDL that cannot roll back (MySQL): fix the database by hand to what the file expects, then record the file as run, or restore the backup and try again. `bieberkit migrate --status` shows what ran.
- `bieberkit migrate --rollback` undoes the last file by its `down()`. The first migration has an empty `down()`: never roll that back.
