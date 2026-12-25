<!--
  BieberKit

  @file        packages/cli/CHANGELOG.md
  @description Release history generated from changesets for bieberkit.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm changeset version (license header normalized)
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

# bieberkit

## 1.2.0

### Patch Changes

- Updated dependencies [a1fb2bb]
- Updated dependencies [1efa345]
- Updated dependencies [ff40d94]
- Updated dependencies [a8d429d]
- Updated dependencies [17f5b46]
- Updated dependencies [7235f5f]
- Updated dependencies [3176dd9]
- Updated dependencies [05adaf5]
- Updated dependencies [5d4fafa]
- Updated dependencies [9785c73]
- Updated dependencies [439fa00]
- Updated dependencies [2a77760]
- Updated dependencies [4b08e5e]
- Updated dependencies [6e4ac5b]
- Updated dependencies [b0e8364]
- Updated dependencies [e352e8c]
- Updated dependencies [38c2462]
- Updated dependencies [53399cd]
- Updated dependencies [16b1d49]
- Updated dependencies [2b0b1c1]
- Updated dependencies [f6eb111]
- Updated dependencies [2b15f3a]
- Updated dependencies [b703703]
- Updated dependencies [467167c]
- Updated dependencies [6e592e4]
- Updated dependencies [21fdcd2]
- Updated dependencies [6266928]
- Updated dependencies [bb75a3a]
  - @bieberkit/http@1.2.0
  - @bieberkit/admin-core@1.2.0
  - @bieberkit/auth@1.2.0
  - @bieberkit/server@1.2.0
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0
  - @bieberkit/queue@1.2.0
  - create-bieberkit@1.2.0
  - @bieberkit/mcp@1.2.0

## 1.1.0

### Minor Changes

- 7769a79: `bieberkit dev` makes the tables with the migrations of the project and with nothing else (ADR 0069), so `dev` and `migrate` no longer disagree about a database. With no migration it writes and applies `initial`, and with entities that differ from the snapshot it stops with `BK_DEV_MIGRATION_PENDING` and says to run `bieberkit migrate:make`. A database that an earlier `dev` made, with every table of the entities, takes `initial` as run. New: `migrateDevelopment`, `projectHeader` (moved from the CLI), and `Migrator.hasMigrations()` and `Migrator.drifted()`. `migrate:make` and the migration that `dev` writes both have the header of the project. `add` names the migration of the tables of the plugin.

  To update a project that runs `dev`: after changing an entity run `bieberkit migrate:make <name>` before `bieberkit dev`. A development database that has only some of the tables is rebuilt once.

### Patch Changes

- Updated dependencies [2787912]
- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
- Updated dependencies [04601b6]
- Updated dependencies [f896a9f]
  - @bieberkit/server@1.1.0
  - @bieberkit/data@1.1.0
  - create-bieberkit@1.1.0
  - @bieberkit/auth@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/queue@1.1.0
  - @bieberkit/admin-core@1.1.0
  - @bieberkit/core@1.1.0
  - @bieberkit/mcp@1.1.0

## 1.0.0

### Major Changes

- BieberKit 1.0.0. All packages and plugins move together from 0.7.2 to 1.0.0, so the public API of each package, as its API report records it, is now the one that the semantic version of the project keeps stable.

### Patch Changes

- @bieberkit/admin-core@1.0.0
  - @bieberkit/auth@1.0.0
  - @bieberkit/core@1.0.0
  - create-bieberkit@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/http@1.0.0
  - @bieberkit/mcp@1.0.0
  - @bieberkit/queue@1.0.0
  - @bieberkit/server@1.0.0

## 0.7.2

### Patch Changes

