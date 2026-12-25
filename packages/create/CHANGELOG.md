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

## 1.2.0

### Patch Changes

- b0e8364: Dead jobs and the log of webhook deliveries are deleted after 30 days (Q-04, WH-05). Before, they stayed for ever. Each has a setting, `queue.dead-retention-days` and `webhooks.retention-days`, which starts from `QUEUE_DEAD_RETENTION_DAYS` and `WEBHOOKS_RETENTION_DAYS`. **The first run after the upgrade deletes what is older than 30 days**: set a longer time before you upgrade if you need older ones. `queue.purge` takes `deadOlderThanMs`; without it dead jobs stay, as before.
- 53399cd: A required text refuses a value of white space only (SCH-09). Before, `{"name": "   "}` was stored for `f.string({ min: 1 })`. The routes, the imports and the forms of the admin now answer `required` at the field, also for a field that its `requiredWhen` asks for, a required custom field and the name of a person. Nothing is trimmed, an empty text is still for `min` to judge, and an optional field takes what it took. **A client that sends spaces to pass a required field now gets 400.** Stored rows stay as they are; an update that sends such a value again is refused. The OpenAPI document has a `pattern` for these fields.
- bb75a3a: A job that passes its `timeoutMs` is told to stop (Q-16, ADR 0071). Before, it went on while its retry started. The handler gets `context.signal`, which is aborted at the timeout, and the next delivery waits until the handler has ended, at most 10 seconds. `http.fetch` takes a `signal`. A bulk call, an export and the delivery of a webhook listen to it: a bulk call that runs out of time now changes no row. A handler needs no change; a test that builds a `JobContext` by hand has to add a `signal`.
- Updated dependencies [b0e8364]
  - @bieberkit/core@1.2.0

## 1.1.0

### Minor Changes

- 04601b6: A new project gets 14 skills, not five (ADR 0070). Each is a folder with a short `SKILL.md` and a `references/` folder, and ends with the paths of the docs that ship in `node_modules`. The new ones are `bieberkit-start-here` (which skill for which task), `bieberkit-permissions`, `bieberkit-services-and-events`, `bieberkit-add-job`, `bieberkit-migrations`, `bieberkit-api-and-client`, `bieberkit-plugins`, `bieberkit-settings-and-config` and `bieberkit-debug`; the five that existed were rewritten. They are written to `.agents/skills/` and mirrored to `.claude/skills/`, and the generated `AGENTS.md` says to start with `bieberkit-start-here`. The examples in the skills are compiled against the real packages and their tests are run.

  A project that exists keeps its old skills: make a new project with the same version and copy `.agents/skills/` and `.claude/skills/` into it.

### Patch Changes

- @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/core@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [f727da9]
  - @bieberkit/core@0.7.2

## 0.7.1

### Patch Changes

- @bieberkit/core@0.7.1

## 0.7.0

### Minor Changes

- b8efe55: The help lists the commands under Project, Develop, Database, Make, Plugins and Tools. Errors, `check`, `doctor`, `plugins`, `generate` and `make:*` use colour when stdout and stderr are terminals that have it (`NO_COLOR` and `FORCE_COLOR` are followed). A pipe, a log and `--json` get the same words with no escape codes. `create-bieberkit/kit` exports `createStyle` and `Style`, `CommandContext` has `style`, `Command` has `group`, and `Io` has `color` and `columns`.

- 3360831: A new project has the Agent Skills `bieberkit-add-entity`, `bieberkit-add-module`, `bieberkit-add-workflow`, `bieberkit-write-tests` and `bieberkit-upgrade` in `.agents/skills/`, with the header of the project (section 22.1).

### Patch Changes

- 0e54351: Each published package carries its docs in `docs/`, stamped with its version, and `@bieberkit/core` carries `docs/llms.txt`, an index of the docs of every package (AI-05). `AGENTS.md` of a new project points at them and at the skills.

- 4dadde7: A new project made with --no-install failed `bieberkit check` with `BK_GENERATED_STALE` until `bieberkit generate` ran, and the steps printed at the end did not say so. They now do, and `Scaffolded` carries `generated`.

