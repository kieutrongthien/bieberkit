<!--
  BieberKit

  @file        packages/create/CHANGELOG.md
  @description Release history generated from changesets for create-bieberkit.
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

# create-bieberkit

## 0.5.0

### Minor Changes

- 35c535e: The screens of the base plugins (UI-27 to UI-32): each plugin ships its own, through its export `./admin`. A project gets them by upgrading and building its admin again.

  - `@bieberkit/admin-antd` and `@bieberkit/admin-core` give what the screens share: `<DataList>`, `useCursorList()` with `<Pager>`, `useAction()`, `<Refusal>`, `useAdminSearch()`, `listOf()` and `queryOf()`.
  - `roles`, `settings` and `notifications` gain the export `./admin`, with React, Ant Design and the admin packages as optional peers.
  - `media` has one new route, `GET /api/v1/media/limits` (`media.upload`), and `MediaService` has `limits()`.
  - Fixed: the file and image fields called `/api/v1/media` instead of `/api/v1/media/media`, so an upload from the admin was always `404`.

### Patch Changes

- 3049a85: The `AGENTS.md` of a new project tells agents to fix small problems without being asked, and says what is not small: authentication, authorization, tenants, deployment and CI files, new dependencies, breaking changes and choices of design. A project that exists can copy the section "Fix small problems without being asked" into its own file.
- 73d6902: A new project has `read-excel-file` among the dependencies of its server, with which XLSX files are read (ADR 0045). A project that exists adds it with `pnpm add read-excel-file@9.3.20` in `apps/server` when it wants to import XLSX.
- 71e990a: Uploads work on the local disk, the default one (S-01, S-04, ADR 0044). Before, every upload from the admin failed with `STORAGE_SIGNING_UNSUPPORTED`, and a public file had no address.

  - The local disk signs its URLs, and the web role answers them at `/api/v1/_storage`. No setting is needed; the signature uses a key derived from `APP_KEY`.
  - `@bieberkit/storage/flydrive` has `createLocalFiles()`.
  - `@bieberkit/http`: `mount` takes `bytes: { limit }`, for a handler that takes and gives files as streams.
  - A proxy in front of the server must pass `PUT /api/v1/_storage/…` with a body of up to 25 MB.

  **Upgrading a project:** the `Dockerfile` of an existing project did not make the folders of the volumes, so in production the process could not write to a new `storage` or `data` volume. Add before `USER node`:

  ```dockerfile
  RUN mkdir -p storage data && chown node:node storage data
  ```

  A volume that exists keeps its owner: `chown -R 1000:1000` it once.

- 022b0ea: Fixes found while reviewing a new project.

  - `bieberkit test` runs the tests of the plugins of the project too, and passes in a project with no test yet. Before, a made plugin's tests never ran, and a new project failed with "No test files found".
  - `create` (after it installs) and `make:plugin` run `bieberkit generate`. Before, `bieberkit check` failed on a new project, because the committed client had not been generated.
  - `bieberkit dev` tells Vite the installed admin parts before the first page. Before, the first load answered `504` for many files and loaded itself again.
  - The generic list and form of the admin name themselves in the `h1` of the page, and no longer use the deprecated `direction` of Ant Design's `Space`.
  - The media screen lists the types that may be sent by their short names.
  - `bieberkit check` no longer reads `data/` and `storage/` at the root of a project. The web role keeps copies of the built admin in `data/admin-assets`, so after `build` and `dev` the check failed with a header error for each file. A new project ignores that folder in git; add `data/admin-assets` to the `.gitignore` of an existing one.

- e73b6ee: - `MEDIA_MAX_SIZE_MB` above 25 now works. The storage held every upload to its own 25 MB, so a larger value had no effect: the upload was refused with `STORAGE_TOO_LARGE`. `signedUploadUrl` and `confirmUpload` take `maxBytes` for a caller with a limit of its own, and `@bieberkit/storage` exports `MAX_UPLOAD_BYTES` (5 GB).
  - `MEDIA_ALLOWED_TYPES` with a type that the storage cannot check, such as `image/svg+xml` or `audio/wav`, now stops the boot and names the types that work. Before, the upload failed later with `STORAGE_TYPE_NOT_ALLOWED`.
- Updated dependencies [a7b0273]
- Updated dependencies [2eec295]
- Updated dependencies [b221f35]
- Updated dependencies [5f16191]
- Updated dependencies [e7372de]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
  - @bieberkit/core@0.5.0

## 0.4.1

### Patch Changes

- 4b6de6f: Every file of a module and of a plugin is now in the folder of its kind (`entities/`, `services/`, `routes/`, `jobs/`, `events/`, and in `admin/` the folders `pages/`, `tabs/`, `fields/`, `components/`, `lib/`, `messages/`). The base plugins and the shell of the admin were reorganized with no change of their public API.

  - `bieberkit check layout` warns about a file of a module or a plugin that is out of place. It does not fail the check.
  - `make:plugin` writes the new layout, and the `AGENTS.md` of a new project says it.