- 685f3b9: `bieberkit check custom-fields` warns for each entity that opts in to custom fields with no `read` permission, because whoever reads the record then reads the values. It is a warning, so the check still passes. Pass `read` to `customFields({ entity, read })` to close it.
- Updated dependencies [ae3fc60]
- Updated dependencies [f727da9]
- Updated dependencies [1db2b02]
  - @bieberkit/auth@0.7.2
  - @bieberkit/core@0.7.2
  - @bieberkit/server@0.7.2
  - @bieberkit/admin-core@0.7.2
  - create-bieberkit@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/http@0.7.2
  - @bieberkit/mcp@0.7.2
  - @bieberkit/queue@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [a807f84]
- Updated dependencies [99006d9]
  - @bieberkit/server@0.7.1
  - @bieberkit/http@0.7.1
  - @bieberkit/auth@0.7.1
  - @bieberkit/admin-core@0.7.1
  - @bieberkit/core@0.7.1
  - create-bieberkit@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/mcp@0.7.1
  - @bieberkit/queue@0.7.1

## 0.7.0

### Minor Changes

- e3c8dd8: `bieberkit check` has a rule `outbound` (`BK_OUTBOUND_RAW`): in `apps/server/`, a call to `fetch`, a `node:http` or `node:https` request and an import of an HTTP client library are errors, because they do not go through `http.fetch`, which refuses private, loopback and metadata addresses (SEC-06). A fixed address of the project's own may stay with `// bieberkit-ignore BK_OUTBOUND_RAW: <why>`. A project that has such calls fails `bieberkit check` after this release.

  A second rule, `tenant-sql` (`BK_SQL_NO_TENANT`, a warning), reports a raw statement that names the table of an entity with `tenant: true` and not the tenant, because raw SQL does not pass the tenant filter of the ORM (DATA-09).

- b8efe55: The help lists the commands under Project, Develop, Database, Make, Plugins and Tools. Errors, `check`, `doctor`, `plugins`, `generate` and `make:*` use colour when stdout and stderr are terminals that have it (`NO_COLOR` and `FORCE_COLOR` are followed). A pipe, a log and `--json` get the same words with no escape codes. `create-bieberkit/kit` exports `createStyle` and `Style`, `CommandContext` has `style`, `Command` has `group`, and `Io` has `color` and `columns`.

- 156fd37: `@bieberkit/mcp` serves MCP over stdio and over HTTP on the machine itself, with no SDK. `bieberkit mcp [--port <n>]` offers nine read-only tools to an agent (modules, entities, fields, permissions, routes, workflows, the log of `bieberkit dev`, a check of an entity file and `bieberkit check`) and stops with `BK_MCP_PRODUCTION` in production. `bieberkit dev` keeps what the server prints in `.bieberkit/dev.log`. `@bieberkit/core` exports `readAppEnv`, which reads only the mode of the process (AI-04, MCP-01 to MCP-05).

- 0383e04: `bieberkit check` has a `privacy` rule that lists every `pii` field with its entity, key, whether it is encrypted and its retention rule (PDP-01): one line for each field in the text, and `data.reports.privacy` in `--json`. A rule of `check` can now give a report next to its violations. `@bieberkit/http` writes one `<entity>.pii.read` audit entry for each request and entity whose answer holds a value of a `pii` field, with the field names, the count and the ids and never a value (PDP-05). A project with entities that have `pii` fields gets one more audit row for each list or get that returns such a value.

- e93728e: `defineEntity` takes `retention: { after, from, action }` (anonymize or delete the rows older than a period, PDP-04) and `subjectField` (the `pii` field that names the person of a row, PDP-03). An entity that anonymizes gets a column `anonymized_at`, so a project that adds `retention` with `anonymize`, or `subjectField`, to an existing entity needs a migration for it. `@bieberkit/data/orm` gives `anonymizeRecord` and `subjectWhere`, `@bieberkit/data/schema` gives `retentionOf`, `describeRetention` and `cutoffOf`, and the container has a service `entities`. `@bieberkit/plugin-privacy` adds the job `privacy.retention` (every day at 02:23), the entity `privacy.Request` with the routes below `/api/v1/privacy/requests` (make, start, complete, reject; an access request writes a JSON file of the rows of the person, a deletion anonymizes them when it is completed and spares a record under a legal hold), the permissions `privacy.requests.read` and `privacy.requests.manage` and the setting `privacy.request.due-days`. `bieberkit check` prints the rule of each entity in the inventory and reports `BK_PII_NO_RETENTION` for a `pii` field whose entity has none: a warning, or an error with `requireRetention: true` in the options of the privacy plugin. The plugin has an admin screen at `/privacy-requests` (list with due dates and overdue marks, new request, start, complete, reject with a reason, and the details with the file and what the answer left out), in English, Vietnamese and Chinese.