- 601a1ad: Move MikroORM from 7.2.9 to 7.2.13, with `kysely` 0.29.9 and `better-sqlite3` 13.2.0 that it depends on. A project that pins `@mikro-orm/*`, `kysely` or `better-sqlite3` itself must use the same versions, so that there is one copy of each.

  Add the rule `shadow-writes` to `bieberkit check`: a native write (`nativeUpdate`, `nativeInsert`, `insert`, `insertMany`) that sets a compared field and leaves its shadow column out is `BK_DATA_SHADOW_NATIVE_WRITE`, an error (DATA-21). Use `bulkInsert` and `bulkUpdate`, or a `bieberkit-ignore` comment with the reason. A project whose code has such a call now fails `bieberkit check` until it is fixed.

  Run the server image of a new project on `dhi.io/node:26`, pinned by digest, as user 1000 and with no shell (SEC-18). The folders of the volumes are now made in the build stage and copied with their owner, and the Dockerfile no longer fails on a project that has no `migrations/` folder yet. The SQLite `compose.prod.yaml` mounts its data volume at `/app/data` again: it was read as one volume at `/app/storage - data`. A project that exists must copy the new `Dockerfile` and fix the `volumes` of `x-app` in its `compose.prod.yaml`, as `create-bieberkit` writes them now.

- Updated dependencies [0e54351]
- Updated dependencies [f3c55fb]
- Updated dependencies [156fd37]
  - @bieberkit/core@0.7.0

## 0.6.1

### Patch Changes

- ad003c3: Give public CMS content, forms and status pages a shared responsive layout, localized home navigation and keyboard access. Style the generated consent panel while preserving independent choices and script gating.

- 06a3ff4: Load the portable content Vite plugin in the generated SSR cache regression test, matching the normal site build. Existing projects can add the same `bieberkitContent()` import and plugin to `apps/site/src/site-cache.test.ts`.

- @bieberkit/core@0.6.1

## 0.6.0

### Minor Changes

- f8dcdec: Add `--template cms` with localized pages and articles, categories, tags, menus, SEO, redirects and a public theme. The public site is enabled by default. Use `--no-site` for an API and admin project.

  After creating a CMS project, run `pnpm exec bieberkit migrate:make`, `pnpm exec bieberkit migrate` and `pnpm exec bieberkit db:seed` to publish the starter homepage and article and add the main menu. Rerunning the seed preserves existing editorial content.

- f8dcdec: Register plugin content blocks through `definePlugin` using the types from `@bieberkit/content/plugin`. Use the plugin's short name as the block namespace and export the same `blocks` from a browser-safe `./content` package entry. The server validates publication writes and exposes framework-free HTML rendering through `services.content`.

  New projects wire the portable blocks into admin previews and server rendering. To use plugin blocks in an existing project, add `bieberkitContent()` from `bieberkit/content-vite` to its admin and site Vite configs. Copy the `virtual:bieberkit/content-blocks` type declaration from the new scaffold, then import `blocks` and pass it as `contentBlocks` to `startAdmin` and as `blocks` to the site's `createContent`.

- 4958f26: Render public site pages through the generated composition client and shared block renderer, with a dedicated API origin loader for the site.

- 6bf1a53: Scaffold localized contact, newsletter and lead capture forms with honeypot checks, shared rate limits and protected storage. Custom HTTP handlers can read the resolved visitor address through `ctx.ip`. Existing sites can copy the generated forms module and site routes, regenerate their client, and create a migration for the submissions table.

- 7539343: Generate an optional TanStack Start site with Nitro. The CLI starts it in dev and builds and checks its standalone Node app.

- ab624de: Render canonical metadata and alternate links for published site translations using the validated public site origin.

