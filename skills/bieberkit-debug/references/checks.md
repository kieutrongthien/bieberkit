<!--
  BieberKit

  @file        skills/bieberkit-debug/references/checks.md
  @description Reference of the rules of bieberkit check: what each reports, why, and how to fix a violation.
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

# The rules of `bieberkit check`

`bieberkit check` runs every rule; `bieberkit check <rule>` runs one (an unknown name is `BK_USAGE_UNKNOWN_RULE`). Exit code `3` means an `error`; a `warning` is shown and the exit code stays `0`. `--json` gives the violations as data. A rule reads the text of the source with the comments and the strings masked, so a pattern only matches code. Tests and `@generated` files are skipped by the rules about code.

To let one violation through, on purpose: `// bieberkit-ignore BK_CODE: the reason` on the line or the line before. A reason is required.

| Rule                 | Codes                                                                                                   | Why                                                                                                                                   | Fix                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `headers`            | `BK_HEADER_MISSING`, `BK_HEADER_FILE`, `BK_HEADER_DESCRIPTION`, `BK_HEADER_AUTHOR`, `BK_HEADER_LICENSE` | Every source file starts with the block comment of the project: `@file` (its path), a non-empty `@description`, `@author`, `@license` | Write the header: copy that of a neighbouring file, then set `@file` to the path and write a `@description` |
| `env-access`         | `BK_ENV_ACCESS`                                                                                         | Only core reads the environment (`process.env`, `import.meta.env`, a destructure of `env` from `process`)                             | Read `services.config` or `services.pluginEnv`                                                              |
| `boundaries`         | `BK_BOUNDARY_MODULE`, `BK_BOUNDARY_PLUGIN`                                                              | A module reaches another only through its `index`; a plugin only through what its package exports                                     | Import the `index` or the package export; or use an event                                                   |
| `orm`                | `BK_ORM_IN_ENTITY` (error), `BK_ORM_OVERRIDE`, `BK_ORM_HANDWRITTEN` (warnings)                          | An entity file must not import `@mikro-orm/*` or `kysely`                                                                             | Remove the import; use the field DSL. The `orm: {}` override is an escape hatch                             |
| `sql`                | `BK_SQL_STRING_BUILT`                                                                                   | SQL built from strings can be injected                                                                                                | Use the `sql` tag with values, a fixed statement, or a parameterized one                                    |
| `outbound`           | `BK_OUTBOUND_RAW`                                                                                       | An outbound call must pass the SSRF guard and the timeouts                                                                            | Use `http.fetch` of `@bieberkit/http`, not `fetch`, `axios`, `got`, `undici`, `node:http`                   |
| `tenant-sql`         | `BK_SQL_NO_TENANT` (warning)                                                                            | Raw SQL does not pass the tenant filter                                                                                               | Add `tenant` to the statement, or run it in `asSystem` with a reason                                        |
| `transactions`       | `BK_TX_EXTERNAL_CALL`                                                                                   | Nothing external inside a transaction                                                                                                 | Emit an outbox event and let a job call out                                                                 |
| `migrations`         | `BK_MIGRATION_DESTRUCTIVE`                                                                              | A migration that drops, renames, narrows or adds `not null` with no default                                                           | Expand and contract (`bieberkit-migrations`)                                                                |
| `layout`             | `BK_LAYOUT_MISPLACED` (warning)                                                                         | Each file goes in the folder of its kind                                                                                              | Move it (`bieberkit-add-module`)                                                                            |
| `routes`             | `BK_ROUTE_NO_PERMISSION`                                                                                | A route has neither a permission nor `public: true`                                                                                   | Add one                                                                                                     |
| `generated`          | `BK_GENERATED_STALE`                                                                                    | `packages/client` differs from what the generators give now                                                                           | `bieberkit generate` and commit                                                                             |
| `plugin-steps`       | `BK_STEP_DESTRUCTIVE`, `BK_STEP_CONTRACT_NO_AFTER`                                                      | A plugin step drops or renames outside a `contract` step                                                                              | Make it a `contract` step with `after`                                                                      |
| `scoped-permissions` |                                                                                                         | A scoped permission is invalid                                                                                                        | See `bieberkit-permissions`                                                                                 |
| `shadow-writes`      | `BK_DATA_SHADOW_NATIVE_WRITE`                                                                           | A native write sets a compared field and not its shadow column                                                                        | Use `bulkInsert` and `bulkUpdate`, or the unit of work                                                      |
| (the app)            | `BK_APP_UNLOADABLE`                                                                                     | The application cannot load without starting                                                                                          | The message names the file: fix the import or the definition                                                |

## Other gates

- `bieberkit generate --check` exits `3` when generated files are stale; `bieberkit env:example --check` exits `3` when `.env.example` is stale; `bieberkit build --check` in a plugin verifies its manifest.
- Types: `pnpm build` (or `pnpm exec tsc --noEmit`) with `isolatedDeclarations`: an exported value needs its type written. Erasable syntax only: no `enum`, no decorators, no `namespace`, no constructor parameter properties.
- The editor can run the same rules: `bieberkit/oxlint` is an Oxlint plugin where each rule is a rule of `check`.

## When a check seems wrong

Reproduce it with the smallest file. If the pattern really is a false positive, add the `bieberkit-ignore` comment with the reason, and report it. Never disable a rule by deleting the code that reports it, and never edit a `.bieberkit` file to make it pass.