- ff81ac7: `bieberkit add <app>/<name>` copies a block of the registry into `apps/<app>` as source that the project owns: the files as they are with the BieberKit header, the dependencies at exact versions, an error and nothing written when a file would be replaced (`--overwrite` replaces it), and an undo when pnpm fails. `bieberkit add --list` prints the blocks and `--dry-run` says what would happen. The package carries the registry in `dist/registry`: the admin blocks `dashboard-counts`, `approval-panel` and `import-page`, the module `server/approvals`, and the shadcn/ui components of the site on Base UI with Tailwind CSS 4 (REG-01 to REG-08, ADR 0067).

- f96d4b1: `bieberkit upgrade` sets every pinned `bieberkit` and `@bieberkit/*` dependency of the project to one version (the installed one, or `--to`), runs the codemods of the releases in between and then `pnpm install`. `--dry-run` says what would change, `--no-install` leaves the installation to the person, and a downgrade, a failing codemod and a failing install leave the manifests as they were (UPG-01 to UPG-04, P11).

### Patch Changes

- 601a1ad: Move MikroORM from 7.2.9 to 7.2.13, with `kysely` 0.29.9 and `better-sqlite3` 13.2.0 that it depends on. A project that pins `@mikro-orm/*`, `kysely` or `better-sqlite3` itself must use the same versions, so that there is one copy of each.

  Add the rule `shadow-writes` to `bieberkit check`: a native write (`nativeUpdate`, `nativeInsert`, `insert`, `insertMany`) that sets a compared field and leaves its shadow column out is `BK_DATA_SHADOW_NATIVE_WRITE`, an error (DATA-21). Use `bulkInsert` and `bulkUpdate`, or a `bieberkit-ignore` comment with the reason. A project whose code has such a call now fails `bieberkit check` until it is fixed.

  Run the server image of a new project on `dhi.io/node:26`, pinned by digest, as user 1000 and with no shell (SEC-18). The folders of the volumes are now made in the build stage and copied with their owner, and the Dockerfile no longer fails on a project that has no `migrations/` folder yet. The SQLite `compose.prod.yaml` mounts its data volume at `/app/data` again: it was read as one volume at `/app/storage - data`. A project that exists must copy the new `Dockerfile` and fix the `volumes` of `x-app` in its `compose.prod.yaml`, as `create-bieberkit` writes them now.

- Updated dependencies [62533dc]
- Updated dependencies [2f93757]
- Updated dependencies [04b74cc]
- Updated dependencies [1ef5ddd]
- Updated dependencies [455bfe0]
- Updated dependencies [0bdd68e]
- Updated dependencies [0e54351]
- Updated dependencies [b8efe55]
- Updated dependencies [d951fff]
- Updated dependencies [4dadde7]
- Updated dependencies [f3c55fb]
- Updated dependencies [601a1ad]
- Updated dependencies [3e3f8d5]
- Updated dependencies [c0d50a0]
- Updated dependencies [219af6a]
- Updated dependencies [e3472ad]
- Updated dependencies [2484d8e]
- Updated dependencies [7b23a56]
- Updated dependencies [156fd37]
- Updated dependencies [1477a26]
- Updated dependencies [0383e04]
- Updated dependencies [e93728e]
- Updated dependencies [97dc105]
- Updated dependencies [56df728]
- Updated dependencies [ea9e5b5]
- Updated dependencies [6a20dae]
- Updated dependencies [819dd17]
- Updated dependencies [c0d50a0]
- Updated dependencies [7c5a932]
- Updated dependencies [3360831]
- Updated dependencies [40dc40a]
  - @bieberkit/admin-core@0.7.0
  - @bieberkit/core@0.7.0
  - create-bieberkit@0.7.0
  - @bieberkit/server@0.7.0
  - @bieberkit/data@0.7.0
  - @bieberkit/auth@0.7.0
  - @bieberkit/queue@0.7.0
  - @bieberkit/http@0.7.0
  - @bieberkit/mcp@0.7.0