- @bieberkit/core@0.4.1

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

- Updated dependencies [e9e15e8]
  - @bieberkit/core@0.4.0

## 0.3.0

### Minor Changes

- 93599a4: `pnpm create bieberkit` asks with arrow keys, as create-vite does: the name, the database, the template and extra plugins when there is a choice, the admin, the license, the install and git, then a summary to confirm. Writing, installing and git run under spinners. Flags, `--yes` and `--json` are unchanged. The kit's `Ask` function is replaced by a `Prompts` port, with `terminalPrompts()` and `scriptedPrompts()` for tests; `bieberkit remove` and `bieberkit backup:verify` ask through it. `@clack/prompts` is bundled into `dist`, so the install gains no package.

### Patch Changes

- b7300dc: Audit for an enterprise (AUD-07 to AUD-09). `AUDIT_LOG_MIRROR=true` copies every audit entry to the log after commit as one line with `audit: true`, through the outbox and a worker job. The entries list and the export take `after=<id>` to read oldest first, each entry once, with `meta.nextAfter` to resume. Legal holds (`POST`, `GET` and `DELETE /api/v1/audit-log/holds`, new permission `audit-log.hold`) keep entries from `bieberkit audit:prune`, which now says how many it kept. Data migration step 0.5.0 adds the table `bk_audit_holds` (ADR 0032). `pruneAuditLog` returns `kept`, and `createDatabase` takes `auditMirror`.

- 88a425e: The audit log is complete on the API side (AUD-01 to AUD-06). The entries list filters by time, action (exact or `prefix*`), entity, record, actor and request. Reads stay inside the tenant of the request. `GET .../entries/:id` returns one entry, and every entry carries its `actor`. `GET .../export?format=csv|ndjson` streams up to `AUDIT_LOG_EXPORT_MAX_ROWS` entries, escapes formula cells, sets `X-Export-Truncated` when it cuts, and is audited itself (new permission `audit-log.export`). `GET .../actions` lists the distinct actions.

  Retention: `bieberkit audit:prune --before <date>` counts first and, with `--yes`, deletes on `MIGRATE_DATABASE_URL` and writes `audit.pruned`. It runs `pruneAuditLog` from `@bieberkit/data/orm` through `pruneAudit` from `@bieberkit/server`.

  Fix: a project loaded a plugin whose short name has a dash (`audit-log`) with the env prefix `AUDIT-LOG_`, while `definePlugin` checks `AUDIT_LOG_`, so such a plugin with env keys could not boot. `@bieberkit/server` now uses `envPrefixOf`, which `@bieberkit/core` exports.

  Breaking for clients of the thin slice: the entries list takes `pageSize` in place of `limit` and answers `meta.nextCursor` in place of `nextCursor`. In a tenant it now shows that tenant's entries only.

- 1ba8b1a: Media is complete on the API side (MED-01 to MED-08). Files belong to a tenant and live at `<visibility>/<tenant>/media/<id>/<filename>`. The visibility is fixed when the record is made. `GET .../:id/url` gives a public URL, a signed URL, or on a disk that cannot sign the new `GET .../:id/content` stream. Deleting a record removes its object after commit through the outbox, and a scheduled job removes files left `pending` after `MEDIA_PENDING_TTL_HOURS`. Confirm stores a SHA-256 checksum, keeps refused uploads as `rejected` and emits `media.file.confirmed`. Files have `alt`, `description`, folders (`/api/v1/media/folders`, at most 8 deep) and tags. The list filters by name prefix, kind, folder, status, visibility, size and creation, and the size, type and tenant quota limits are checked before a signed URL is given.

  `createTestApp` takes `disk`, the options of its memory disk.

  Breaking for clients of the thin slice: the generated entity routes of `media.Media` are replaced by the plugin's own routes. Their paths stay, the body of create takes only the fields above, and `PATCH` changes metadata only. `pathOf` now takes the tenant. A refused upload is `rejected`, not `pending`.

- 31f9423: A new project starts with `pnpm dev`. The root of the project declares `@bieberkit/core`, which `bieberkit.config.ts` imports, and `@types/node`, with `types: ["node"]` in its tsconfig. The plugins are resolved from `apps/server`, where they are installed. An error of Node.js, such as a missing package, is now shown with its message instead of crashing the CLI.

- Updated dependencies [88a425e]
- Updated dependencies [20908d4]
- Updated dependencies [288b6b4]
- Updated dependencies [bf916e3]
- Updated dependencies [16b7239]
- Updated dependencies [7c9da65]
  - @bieberkit/core@0.3.0

## 0.2.0

### Patch Changes

- @bieberkit/core@0.2.0
