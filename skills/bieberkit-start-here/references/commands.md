<!--
  BieberKit

  @file        skills/bieberkit-start-here/references/commands.md
  @description Reference of every bieberkit command of a project: what it does, its flags and when to run it.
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

# The commands of `bieberkit`

Every command answers `--json` (one document: `{ ok, command, data }` or `{ ok: false, command, error: { code, message, fix, docs } }`). The exit code is `0` for success, `1` for a failure, `2` for a command used wrongly and `3` when a check found violations. Run them from the root of the project with `pnpm bieberkit <command>` or `pnpm exec bieberkit <command>`. The full behavior is in `node_modules/bieberkit/docs/cli.md`.

## Develop

| Command                   | What it does                                                                                                                                                                                                                                                                                             | When                                                 |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `bieberkit dev`           | Writes the generated files, starts `compose.yaml` (`--no-services` skips it), and runs web, worker and scheduler in one process in watch mode. It applies the migrations and stops with `BK_DEV_MIGRATION_PENDING` when the entities differ from the snapshot. `--admin-port` sets the port of the admin | Every day                                            |
| `bieberkit build`         | Regenerates, type checks (`--no-typecheck` skips), writes the standalone validators and builds the admin and site                                                                                                                                                                                        | Before a deploy, and to check the types of the admin |
| `bieberkit start <role>`  | Runs a role from the built output: `web`, `worker`, `scheduler` or `migrate`                                                                                                                                                                                                                             | Production                                           |
| `bieberkit test [filter]` | Runs Vitest with the presets of the framework (`--watch`, `--coverage`)                                                                                                                                                                                                                                  | After each change                                    |
| `bieberkit check [rule]`  | Runs the rules: `headers`, `env-access`, `boundaries`, `orm`, `sql`, `outbound`, `tenant-sql`, `transactions`, `migrations`, `layout`, `routes`, `generated`, `plugin-steps`, `scoped-permissions`, `shadow-writes`                                                                                      | Before you say done                                  |
| `bieberkit doctor`        | One line for each of database, Valkey, mail and storage                                                                                                                                                                                                                                                  | When the app does not start                          |

## Make

| Command                                            | What it writes                                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `bieberkit make:module <name>`                     | `apps/server/src/modules/<name>/module.ts`                                                  |
| `bieberkit make:entity <module>.<Name> [--tenant]` | `entities/<name>.ts`, registered in `module.ts`                                             |
| `bieberkit make:job <module>.<name>`               | `jobs/<name>.ts`, registered in `module.ts`                                                 |
| `bieberkit make:plugin bieberkit-plugin-<name>`    | `plugins/<name>/` with an entity and an admin page, wired into the workspace and the config |

## Generate

| Command                                    | What it does                                                                                                                                                                     |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bieberkit generate [--check]`             | Writes `.bieberkit/` (types of the entities, JSON schemas, the plugin graph, `openapi.json`) and `packages/client/`. `--check` writes nothing and exits `3` when a file is stale |
| `bieberkit client:generate`                | Writes only `packages/client/`                                                                                                                                                   |
| `bieberkit openapi [--out <file>]`         | Prints the OpenAPI 3.1 document                                                                                                                                                  |
| `bieberkit routes`                         | Prints each route with its permission (or `public`)                                                                                                                              |
| `bieberkit env:check`                      | Checks the environment against the schema of core and the plugins                                                                                                                |
| `bieberkit env:example [--write\|--check]` | Prints or writes `.env.example`                                                                                                                                                  |

## Database

| Command                                 | What it does                                                                                                                                                         |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bieberkit migrate:make [name]`         | Writes `migrations/Migration<timestamp>_<name>.ts` from the difference between the entities and `migrations/.snapshot-<dialect>.json`. Never reads the live database |
| `bieberkit migrate`                     | Runs the steps of the framework and the plugins, then the files of `migrations/`, under a lock. `--status`, `--rollback`, `--allow-destructive`, `--deploy-id`       |
| `bieberkit db:seed`                     | Runs the seeders of the plugins, then `apps/server/src/seed.ts`                                                                                                      |
| `bieberkit backup:verify`               | Restores the newest backup into a throwaway database and checks that nothing is left to migrate                                                                      |
| `bieberkit audit:prune --before <date>` | Counts the audit entries before a date; deletes only with `--yes`                                                                                                    |

## Plugins and project

| Command                                    | What it does                                                                                                                                                           |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bieberkit plugins`                        | Lists the installed plugins in boot order, with what they require and own                                                                                              |
| `bieberkit add <plugin>`                   | Installs a plugin in `apps/server` and `apps/admin`, lists it in `bieberkit.config.ts`, adds its environment keys, and says to run `bieberkit migrate:make add-<name>` |
| `bieberkit add <app>/<name>`               | Copies a registry block into `apps/<app>` as source that you own (`--list`, `--dry-run`, `--overwrite`)                                                                |
| `bieberkit remove <plugin>`                | Lists the data the plugin owns and, once confirmed (`--yes`), removes it and writes the migration that drops its tables                                                |
| `bieberkit upgrade [--to <v>] [--dry-run]` | Moves every `@bieberkit/*` pin to one version and runs the codemods in between                                                                                         |
| `bieberkit mcp [--port <n>]`               | Serves the development tools over MCP, on this machine only, never in production                                                                                       |
| `bieberkit create <name>`                  | Makes a project (the same as `pnpm create bieberkit`)                                                                                                                  |

## Common failures of the CLI

| Code                       | Meaning and fix                                                               |
| -------------------------- | ----------------------------------------------------------------------------- |
| `BK_USAGE_UNKNOWN_COMMAND` | The name is not a command. The error names the nearest one                    |
| `BK_PROJECT_NOT_FOUND`     | No `bieberkit.config.ts` here or above. Run from the project, or give `--cwd` |
| `BK_DEV_MIGRATION_PENDING` | The entities differ from the snapshot. Run `bieberkit migrate:make <name>`    |
| `BK_MAKE_EXISTS`           | The file that `make:*` would write exists. Pick another name                  |
| `BK_PNPM_FAILED`           | pnpm failed. Read its output; never relax the supply chain settings           |