## 0.6.1

### Patch Changes

- Updated dependencies [ad003c3]
- Updated dependencies [e108e37]
- Updated dependencies [06a3ff4]
  - create-bieberkit@0.6.1
  - @bieberkit/admin-core@0.6.1
  - @bieberkit/server@0.6.1
  - @bieberkit/auth@0.6.1
  - @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1
  - @bieberkit/http@0.6.1
  - @bieberkit/queue@0.6.1

## 0.6.0

### Minor Changes

- f8dcdec: Register plugin content blocks through `definePlugin` using the types from `@bieberkit/content/plugin`. Use the plugin's short name as the block namespace and export the same `blocks` from a browser-safe `./content` package entry. The server validates publication writes and exposes framework-free HTML rendering through `services.content`.

  New projects wire the portable blocks into admin previews and server rendering. To use plugin blocks in an existing project, add `bieberkitContent()` from `bieberkit/content-vite` to its admin and site Vite configs. Copy the `virtual:bieberkit/content-blocks` type declaration from the new scaffold, then import `blocks` and pass it as `contentBlocks` to `startAdmin` and as `blocks` to the site's `createContent`.

- 7539343: Generate an optional TanStack Start site with Nitro. The CLI starts it in dev and builds and checks its standalone Node app.

### Patch Changes

- 2d0c052: Include site composition endpoints in generated clients for projects that contribute fragments. Run `bieberkit client:generate` to update an existing client.

- Updated dependencies [b92609c]
- Updated dependencies [f8dcdec]
- Updated dependencies [2b2bd1c]
- Updated dependencies [b27ba2d]
- Updated dependencies [eae7d79]
- Updated dependencies [d69343e]
- Updated dependencies [ae44ebf]
- Updated dependencies [519d270]
- Updated dependencies [0b6d441]
- Updated dependencies [f8dcdec]
- Updated dependencies [a50d92d]
- Updated dependencies [4958f26]
- Updated dependencies [302267c]
- Updated dependencies [ee3ff5a]
- Updated dependencies [6bf1a53]
- Updated dependencies [7539343]
- Updated dependencies [594f5db]
- Updated dependencies [9b6af1f]
- Updated dependencies [33f5949]
- Updated dependencies [41d3311]
- Updated dependencies [d45cc96]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
- Updated dependencies [ddabaae]
- Updated dependencies [a9ecbb2]
- Updated dependencies [531fba5]
- Updated dependencies [042cd3e]
- Updated dependencies [c566e43]
- Updated dependencies [fd7800b]
- Updated dependencies [9ee9a18]
- Updated dependencies [8b309a4]
- Updated dependencies [e9b5468]
- Updated dependencies [e2f1057]
- Updated dependencies [d69343e]
- Updated dependencies [4908b64]
- Updated dependencies [eb7d293]
  - create-bieberkit@0.6.0
  - @bieberkit/admin-core@0.6.0
  - @bieberkit/http@0.6.0
  - @bieberkit/server@0.6.0
  - @bieberkit/core@0.6.0
  - @bieberkit/auth@0.6.0
  - @bieberkit/data@0.6.0
  - @bieberkit/queue@0.6.0

## 0.5.0

### Patch Changes