- f1811d7: Authenticate site-to-API requests with `SITE_SERVICE_TOKEN` on internal connections. Use the verified visitor IP for API rate limits and forward the visitor session without granting permissions to the service token.

  Existing deployments should share the token between web and site and apply the generated proxy header rules and trusted proxy configuration. Set `SITE_URL` and `SITE_REVALIDATE_SECRET` in the web environment as shown in the production example.

- a9ecbb2: Add generated XML sitemaps. A module can supply published URLs through a sitemap fragment, which the worker rebuilds after publish and before the CDN purge.

### Patch Changes

- b92609c: Apply the generated site noindex policy after route handlers set response headers.

- eae7d79: Keep TanStack Start server-function CSRF middleware active in sites with custom request middleware.

- d69343e: Accept localized Unicode slugs through composition and encode canonical and alternate URLs in the generated site.

- ae44ebf: Apply maintenance to navigation from an open tab and use the configured 500 page when React cannot render the shell.

- 519d270: Render localized public fallback pages for 404 and 500 responses in the generated site.

- 0b6d441: Ignore populated dotenv files in Git and Docker build contexts, including app-local files, and retain the example files.

- a50d92d: Serve a generated locale homepage at its canonical trailing-slash URL. Redirect the slashless locale homepage and content paths with extra trailing slashes to their canonical paths while preserving the query string.

- 302267c: Add optional-script consent to generated public sites and store decisions in the privacy plugin. Analytics and marketing choices are independent and can be withdrawn. Configure script URLs in `apps/site/src/optional-scripts.ts`.

- ee3ff5a: Generate the standalone public site image and same-origin Caddy and Compose configuration when a project enables the site.

- 594f5db: Give generated production sites a readiness delay on shutdown and a failing exit status when requests exceed the shutdown deadline. The site's start command stays the same. Existing generated sites can adopt the updated Nitro entry, its pinned srvx dependency and the Caddy health check interval.

- 9b6af1f: Serve tagged published HTML with shared cache headers after a successful site policy read. Setting changes invalidate the policy tag through the outbox. Generated tests exercise the Start route with a visitor cookie, and the public proxy sends private cache headers on API responses.

- 33f5949: Scaffold locale-prefixed site home routes and redirect the root to the default locale.

- 41d3311: Publish localized pages and articles from the admin. Draft changes stay private until published, and a signed preview link can open a draft. New site projects include publication snapshots, distinct localized slugs, permanent redirects on renames and per-type sitemap listings.

- d45cc96: Manage public redirects and retired paths from the admin. The generated site applies each rule before rendering, and rule changes invalidate shared HTML. New projects made with `--site` include the redirects plugin.

- ddabaae: Keep generated site responses private when they read a visitor session or set a cookie. Use `readVisitorSessionCookie()` in server-only code before sending headers. Generated projects include a regression test for shared cache behavior.

- 531fba5: Stream the article shell before related articles and public comments are ready. Publication editors can manage comments for an article locale, and generated articles load no Start client bundle when they have no interactive features.

- 042cd3e: Use the optional `seo.fields` fragment for public page metadata. Generated sites validate canonical and image URLs and render Article, Product, WebSite, Organization, BreadcrumbList and FAQPage JSON-LD when the published values supply them.

- c566e43: Clear stale body headers when the generated site replaces a failed render with its localized error document.

- fd7800b: Serve robots.txt and send noindex when the generated public site disables indexing. Allow robotsTxt to omit a sitemap URL.

- e9b5468: Use Nitro’s development proxy to forward browser API requests before the site renderer handles them. Existing sites should replace the Vite `server.proxy` entry with the generated Nitro `devProxy` rule and blank the two reserved forwarding headers.

- e2f1057: Apply admin-edited public site error messages and serve localized maintenance responses with Retry-After.

- d69343e: Serve stock localized content pages without the Start client bundle while keeping streaming SSR and interactive routes available.

- 4908b64: Prevent shared caching of generated site responses that set a cookie.

- eb7d293: Emit Schema.org WebPage JSON-LD for published localized pages in the generated public site.

- Updated dependencies [4958f26]
- Updated dependencies [594f5db]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
  - @bieberkit/core@0.6.0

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