- 0bb6121: `make:plugin` installs with `--no-frozen-lockfile`. It adds the plugin as a dependency and installs; where `CI` is set, pnpm kept the lockfile frozen, so that install always failed.
- 022b0ea: Fixes found while reviewing a new project.

  - `bieberkit test` runs the tests of the plugins of the project too, and passes in a project with no test yet. Before, a made plugin's tests never ran, and a new project failed with "No test files found".
  - `create` (after it installs) and `make:plugin` run `bieberkit generate`. Before, `bieberkit check` failed on a new project, because the committed client had not been generated.
  - `bieberkit dev` tells Vite the installed admin parts before the first page. Before, the first load answered `504` for many files and loaded itself again.
  - The generic list and form of the admin name themselves in the `h1` of the page, and no longer use the deprecated `direction` of Ant Design's `Space`.
  - The media screen lists the types that may be sent by their short names.
  - `bieberkit check` no longer reads `data/` and `storage/` at the root of a project. The web role keeps copies of the built admin in `data/admin-assets`, so after `build` and `dev` the check failed with a header error for each file. A new project ignores that folder in git; add `data/admin-assets` to the `.gitignore` of an existing one.

- Updated dependencies [c5a70a5]
- Updated dependencies [422b1d1]
- Updated dependencies [f7c6a73]
- Updated dependencies [0a932e6]
- Updated dependencies [3049a85]
- Updated dependencies [35c535e]
- Updated dependencies [be34c7b]
- Updated dependencies [916ea9f]
- Updated dependencies [d20625f]
- Updated dependencies [73d6902]
- Updated dependencies [a7b0273]
- Updated dependencies [e391d7e]
- Updated dependencies [692b8de]
- Updated dependencies [ff0f5c2]
- Updated dependencies [ecc1d57]
- Updated dependencies [ce133b2]
- Updated dependencies [562c0e7]
- Updated dependencies [0dd5262]
- Updated dependencies [cc8a46d]
- Updated dependencies [71e990a]
- Updated dependencies [2eec295]
- Updated dependencies [cf14a97]
- Updated dependencies [3019c24]
- Updated dependencies [5de2dd2]
- Updated dependencies [91403f2]
- Updated dependencies [4659de4]
- Updated dependencies [6e4bb6f]
- Updated dependencies [022b0ea]
- Updated dependencies [d6a4437]
- Updated dependencies [7d59930]
- Updated dependencies [b221f35]
- Updated dependencies [3e2d50f]
- Updated dependencies [5f16191]
- Updated dependencies [ca146f4]
- Updated dependencies [f3bc2e0]
- Updated dependencies [e7372de]
- Updated dependencies [976a2e8]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
- Updated dependencies [9920490]
- Updated dependencies [e73b6ee]
- Updated dependencies [1c99ae7]
- Updated dependencies [02b9621]
  - @bieberkit/admin-core@0.5.0
  - create-bieberkit@0.5.0
  - @bieberkit/server@0.5.0
  - @bieberkit/data@0.5.0
  - @bieberkit/core@0.5.0
  - @bieberkit/http@0.5.0
  - @bieberkit/auth@0.5.0
  - @bieberkit/queue@0.5.0

## 0.4.1

### Patch Changes

- 4b6de6f: Every file of a module and of a plugin is now in the folder of its kind (`entities/`, `services/`, `routes/`, `jobs/`, `events/`, and in `admin/` the folders `pages/`, `tabs/`, `fields/`, `components/`, `lib/`, `messages/`). The base plugins and the shell of the admin were reorganized with no change of their public API.

  - `bieberkit check layout` warns about a file of a module or a plugin that is out of place. It does not fail the check.
  - `make:plugin` writes the new layout, and the `AGENTS.md` of a new project says it.

- Updated dependencies [4b6de6f]
  - create-bieberkit@0.4.1
  - @bieberkit/admin-core@0.4.1
  - @bieberkit/auth@0.4.1
  - @bieberkit/core@0.4.1
  - @bieberkit/data@0.4.1
  - @bieberkit/http@0.4.1
  - @bieberkit/queue@0.4.1
  - @bieberkit/server@0.4.1

## 0.4.0

### Minor Changes

- 3d9182a: **Breaking.** Each plugin ships its own screens, and a project builds its admin from its plugins (ADR 0040). `make:plugin` makes a plugin with a page in the admin; see `docs/guides/writing-a-plugin.md`.

  - There is no prebuilt admin. `@bieberkit/admin-antd` is a library: `apps/admin` calls `startAdmin(root, { parts })`, and `bieberkit build` builds it with Vite. A web role with an `apps/admin` that is not built stops with `BK_ADMIN_NOT_BUILT`.
  - A plugin gives screens through its export `./admin` (`defineAdminPlugin`). `definePlugin({ admin })`, the folder `admin` served under `/plugins/`, and `extensions` and `menu` of `_meta` are gone. `_meta` is `schemaVersion` 2.
  - The sign in and the account screens are in `@bieberkit/plugin-users`, the control of a file in `@bieberkit/plugin-media`, and the history tab in `@bieberkit/plugin-audit-log`, which a person needs `audit-log.read` to see.
  - `AdminClient` lost `signIn`, the calls of the password, the second factor, the sessions and the profile, the calls of files and `history`. It gained `request()`. The related functions and message keys left `@bieberkit/admin-core`.
  - The shell offers hooks, slot prop types and shared components to the screens of plugins.

  Also fixed: `migrate:make` writes the header of the project, and the image of a new project starts (its config saw no `node_modules`).

  **To upgrade a project that exists**, make a new project with `pnpm create bieberkit` at this version beside it, then:

  1. Copy its `apps/admin` folder into yours, keep your name in `apps/admin/package.json`, and add every plugin of your config to its `dependencies`.
  2. Remove `@bieberkit/admin-antd` from `apps/server/package.json`.
  3. In `pnpm-workspace.yaml`, add `dedupePeerDependents: false`, which keeps React out of the image of the server, and list `'plugins/*'` if you hold plugins there. In the root `tsconfig.json`, add `"apps/admin"` and `"plugins/*/src/admin"` to `exclude`, and `"plugins/*/src/**/*.ts"` to `include`.
  4. Copy its `Dockerfile` and `deploy/image.mjs`, or add their two new lines to yours.
  5. Move the screens that a plugin of yours declared in `definePlugin({ admin })` into its `./admin` export.
  6. Run `pnpm install`, then `pnpm bieberkit build`.

  `bieberkit start web` no longer serves an admin that you did not build.

### Patch Changes

- f649fa2: A new project builds and migrates again:

  - `bieberkit.config.ts` of a new project, and the module of `make:module`, declare the type of their default export, which `isolatedDeclarations` asks for (`TS9037`).
  - The generated client no longer names `RequestCredentials`, a type of the DOM that a project of a server does not load.
  - The root of a new project declares `@bieberkit/data`, which its migrations import. Without it `bieberkit migrate` failed with `Cannot find package '@bieberkit/data'`.

  A project that exists adds `@bieberkit/data` to the `devDependencies` of its root, and in `bieberkit.config.ts` writes `const config: ProjectConfigInput = defineConfig({ ... }); export default config;`.

- Updated dependencies [f649fa2]
- Updated dependencies [a62b594]
- Updated dependencies [f651cd1]
- Updated dependencies [e9e15e8]
- Updated dependencies [3d9182a]
  - create-bieberkit@0.4.0
  - @bieberkit/auth@0.4.0
  - @bieberkit/http@0.4.0
  - @bieberkit/server@0.4.0
  - @bieberkit/admin-core@0.4.0
  - @bieberkit/core@0.4.0
  - @bieberkit/data@0.4.0
  - @bieberkit/queue@0.4.0

## 0.3.0

### Minor Changes

- b7300dc: Audit for an enterprise (AUD-07 to AUD-09). `AUDIT_LOG_MIRROR=true` copies every audit entry to the log after commit as one line with `audit: true`, through the outbox and a worker job. The entries list and the export take `after=<id>` to read oldest first, each entry once, with `meta.nextAfter` to resume. Legal holds (`POST`, `GET` and `DELETE /api/v1/audit-log/holds`, new permission `audit-log.hold`) keep entries from `bieberkit audit:prune`, which now says how many it kept. Data migration step 0.5.0 adds the table `bk_audit_holds` (ADR 0032). `pruneAuditLog` returns `kept`, and `createDatabase` takes `auditMirror`.

- 88a425e: The audit log is complete on the API side (AUD-01 to AUD-06). The entries list filters by time, action (exact or `prefix*`), entity, record, actor and request. Reads stay inside the tenant of the request. `GET .../entries/:id` returns one entry, and every entry carries its `actor`. `GET .../export?format=csv|ndjson` streams up to `AUDIT_LOG_EXPORT_MAX_ROWS` entries, escapes formula cells, sets `X-Export-Truncated` when it cuts, and is audited itself (new permission `audit-log.export`). `GET .../actions` lists the distinct actions.

  Retention: `bieberkit audit:prune --before <date>` counts first and, with `--yes`, deletes on `MIGRATE_DATABASE_URL` and writes `audit.pruned`. It runs `pruneAuditLog` from `@bieberkit/data/orm` through `pruneAudit` from `@bieberkit/server`.

  Fix: a project loaded a plugin whose short name has a dash (`audit-log`) with the env prefix `AUDIT-LOG_`, while `definePlugin` checks `AUDIT_LOG_`, so such a plugin with env keys could not boot. `@bieberkit/server` now uses `envPrefixOf`, which `@bieberkit/core` exports.

  Breaking for clients of the thin slice: the entries list takes `pageSize` in place of `limit` and answers `meta.nextCursor` in place of `nextCursor`. In a tenant it now shows that tenant's entries only.

- bf916e3: Expand then contract (DATA-08): a deploy is now named. The new env key `DEPLOY_ID` and the flag `bieberkit migrate --deploy-id` give every run of one release the same id, so a retry, or a second migrate role that waited for the lock, can no longer finish a contract step that the first run refused. Without it each run still gets a random id. `BK_MIGRATE_REFUSED` lists the steps that wait behind a refused one, `@bieberkit/data` exports `CONTRACT_SAME_DEPLOY`, and `bieberkit check plugin-steps` warns about a contract step with no `after` (`BK_STEP_CONTRACT_NO_AFTER`).

- 16b7239: Entity extensions (PLG-06). A module or plugin adds fields to an entity of another module with `extends: { 'crm.Account': defineExtension({ table, fields, permissions? }) }`. The fields live in a table of the extending plugin (one row for each row of the target, deleted with it), never in the table of the target, and they appear in the create, update, list and detail routes, the field masks, `_meta`, OpenAPI and the generated types of the target. A change of only extension fields moves the `version` of the record. A filter or a sort by an extension field is not supported yet. `@bieberkit/data` exports `defineExtension`, `resolveExtensions`, `extensionsOfSchema` and the read and write helpers, `@bieberkit/server` exports `entitiesOf` and `extensionRefsOf`, `compileEntities` takes `extensions`, and the manifest `tables` of a plugin lists its extension tables, so `bieberkit remove` lists and drops them. Boot errors: `DATA_EXTENSION_TARGET_UNKNOWN`, `DATA_EXTENSION_FIELD_CLASH`, `DATA_EXTENSION_TABLE_CLASH`, `DATA_EXTENSION_INVALID`.

- 0e925c7: `bieberkit plugins` shows the dependency graph: each plugin with what it requires (and the range), what requires it, and the tables and routes that it owns, and `--json` adds the edges. The new `bieberkit make:plugin <name>` makes a plugin package with an entity, its permissions, a test and its static manifest, which passes `bieberkit build --check` as it is. `bieberkit remove` reads what the plugin owns from its manifest, and a failing pnpm or a cancelled question now leaves the config, the example and the migrations as they were.

- 18c8fe6: `bieberkit check boundaries` (PLG-01) now refuses a relative path, or a path through `node_modules`, into the files of another plugin package that are not its entry, understands `exports` patterns, knows a plugin by its keyword or its static manifest, and lets a plugin import its own files. The new rule `bieberkit check plugin-tables` (PLG-02) refuses a plugin that queries a table of another plugin (`BK_PLUGIN_TABLE_QUERY`) or gives an entity of another plugin to the entity manager (`BK_PLUGIN_ENTITY_QUERY`). It is a static check that reads the plugins from their `package.json`, and it says what it cannot see.

### Patch Changes

- 288b6b4: Settings are declared (ADR 0030). `@bieberkit/core` exports `defineSetting` and `SettingDef`, and a plugin or module contributes `settings: [...]`; `definePlugin` checks the key prefix. The settings plugin serves the `settings` service (`get(def)` typed by the declaration, cached and flushed after commit, `set`, `reset`) and the routes `GET /api/v1/settings/settings`, `GET/PUT/DELETE .../:key` and `GET /api/v1/settings/public`. Secrets are encrypted with `APP_KEY` and never returned. Tenant values fall back to the global value, then to the default.

  Breaking for clients of the thin slice: the generated entity routes of `settings.Setting` are gone, and an undeclared key is `SETTINGS_UNKNOWN_KEY`. The `bk_settings` table gains `scope` and `secret_value`, and its key is unique for each scope, which a project picks up with `migrate:make`. Server and seed now give the database the key ring of `APP_KEY`, and the test client gains `put`.

- 93599a4: `pnpm create bieberkit` asks with arrow keys, as create-vite does: the name, the database, the template and extra plugins when there is a choice, the admin, the license, the install and git, then a summary to confirm. Writing, installing and git run under spinners. Flags, `--yes` and `--json` are unchanged. The kit's `Ask` function is replaced by a `Prompts` port, with `terminalPrompts()` and `scriptedPrompts()` for tests; `bieberkit remove` and `bieberkit backup:verify` ask through it. `@clack/prompts` is bundled into `dist`, so the install gains no package.

- Updated dependencies [b7300dc]
- Updated dependencies [88a425e]
- Updated dependencies [1ba8b1a]
- Updated dependencies [c90bf7e]
- Updated dependencies [34f5f66]
- Updated dependencies [20908d4]
- Updated dependencies [288b6b4]
- Updated dependencies [210b082]
- Updated dependencies [31f9423]
- Updated dependencies [bf916e3]
- Updated dependencies [16b7239]
- Updated dependencies [7c9da65]
- Updated dependencies [301f5ab]
- Updated dependencies [28782a9]
- Updated dependencies [3bdd7f9]
- Updated dependencies [a0c784c]
- Updated dependencies [1aa0d82]
- Updated dependencies [a8b3cf2]
- Updated dependencies [0089e52]
- Updated dependencies [42f5218]
- Updated dependencies [93599a4]
  - @bieberkit/data@0.3.0
  - @bieberkit/server@0.3.0
  - create-bieberkit@0.3.0
  - @bieberkit/core@0.3.0
  - @bieberkit/queue@0.3.0
  - @bieberkit/http@0.3.0
  - @bieberkit/auth@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [7e00afe]
- Updated dependencies [480c563]
  - @bieberkit/auth@0.2.0
  - @bieberkit/queue@0.2.0
  - @bieberkit/server@0.2.0
  - @bieberkit/http@0.2.0
  - @bieberkit/core@0.2.0
  - create-bieberkit@0.2.0
  - @bieberkit/data@0.2.0
