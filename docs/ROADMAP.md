<!--
  BieberKit

  @file        docs/ROADMAP.md
  @description Phase by phase checklist from the scaffold to 1.0, derived from spec section 25, ticked by agents as work lands.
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

# BieberKit roadmap

Derived from `docs/spec/SPEC.md` section 25 (spec 0.8). The spec stays the source of truth: when this file and the spec disagree, the spec wins and this file is fixed in the same pull request.

## How agents use this file

1. Pick the first unticked milestone whose dependencies are ticked; `pnpm spec --roadmap` lists the open items by milestone. Work inside one milestone at a time.
2. Follow the skill `bieberkit-implement-task` for every item; it ends with `pnpm gate` and a signed commit.
3. Tick an item (`- [x]`) in the same commit that lands its work. Tick only when its evidence exists: a merged test named after the requirement ID, an accepted ADR, or a command that passes. Never tick from memory.
4. Items tagged **[M]** are the maintainer's call. Agents prepare them (propose an ADR as `Proposed`, show tests, open a pull request) and never tick them or merge them.
5. Items tagged **[D]** are maintainer-designed areas (AGENTS.md, Workflow): use plan mode, propose, never merge. Applies to the public API of `defineEntity` and `definePlugin`, authentication, authorization, tenant isolation and the release pipeline.
6. A phase gate is ticked only by the maintainer. A milestone is done when every item is ticked and its "Done when" line holds.
7. If a requirement turns out wrong or missing, stop and write an ADR or a spec change. Do not work around it (P1).
8. Add a new item here only when the spec gains the requirement behind it. Do not invent scope.

Legend: **[M]** maintainer only, **[D]** maintainer-designed area, `ID` a spec requirement (for example `MOD-16`), `§` a spec section.

## Status

| Phase                    | Gate                     | State                                                                                                                                                  |
| ------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0. Foundations           | ADRs accepted            | Done on 2026-12-17, confirmed by the maintainer                                                                                                        |
| 1. Core MVP              | Pilot live in production | Built. Open: the pilot, deferred until after Phase 2                                                                                                   |
| 2. Plugins and templates | All three dialects green | In progress: M2.1 and M2.3 done, M2.2 waits on realtime and a CI job; M2.6 done; M2.7 done, and only the maintainer ticks the gate; M2.4 and M2.5 open |
| 3. Hardening and 1.0     | 1.0 released             | Not started                                                                                                                                            |

Order inside Phase 1 follows the package layers (PKG-01): foundation, contracts, product, tools. Each milestone only depends on earlier ones.

---

## Phase 0. Foundations

Goal: decisions recorded, repository and release pipeline proven. No framework code beyond stubs.

### M0.1 Repository scaffold

- [x] Monorepo with 18 package folders, pnpm workspace, Turborepo, shared tsconfig (§4.1)
- [x] Header checker `tools/check-headers.ts` (HDR-01 to HDR-05, §23.6)
- [x] Layer checker `tools/check-layers.ts` (PKG-01)
- [x] Skill sync `tools/sync-skills.ts` and four repository skills in `.agents/skills/`
- [x] `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, CODEOWNERS (SEC-14)
- [x] `LICENSE`, `NOTICE`, `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, issue and PR templates (§24.4)
- [x] pnpm supply-chain settings in `pnpm-workspace.yaml` (SEC-11)
- [x] Git hooks `pre-commit` and `commit-msg` (DCO, Conventional Commits)
- [x] Changesets config and Renovate config
- [x] ADR 0001 and the ADR and module spec templates

Done when: `pnpm install && pnpm check` passes on a clean clone.

### M0.2 Spikes and ADRs

Each ADR is written as `Proposed` with the spike result attached. The maintainer accepts (§22.3, `docs/adr/README.md`).

- [x] **[M]** ADR: ORM and dialects. ADR 0008 accepted. Spike: MikroORM 7 `defineEntity` on PostgreSQL 15, MySQL 8.4 and SQLite with one entity set, UUIDv7 key storage (DATA-14), collation and integer money (MOD-11)
- [x] **[M][D]** ADR: plugin manifest, static `package.json` field, resolution, collisions, per-plugin migrations (PLG-07, DATA-24, §11.2) ADR 0011 accepted.
- [x] **[M][D]** ADR: `defineEntity` API and field DSL, compilation to MikroORM metadata, JSON Schema, Zod 4 Mini and CASL, escape hatches to raw MikroORM (§10.6, SCH-01 to SCH-06, P12) ADR 0009 accepted.
- [x] **[M][D]** ADR: authentication. Spike: Better Auth 1.7.16+ through a MikroORM adapter that joins the request transaction, on all three dialects (AUTH-09, AUTH-10) ADR 0012 accepted.
- [x] **[M][D]** ADR: authorization. Spike: `@ucast/sql` on MikroORM 7, otherwise an own CASL to ORM translator with a small operator set and generated permission tests (AUTHZ-02, §26) ADR 0013 accepted.
- [x] **[M]** ADR: queue drivers. Spike: BullMQ on Valkey and the `database` driver behind one contract, outbox dispatch with SKIP LOCKED (Q-05, MOD-18) ADR 0010 accepted.
- [x] **[M][D]** ADR: release pipeline, npm trusted publishing, protected tags, no shared cache, `id-token: write` on the publish job only (SEC-15, SEC-16, SEC-21) ADR 0014 accepted.
- [x] **[M]** ADR: content editor, Lexical or Tiptap, judged on block support, Vietnamese input, bundle size (CNT-04). ADR 0004 picks Tiptap 3. The Vietnamese input test is a gate before M2.3
- [x] **[M]** ADR: formatter, Oxfmt or Biome fallback (§3). ADR 0002 keeps Oxfmt
- [x] **[M]** ADR: where pino binds given `@bieberkit/core` has no runtime dependency (PKG-04, OBS-01). ADR 0003: `Logger` port in core, pino in `@bieberkit/log/pino`
- [x] **[M]** Decide the open questions in spec §26: MariaDB support level, docs site generator and hosting, default license of generated projects, Ant Design 6 `vi_VN` locale check. ADR 0005, 0006, 0007, and the locale check in spec §26
- [x] **[M]** Reserve the `@bieberkit` npm scope and the names `bieberkit` and `create-bieberkit`. Done on 2026-11-25: all 26 package names exist on npm at `0.0.1` as placeholders, checked with `npm view <name> dist-tags` for each. The tag `placeholder` is on them, and `latest` points at them too, until the first beta
- [x] **[M]** The GitHub organization (the repository is `kieutrongthien/bieberkit`, under a personal account) and the employer question (§26). Confirmed by the maintainer on 2026-12-17.
- [x] Update `docs/adr/README.md` index for every ADR added. ADRs 0001 to 0014 are listed

Done when: every ADR above has status `Accepted` and the spec §3 table matches them.

### M0.3 CI and release pipeline

- [x] **[D]** `.github/workflows/ci.yml` runs `pnpm install --frozen-lockfile`, `check`, `typecheck`, `lint`, `format:check`, `test`, `build` on Node.js 26 and 24 (SEC-12, §3). Written, pinned and linted, and the same commands pass locally on Node.js 24.12 and 26. The first run on GitHub passed. Confirmed by the maintainer on 2026-12-17.
- [x] Third-party Actions pinned by commit SHA (SEC-13). Every SHA was checked against its tag with `git ls-remote`, and zizmor reports no unpinned action
- [x] `publint` and `attw` run per package in CI (§3). `attw` runs with `--profile esm-only` (ADR 0014). `pnpm check:packages` passes on the 18 tarballs, and the `packages` job runs it
- [x] `tools/check-workflows.ts` runs in `pnpm check`, and `actionlint` and `zizmor` run in CI as containers pinned by digest (SEC-13, SEC-15, SEC-16, SEC-21, ADR 0014). Tests and negative controls pass
- [x] API report per package committed, diff shows in pull requests, changeset required on change (§22.3 step 4). `pnpm check:api`, `pnpm api:update` and the `changeset` job, with tests and a negative control
- [x] **[D]** Release workflow: protected tags, manual approval environment, trusted publishing with provenance, no PR cache sharing, no install or build in the job holding `id-token: write` (SEC-15, SEC-16, SEC-21). Three jobs (`verify`, `build`, `publish`), tarballs packed once and checked by checksum, layer order, a rerun skips existing versions (ADR 0014). Written and linted, and its publish script ran against a local registry (partial run, rerun, tamper check). The dry run on GitHub passed. Confirmed by the maintainer on 2026-12-17.
- [x] **[D]** Dry-run release publishes a throwaway package end to end. The steps are in `docs/releasing.md` and need the npm scope and the trusted publishers, which the maintainer sets up. The npm side is in place: the 26 names exist as placeholders, and the maintainer reports that the trusted publishers are set (not checked here, since `npm trust list` needs the account). The run of `release.yml` on GitHub that publishes, with provenance, succeeded. Confirmed by the maintainer on 2026-12-17.
- [x] Renovate rules: 7 day release age, fast path for Better Auth and TanStack Start advisories (AUTH-08, SITE-06). `renovate.json` is written and valid against the published schema. The Renovate app runs on the repository. Confirmed by the maintainer on 2026-12-17. Renovate keeps the action SHAs current (ADR 0014)
- [x] Database service containers (PostgreSQL, MySQL, Valkey) available to CI for later phases (TST, §9.1). The `services` job is written with the images pinned by digest. The job `integration` starts them with `tools/test-services.sh` and runs the whole suite. Both ran on GitHub. Confirmed by the maintainer on 2026-12-17.
- [x] Format the repository once with Oxfmt in its own commit, list it in `.git-blame-ignore-revs`, and let the header checker accept blank lines after Markdown frontmatter, with a test named `HDR-01`. `pnpm format:check` must pass before the CI item above can be ticked (HDR-01, ADR 0002)

Release preparation on 2026-11-25: the S0 changesets produce the fixed **0.2.0** train across all 26 packages and plugins, with npm tag **beta** and intended git tag **v0.2.0-beta**. [Release notes](releases/0.2.0-beta.md) record scope and the publication handoff. This preparation does not tick the GitHub dry-run or publication gates.

Release preparation on 2026-11-27: the base plugin, M2.1 and M2.2 changesets produce the fixed **0.3.0** train across all 26 packages and plugins, with npm tag **beta** and intended git tag **v0.3.0-beta**. [Release notes](releases/0.3.0-beta.md) record scope, breaking changes and the publication handoff. This preparation does not tick the GitHub dry-run or publication gates.

Release preparation on 2026-11-28: the plugin-owned admin, the account screens, the admin identity, the content blocks and the fixes of a new project produce the fixed **0.4.0** train across all 26 packages and plugins, with npm tag **beta** and intended git tag **v0.4.0-beta**. [Release notes](releases/0.4.0-beta.md) record scope, breaking changes, the upgrade and the publication handoff. This preparation does not tick the GitHub dry-run or publication gates.

Release preparation on 2026-11-28, after it: the file layout of modules, plugins and the admin shell (MOD-19) produces the fixed **0.4.1** patch, with npm tag **beta** and intended git tag **v0.4.1-beta**, to be published after 0.4.0. [Release notes](releases/0.4.1-beta.md). This preparation does not tick the GitHub dry-run or publication gates.

Release preparation on 2026-11-29: the overhaul of the admin screens, the imports and exports of `@bieberkit/transfer`, the settings that an administrator controls and the fixes of relations between tenant entities produce the fixed **0.5.0** train across all 27 packages and plugins, with npm tag **beta** and intended git tag **v0.5.0-beta**. [Release notes](releases/0.5.0-beta.md) record the security fixes, the upgrade, what was run and the publication handoff. This preparation does not tick the GitHub dry-run or publication gates.

Done when: the header checker and trusted publishing work end to end (spec §25 gate text).

### Phase 0 gate **[M]**

- [x] **[M]** All ADRs accepted, header checker green in CI, dry-run trusted publish succeeded. Confirmed by the maintainer on 2026-12-17.

---

## Phase 1. Core MVP

Goal: a `blank` project that a real pilot can run in production with web, worker and scheduler roles behind a load balancer. Dialect focus is PostgreSQL first; SQLite and MySQL run in CI from the start (§26 mitigation) but may carry known gaps until Phase 2.

### M1.1 Foundation: `@bieberkit/core`

Depends on: Phase 0 gate. Only Node.js built-ins (PKG-04).

- [x] **[D]** `defineModule`, `definePlugin`, `defineConfig` with the manifest fields of §11.1 (MOD-01, MOD-02, CFG-08, CFG-09)
- [x] `defineEnv` and merged env schema with secret redaction, native `.env` loading, precedence of real env (CFG-01 to CFG-06)
- [x] `Logger` port, dependency-free default JSON logger and request context on `AsyncLocalStorage` in core (OBS-01, PKG-04, ADR 0003)
- [x] Core env keys of §8.2 with defaults and the production safety checks (CFG-07, APP_SINGLE_NODE)
- [x] `process.env` read only in `packages/core/src/config/` (P8, `check` rule: `tools/check-env-access.ts`)
- [x] `BkError` base and subclasses with stable code, HTTP status, safe message (MOD-17)
- [x] Container: singleton, request and transient scopes, name resolution with inferred types, cycle and missing service fail at boot (§7.3)
- [x] Lifecycle: boot, ready, stop, reverse shutdown order, `onShutdown` hooks (§7.2, §19.4 steps 6 and 7)
- [x] Event bus with typed payloads (MOD-03, MOD-05)
- [x] **[D]** Plugin resolver: `core` range, `requires`, `conflicts`, `dialects`, topological sort, collision detection, shared with scaffolder and CLI (§11.2, PLG-07), with stable error codes and a dependency-free range matcher that is tested against `semver` (PLG-08, ADR 0011)
- [x] Process role selection from argv for `web`, `worker`, `scheduler`, `migrate` (§7.1)
- [x] Unit coverage at least 90% lines (TST-01): `pnpm test:coverage`, threshold 90% lines for `packages/core/src` in `vitest.config.ts`
- [x] **[D]** Run `pnpm test:coverage` in `ci.yml` (proposed: replace `pnpm test` in the `check` job, so the threshold fails the build). Done in the job `integration`, which starts the services and runs the whole suite with the thresholds on Node.js 26; the first run on GitHub is the proof

Done when: a test app boots a module and a plugin graph, fails on a missing env key with a stable code, and stops in reverse order. Proven by `packages/core/src/kernel.test.ts` (2026-11-22).

### M1.2 Data: `@bieberkit/data`

Depends on: M1.1.

- [x] **[D]** Field DSL `f.*`: id, string, email, oneOf, decimal, money, sequence, createdAt, updatedAt, belongsTo, hasMany, hasOne, state, computed (§10.1, MOD-08, MOD-11, MOD-12)
- [x] **[D]** `defineEntity` compiling to JSON Schema 2020-12, Zod 4 Mini and TypeScript types (SCH-01 to SCH-04)
- [x] **[D]** `defineEntity` compiling to MikroORM metadata (SCH-01, ADR 0009)
- [x] Unicode NFC normalization at the validation boundary; code point length semantics; shared fixtures through Ajv and Zod Mini fail CI on disagreement (SCH-03, SCH-05)
- [x] Write helpers that add shadow column values for bulk writes (`bulkInsert`, `bulkUpdate`, and a runtime guard `DATA_SHADOW_STALE`), and a `bieberkit check` rule that flags direct `nativeUpdate` or `insert` on entities with compared fields (DATA-21, ADR 0009). Evidence: `packages/data/src/orm/bulk.test.ts` and the three `DATA-21 the shadow-writes rule` cases of `packages/cli/src/check/check.test.ts` (`BK_DATA_SHADOW_NATIVE_WRITE`)
- [x] `f.custom` takes schema values only, with a bundle size test that fails when a whole validator library is pulled into the client (SCH-07, ADR 0009)
- [x] Standalone Ajv and fast-json-stringify modules emitted at build (SCH-06, PERF-06). `bieberkit build` writes them to `apps/server/dist/standalone/`; the web role loads them from M1.9
- [x] Standard columns and entity options: `version`, `created_by`, `updated_by`, `deleted_at`, `deleted_token` (DATA-18)
- [x] UUIDv7 keys, native storage per dialect (DATA-03, DATA-14)
- [x] UTC timestamps (DATA-04); request context per request and per job (DATA-05)
- [x] Pagination limits, keyset cursor, `withTotal` (DATA-06, DATA-11); index required for filter and sort fields (DATA-07)
- [x] Read-only query path with batched relations (DATA-10, PERF-04)
- [x] Soft delete with unique indexes including `deleted_token` (DATA-16)
- [x] `.localized()` translation table and `?locale=` fallback (DATA-17)
- [x] **[D]** Tenant model: `tenant: true`, global filter, `asSystem()` audited, unique constraints include `tenant_id`, tenant resolution per request (DATA-09, DATA-15, DATA-19, CFG-11)
- [x] **[D]** Cross-tenant reference checks on writes (spec 0.8 review fix)
- [x] Optimistic concurrency by `version` and `If-Match` (API-13)
- [x] Migrations: snapshot diff per dialect, `make`, `up`, `down` and `status` of `openMigrator`, destructive statement detection, expand then contract (DATA-08, §9.3). The `migrate` commands are in the CLI of M1.8
- [x] Plugin migration runner with `bk_plugin_migrations` and portable schema builder (DATA-24): step format, `deploy_id` guard, `uuidType` and `setNotNull` helpers, SQLite rebuilds with foreign keys off (DATA-08, DATA-27, ADR 0011). The `bieberkit check` rules are the functions `findStepRisks` and `detectDestructive`, and wait for the CLI of M1.8
- [x] `MIGRATE_DATABASE_URL` used only by the migrate role (DATA-25)
- [x] Outbox table, same-transaction write, dispatcher with SKIP LOCKED batches of 100, versioned events, per-subscriber processed ids, 7 day cleanup, lag numbers (MOD-18, §7.5). `LISTEN/NOTIFY` and the metric export wait for M1.5 and the observability package
- [x] Outbox dispatcher on MySQL and MariaDB deletes rows one at a time by primary key and retries on deadlock. The publisher gets the transaction of the claim, which is how the `database` queue driver of M1.5 joins it (MOD-18, ADR 0010)
- [x] Audit log table, append-only for the app role, written in the same transaction (OBS-05, AUTHZ-05)
- [x] Features `attachments`, `comments`, `timeline`, `tags` as generic tables (MOD-13). The storage of the files is M1.5, and the tabs of the admin are M1.8
- [x] State machines: `f.state` transitions validated on the server, never through plain update (MOD-06, MOD-07). The routes `POST .../actions/<name>` wait for M1.3
- [x] Document numbers: `f.sequence` numbered by the server in the saving transaction, gap free per tenant (MOD-12)
- [x] Upgrade MikroORM from 7.2.9 after 2026-11-27 (`minimumReleaseAge`) and rerun the dialect suites. Done on 2026-12-17 to 7.2.13, the newest release older than seven days (7.2.14 was five days old), with `kysely` 0.29.9 and `better-sqlite3` 13.2.0 that it depends on. The suites of data, auth, queue, transfer, media and audit-log passed on PostgreSQL, MySQL and SQLite
- [x] Integration tests green on PostgreSQL, MySQL and SQLite (§9.1). Green on all three, and on Valkey and an S3 server, in every run of this work with `BK_REQUIRE_DIALECTS=all` (`sh tools/test-services.sh start`); CI runs them in the job `integration`

Done when: one sample entity round-trips on all three dialects, generates a migration, enforces tenant isolation and a stale-version 412.

### M1.3 HTTP: `@bieberkit/http`

Depends on: M1.2.

- [x] Fastify 5 server and the 12-stage request pipeline with named plugin hook stages only (§13.4, REQ-01, REQ-02). Authentication, tenants and authorization are ports until M1.4; CSRF (stage 6) and ETag (stage 11) are named places that slices 2 and 5 fill
- [x] RFC 9457 errors with `code` and `traceId`, validation `errors[]` (MOD-17, SEC-07)
- [x] Generated entity routes from `api` settings: list, get, create, update, delete (§10.2, §13.1)
- [x] Filtering, sorting, `include`, `fields`, only on declared fields (§13.1)
- [x] Every route declares schemas and a permission or `public: true`; response serialized through schema (API-01, API-02). The `bieberkit check` rule on the source waits for the CLI of M1.8
- [x] Body limit, timeouts, `x-request-id`, trace headers (API-03 to API-05)
- [x] ETag and conditional GET; cache headers for public cacheable routes (API-08, API-09)
- [x] Action and transition routes `POST .../actions/<name>` with audit and event (MOD-06). Transitions are done. A custom `actions` handler needs a declared result schema in `ActionDef`, which is a change of the DSL
- [x] Bulk endpoints with per-row results and version conflicts (API-14, API-17). Up to 100 rows run in one request, and 101 to 500 wait for the queue (M1.5)
- [x] Aggregate endpoint for `aggregatable()` fields (API-15). Money sums (one for each currency) and groups by an instant (a bucket) are later work
- [x] Idempotency-Key for `idempotent: true` routes (§13.1). The store is in memory, for one process, until the cache of M1.5
- [x] Deprecation and Sunset headers (API-16). The list in OpenAPI comes with slice 4
- [x] OpenAPI 3.1 generation, served in development and gated in production (API-06). The client generator (API-07) is the build of M1.8
- [x] Security headers, CORS allowlist, CSRF with Fetch Metadata plus signed token, `http.fetch` with SSRF guard, timeouts and circuit breaker (SEC-01 to SEC-04, SEC-06, WH-04). The CSP of the admin and of the site, and the service token of API-12, are set where they are served
- [x] `/api/v1/_meta` with `schemaVersion`, per tenant and role, ETag (UI-02, META-01 to META-05). Menus and dashboards are empty until the plugin system fills them, and a cache by role set belongs to `@bieberkit/auth`
- [x] Health endpoints `/health/live`, `/ready`, `/startup` and graceful shutdown sequence (§19.3, §19.4)
- [x] Test: a generated list endpoint that issues one query per row fails (PERF-04)

Done when: entity routes, OpenAPI and `_meta` are generated for a sample entity and a request passes every pipeline stage in order.

### M1.4 Auth: `@bieberkit/auth`

Depends on: M1.3.

- [x] **[D]** Better Auth adapter on MikroORM sharing the request transaction; auth tables as versioned migration steps (AUTH-09): Kysely adapter over `em.getKysely()` through a request-scoped proxy, nested transactions join, with the flow tests of ADR 0012. `requestKysely`, `runInTransaction` and `applyPluginMigrations` are in `@bieberkit/data/orm`, the five tables are steps 0.2.0 of `@bieberkit/auth`, and the flows pass on the three dialects. Better Auth is 1.7.25 until 2026-11-27, when 1.7.27 passes the release age
- [x] **[D]** Better Auth configuration: client IP from `TRUST_PROXY`, rate-limit counters in shared store, snake_case, UUID ids, organization set per request from the tenant (AUTH-10). The client IP, the counters in the database, snake_case and UUID ids are done. The organization plugin waits for its spike, and the tenant comes from `X-Tenant` and the roles until then. The organization plugin is not loaded and the tenant is never in the session (ADR 0021): the spike ended in a decision
- [x] CI job compares Better Auth's expected schema with BieberKit entities and fails on drift (AUTH-10). It is a test (`drift.test.ts`) that the existing test job runs, and it covers the options of this package and a plugin that is added to them
- [x] **[D]** Session cookie `__Host-bk_session` without `useSecureCookies`, trusted `x-bk-client-ip` header, UUID type that rejects invalid strings, Better Auth pinned exactly with telemetry off (AUTH-01, AUTH-10, AUTH-11, ADR 0012). `useSecureCookies` is set to `false`, because Better Auth turns it on for an https base URL
- [x] Server-side sessions, `__Host-` cookie, database or Valkey storage (AUTH-01, AUTH-02). The database storage and the cookie are done (every cookie of Better Auth is a `__Host-` cookie), and Valkey comes with the cache of M1.5. Valkey storage is `createAuth({ secondaryStorage })` with `redisSecondaryStorage` of `@bieberkit/cache/bentocache`, with the database still holding every session
- [x] Email and password with ASVS rules (AUTH-04); magic link, TOTP and passkeys (AUTH-03). OAuth and OIDC providers are not in this item, and wait for a project that needs one
- [x] MFA required for roles flagged `requireMfa` (AUTH-05). The second factor is TOTP; a passkey is not counted as one yet, because a session does not say how it began
- [x] Per-IP and per-account limits on login, OTP, magic link and reset (AUTH-06, SEC-10)
- [x] **[D]** CASL ability per request from role data; permissions in code, roles in database (AUTHZ-01, §14.2). Roles are per tenant, a condition is code attached to a permission string (`scopedPermissions`), and the ability lives for one request
- [x] **[D]** CASL to ORM condition translator; lists return only permitted rows (AUTHZ-02): own translator with a small operator set that fails closed with `AUTHZ_UNSUPPORTED_CONDITION` (ADR 0013)
- [x] `bieberkit check` rule: condition operators outside the supported set, dotted paths and unknown fields (AUTHZ-06, ADR 0013). Done: `checkScopedPermissions` (and `explainCondition`) in `@bieberkit/auth`, which is the rule. The rule is `bieberkit check scoped-permissions` (M1.8)
- [x] **[D]** Field masks on read and write, default deny (AUTHZ-03, AUTHZ-04)
- [x] Audit of role changes, `asSystem()`, impersonation, failed authorization (AUTHZ-05). `asSystem()`, failed authorization (a denial, an unsupported condition, a write of a masked field) and role changes (the service of roles) are done. Impersonation waits for its design. There is no impersonation feature yet: `recordImpersonationStart` and `recordImpersonationEnd` are what one must call, and they are tested
- [x] API keys primitive: shown once, hashed, scoped, expiring (AUTH-07)
- [x] `encrypted: true` fields with key rotation through `APP_KEY_PREVIOUS`; `pii: true` log redaction (SEC-08, SEC-09). The audit keeps `[redacted]` in the place of `pii` values and no per-person key (PDP-06, ADR 0064)

Done when: generated permission and tenant tests pass for the sample entity and an unpermitted row never leaves the database.

### M1.5 Contracts: queue, cache, storage, mail

Depends on: M1.2. Can run in parallel with M1.4 (no shared files).

- [x] **[M]** Queue contract, `defineJob`, `sync`, `database` and `redis` (BullMQ) drivers under `@bieberkit/queue` subpaths (PKG-02, PKG-03, §15.1). The contract, `defineJob`, the `sync` and `database` drivers, the worker, the outbox glue, the scheduler and the contract suite are slice Q1. The `redis` driver on BullMQ is slice Q2, and installs under the denial of `msgpackr-extract` (ADR 0020). Ticked on 2026-11-24 at the request of the maintainer, who owns this item
- [x] Queues `critical`, `default`, `reports`; dead-letter list; input validated on dispatch and execution; stable `jobId` (Q-01 to Q-04). On the `sync` and `database` drivers; the `redis` driver is the first item
- [x] Bulk requests of 101 to 500 rows as a queued job, with the result kept for the client (API-14, PERF-05). The job runs as the principal that sent the call and asks the authorizer again (Q-10); the result is read at `GET /api/v1/_jobs/:id` by its owner
- [x] A shared store for `Idempotency-Key` on the cache contract (§13.1). `createCacheIdempotencyStore(cache)` implements the `IdempotencyStore` port on `atomic` keys, and `@bieberkit/http` exports the port and its memory store
- [x] After-commit dispatch through the outbox (Q-06): the `OutboxPublisher` of each driver, with the `database` driver inserting its job in the transaction of the claim, and a `LISTEN/NOTIFY` wake on PostgreSQL (needs `pg` as a dependency and its ADR line, P9); job carries tenant and actor and restores them (Q-10). Done: the publisher of the `database` driver, the context that a job restores, and the wake by `LISTEN/NOTIFY` (`@bieberkit/queue/postgres`, ADR 0019)
- [x] Scheduler under a distributed lock per tick (Q-07). `createScheduler` with cron expressions, a lock row for each tick and a job id that names the tick, tested with two contenders on the three dialects
- [x] `worker_threads` pool for CPU-heavy work (Q-09). `createWorkerPool` in `@bieberkit/queue`, with no dependency; the PDF, spreadsheet and image tasks themselves come with their features
- [x] Cache contract on BentoCache: `get`, `set`, `remember`, `forget`, `tags`, `lock`; prefix and tenant namespacing; stampede lock (C-01 to C-03). The drivers are `memory`, `file` and `redis`; the engine contract and the libraries are in ADR 0016 (Accepted)
- [x] Tag generations bumped right after commit; 5 s memory TTL; read-your-write window; failed purge only warns (DATA-13). `afterCommit`, `flushAfterCommit`, the 5 s layered engine, a failed purge only warns, and the read-your-write window (`useReadYourWrites`, `createCacheReadYourWrites`)
- [x] Separate cache instance through `CACHE_REDIS_URL` (Q-08). `createCacheFromConfig` reads it, and `checkRedisInstances` (the policy of the queue and of the cache, and one instance for both) is what `bieberkit doctor` will call
- [x] Storage contract on FlyDrive: local and S3-compatible, signed upload URLs, private by default, content sniffing (S-01 to S-04). The `local` disk has no signed URLs: there the API receives the file and calls `put`. Libraries are in ADR 0017 (Accepted)
- [x] Mail contract with `log` and `smtp`, sent through the queue (M-01). Templates (M-02) come with the admin. Library in ADR 0018 (Accepted)
- [x] Error-reporter contract with an optional Sentry-compatible driver (OBS-06). The port is in `@bieberkit/core` with a driver for Sentry, GlitchTip and Bugsink that has no SDK, and it is wired into `@bieberkit/http` (5xx), `@bieberkit/queue` (a job that failed for good) and the process handlers
- [x] Contract test suite run against every driver; each driver imported only in `src/adapters/<driver>/` (PKG-03, `check:layers`). Includes the nine queue contract tests of ADR 0010 (Q-11). Queue (`sync`, `database`, `redis`), cache engines, storage disks and mail transports each have a suite. The `redis` queue driver is on the branch `feat/queue-redis` and needs ADR 0020 first

Done when: each contract passes its shared driver tests, and switching `QUEUE_DRIVER` or `CACHE_DRIVER` changes no application code.

### M1.6 Observability and testing

Depends on: M1.3, M1.4, M1.5.

- [x] `@bieberkit/log`: pino adapter under `@bieberkit/log/pino` with SEC-09 redaction, JSON logs with the fields of OBS-01, and a shared contract test run against it and the core default logger (OBS-01, SEC-09, PKG-02, PKG-03, ADR 0003). Done: `createPinoLogger` redacts with the sanitizer of core (ADR 0022), and `loggerContractSuite` passes on both loggers
- [x] OpenTelemetry traces over HTTP, database, cache, queue, jobs with context carried into jobs (OBS-02). Done without an SDK (ADR 0023): OTLP over HTTP from core, a span for each request, ORM query, cache call, dispatch and delivery, and the `traceparent` kept in the outbox row and the job row. `@bieberkit/server` builds the tracer from the config at boot (M1.7)
- [x] Prometheus metrics on `METRICS_PORT`, not routed publicly (OBS-03, OBS-04). Done: the registry and the server in core (a request that a proxy touched is refused), and the figures of http, data, queue and cache. The boot of `@bieberkit/server` starts the server (M1.7)
- [x] `@bieberkit/testing`: `createTestApp`, entity factories, `actingAs`, `withTenant` (TST-02). Done on real databases, with `describeDialects` for every dialect and the module contributions `entities` and `routes`
- [x] Generated contract tests per entity: permissions, field masks, tenant isolation, validation, pagination limits (§21). Generated from the `permissions` block, with a mutation job that proves they catch six known faults (ADR 0013). The permission part is done in `@bieberkit/auth/testing` (M1.4); validation and pagination limits are `describeEntityContracts` of `@bieberkit/testing`. Done
- [x] Testcontainers setup for PostgreSQL, MySQL and Valkey; network calls outside containers fail tests (TST-03). Done with `tools/test-services.sh` and the `services` of CI (ADR-free: the containers are plain Docker), `describeDialects` and `BK_REQUIRE_DIALECTS=all`, and a guard on `net.Socket#connect` that every test file installs
- [x] Coverage gates: 90% core, data, http, auth; 80% elsewhere (TST-01). Done in `vitest.config.ts`: 90 for core, data, http, auth, cache, storage and mail, and 80 for everything else; `pnpm test:coverage` fails below them

### M1.7 CLI and scaffolder

Depends on: M1.1 to M1.6 (can start the resolver and flags earlier).

- [x] Stable error codes, `--json` on every command, exit codes 0, 1, 2, 3 (§5.3, AI-02, AI-03). Done in the framework of commands (slice C1): each command that follows inherits them
- [x] `create-bieberkit` with every flag and prompt equivalent; resolves the plugin graph before writing anything (§5.1, §6 steps 1 to 5). Done (slice C4); `bieberkit create` is the alias
- [x] Scaffold writes `bieberkit.config.ts`, headers with the project author, `.env` with generated secrets, `.env.example`, `compose.yaml`, git commit (§6 steps 6 to 12, §23.7). Done (slice C4); the admin and site apps and the seed come with the base plugins
- [x] Commands: `dev`, `build`, `start <role>`, `migrate:make`, `migrate`, `db:seed`, `env:check`, `env:example`, `routes`, `openapi`, `client:generate`, `doctor`, `test` (§5.2). Done (slices C1, C3, C5) but `build`, `migrate:make` and `migrate`, which are the first item of M1.8: they need `openMigrator` and `writeStandalone`
- [x] `make:entity`, `make:module`, `make:job` from official recipes (§5.2). Done (slice C3); the recipes are in the CLI until `registry/` has them
- [x] `bieberkit check` rules: boundaries, headers, env access, route permissions, destructive migrations, `http.fetch` or queue calls inside transactions, string-built SQL, stale generated files (WP-01, SEC-05, GEN-01, DATA-07). Done (slices C2 and C3). DATA-07 needs no rule, because a filter or a sort on a field with no index is refused by the query
- [x] `bieberkit check` rule: ORM imports in entity files, and use of `orm` overrides or hand-written ORM entities (SCH-08, ADR 0009)
- [x] Deterministic generators writing `.bieberkit/*` and `packages/client` (GEN-01 to GEN-03, API-07, SCH-04). Done (slice C3): `generate`, `client:generate`, `openapi`, `routes`
- [x] Oxlint plugin with BieberKit rules used by `check` (§3). Done (slice C6): `bieberkit/oxlint` runs the rules of `check` that read one file, through Oxlint (alpha JS plugins), and a test compares the two
- [x] `bieberkit add` and `remove` with data ownership prompt (PLG-03, DATA-02). Done (slice C6)

Done when: `pnpm create bieberkit@latest demo --yes` boots, migrates, seeds an admin and `bieberkit dev` serves the API.

State on 2026-11-24: a project made by `create` starts through its `main.ts` (a test runs it in a real process), `dev` makes the framework tables and serves the API, and `db:seed` runs the seeders. The administrator is seeded by the base plugins (M1.8): a test creates a blank project, migrates, seeds, boots the web role and signs the administrator in, and the browser test does it again through the admin. Only the `pnpm create bieberkit@latest` form needs the first release.

### M1.8 Blank template and base plugins

Depends on: M1.7. Built and hardened first, as every other template relies on them (§12).

- [x] CLI commands `migrate:make` and `migrate` (`--status`, `--rollback`, `--allow-destructive`, as the spec has them) over `openMigrator`, `bieberkit build` over `writeStandalone` (regenerate, `tsc --noEmit`, the standalone files; the bundle of the server comes with the image of M1.9), a lock so that one migrate run is guaranteed (`bk_migration_lock`, on the three dialects), and the `bieberkit check` rules from `detectDestructive` (`migrations`) and `findStepRisks` (`plugin-steps`) (DATA-08, DATA-25, DATA-27). The migrate role runs the same in production
- [x] Plugins: `users`, `roles`, `settings`, `audit-log`, `notifications`, `media` (`docs/modules/plugins.md`). The sign in came with the admin slice below. There is no `auth-ui` plugin: the account screens belong to `users` (ADR 0040)
- [x] `templates/blank/template.ts` with plugin list, seeders and menu order; administrator account and base roles seeded (§12). Done: the blank template lists the base plugins in the scaffolder (`BUILTIN_TEMPLATES`, with the bundled manifests), `create` writes the password of the administrator, and `blank.test.ts` migrates, seeds, boots and signs the administrator in. The menu order: `blank` names none and takes the default order of `@bieberkit/admin-core` (people, content, system; UI-24), where each plugin puts its pages in its group through `menu` of its admin part (UI-35). Evidence: the test `UI-24 the menu of the base plugins is in the order of the blank template` of `e2e/frame.spec.ts` (Chromium), and the UI-24 cases of `admin-core/src/menu.test.ts`
- [x] Thin admin slice: `@bieberkit/admin-core` metadata loading, routing, permissions; `@bieberkit/admin-antd` login, generic list and form, no more (UI-01, UI-02, UI-10). The login was the `auth-ui` of the plugin list of that time; it moves to the `users` plugin (M2.2, ADR 0040). What it leaves out is in `docs/modules/admin.md`
- [x] Admin served under `/admin/` with its own CSP (UI-14, SEC-01)
- [x] Playwright flow: login and CRUD in the admin (§21). `pnpm test:e2e` after `pnpm build`; the CI job that runs it is a change of `.github/workflows/`, which waits for the maintainer

### M1.9 Deployment and benchmarks

Depends on: M1.7, M1.8.

- [x] Generated `Dockerfile`, `.dockerignore`, `compose.yaml`, `compose.prod.yaml` with proxy, roles, database, Valkey (§19.1, §19.2, DEP-01 to DEP-06). The compose files and the Dockerfile are checked by Docker, and the image is not built to the end until `@bieberkit/*` can be installed from a registry (`docs/modules/deploy.md`)
- [x] Hardened runtime image: non-root, read-only root, digest pinned, SBOM and provenance, Trivy gate (SEC-18, SEC-19). The server runs on `dhi.io/node:26` by digest as user 1000 with no shell, and the job `image` of `ci.yml` (`pnpm test:image`) builds the image of a new project to the end, checks its SPDX SBOM and SLSA provenance, runs `migrate` and `web` with a read-only root, no capability and new volumes, and fails on a fixable high or critical vulnerability found by Trivy (ADR 0058, Proposed). The first run found five in the digest that was pinned, and the current digest has none. It also found two faults of the generated files, fixed with tests: a new project had no `migrations/` folder to copy, and the SQLite compose file mounted one volume at `/app/storage - data`. Not in the gate: the image of the site (§19.7)
- [x] Rollout order and `scheduler` stop-then-start documented in the generated files (§19.5)
- [x] Backup service and `backup:verify` (DEP-07, DEP-09). Verified by hand against PostgreSQL 15
- [x] `NODE_OPTIONS` heap sizing in compose (PERF-03)
- [x] k6 benchmarks for the reference endpoints; record results against §18.1 and update the targets in the spec (open question in §26). `pnpm bench`; the first results are in `docs/modules/deploy.md`: two targets missed (get p95, memory at rest) on a laptop that is not the reference setup, and the targets are kept; the CI run on release candidates waits for the maintainer

### M1.10 Pilot

Deferred by the maintainer until Phase 2 and a verified pre-1.0 npm release. The Pilot tasks and Phase 1 production gate remain open.

- [ ] **[M]** Pick the pilot project and keep it in a separate repository
- [ ] Pilot built on the `blank` template, defect list fed back as issues
- [ ] Pilot runs web, worker and scheduler behind a load balancer
- [ ] Pilot survives a rolling deploy and a restore from backup

### M1.11 Complete base plugins

Depends on the M1.8 baseline. This milestone hardens the shared base for domain-independent projects; it does not complete M1.10 Pilot or either phase gate. The design is [base-plugins-complete.md](modules/base-plugins-complete.md), with the S0 plan in `docs/superpowers/plans/2026-11-25-base-plugins-s0-platform.md`.

- [x] **S0 / BPL-01** Disabled-user schema and atomic disable/enable services; reject password, magic-link, passkey, TOTP, cookie and API-key access, including cached sessions. Evidence: `auth/src/profile.dialects.test.ts`, `user-service.dialects.test.ts` (including audit-failure rollback)
- [x] **S0 / IDN-01** Provider identity columns with a local default and per-provider uniqueness, auth migration 0.5.0. Evidence: `IDN-01 a new user has source "local" and no external id`, the uniqueness case and `AUTH-10 the drift check passes with the profile fields`
- [x] **S0 / BPL-02** Typed mail/queue/cache in process roles, seeders and the memory test app; auth mail, `mailbox`, `runOutbox()`. Evidence: the `BPL-02` boot, seed, auth-mail and test-app cases; the `AUTH-06` unknown-address reset case
- [x] **S0 / BPL-03** Prove existing plugin service contribution and duplicate-name rejection. Evidence: the two `BPL-03` cases in `testing/src/app.test.ts`
- [x] **S0 / BPL-04 mechanism** Contributed outbox-to-job mappings, commit/rollback behavior and duplicate-event rejection across drivers. Evidence: `queue/src/subscriptions.test.ts`, the shared contract case and `BPL-04` boot/test-app cases. Media deletion is applied in S4 (MED-03)
- [x] **S1 [D]** Complete users and roles: USR-01 to USR-12, ROL-01 to ROL-08 (spec 12.2). Evidence: `auth/src/user-lifecycle.dialects.test.ts`, `role-lifecycle.dialects.test.ts`, the plugin tests of `users` and `roles`; BPL-05/BPL-06 proven for these two plugins
- [x] **S2** Complete settings, with maintainer review of its declaration: SET-01 to SET-07 (spec 12.3, ADR 0030). Evidence: `core/src/settings/define-setting.test.ts`, the `SET-01` cases of `define-plugin.test.ts`, `plugins/settings/src/index.test.ts` on three dialects; BPL-05/BPL-06 proven for settings
- [x] **S3** Complete notifications: NTF-01 to NTF-07 (spec 12.4). Evidence: `plugins/notifications/src/index.test.ts` on three dialects, `queue/src/schedules.test.ts`, the sync-driver case of `queue/src/subscriptions.test.ts`; BPL-05/BPL-06 proven for notifications
- [x] **S4** Complete media, including deletion after commit: MED-01 to MED-08 (spec 12.5). Evidence: `plugins/media/src/index.test.ts` on three dialects (MED-02 private-URL invariant and deletion after commit included); BPL-05/BPL-06 proven for media
- [x] **S5** Complete audit-log and pruning: AUD-01 to AUD-06 (spec 12.6). Evidence: `plugins/audit-log/src/index.test.ts` and `data/src/orm/audit-prune.dialects.test.ts` on three dialects, `cli/src/audit.test.ts`; AUD-05 and AUD-06 security cases included; BPL-05/BPL-06 proven for audit-log (BPL-05: the export is audited)
- [x] **S6 [D]** Enterprise policies, managed identities, retention and operational controls: POL-01 to POL-05, IDN-02, IDN-03, ROL-08, ROL-09, AUD-07 to AUD-09 and OPS-01 to OPS-06 (spec 12.7 to 12.10, ADR 0031, ADR 0032). Evidence: `auth/src/policy.test.ts`, `authenticator.policy.dialects.test.ts`, `session-policy.dialects.test.ts`, `external-users.dialects.test.ts`, the `ROL-09` and `OPS-01`/`OPS-02` cases of `plugins/users/src/index.test.ts`, the `POL-05` and `OPS-03` cases of `plugins/settings/src/index.test.ts`, the `AUD-07` to `AUD-09` cases of `plugins/audit-log/src/index.test.ts`, `data/src/orm/audit-prune.dialects.test.ts`, and `scale.dialects.test.ts` of users, media and audit-log (100 000 rows on three dialects). Not built: the per-role override of the session limits (POL-01) and an in-app notice for a new device (POL-04)
- [x] Cross-slice acceptance BPL-05/BPL-06: each mutation audits atomically and each list proves cursor/limit rules in its own slice. Evidence: the `BPL-05` and `BPL-06` cases of every plugin, and for S6 the audited holds, groups, policies and imports and the paged holds list

### Phase 1 gate **[M]**

- [ ] **[M]** Pilot live in production

---

## Phase 2. Plugins and templates

Goal: `cms`, `crm`, `saas` templates, the full admin renderer, the public site and the registry, green on all three dialects.

Execution order: M2.1 through M2.7, then the reviewed npm release, then M1.10 Pilot (spec section 25). M2.1 starts with the static manifest pipeline; its proposed slices and acceptance tests are in `docs/modules/plugin-hardening.md`. This sequencing change does not complete any phase gate.

### M2.1 Plugin system hardening

- [x] Static manifests generated at plugin build and checked in CI; first-party manifests bundled in `create-bieberkit` (PLG-07). H1: `bieberkit build` in a plugin writes the field, `build --check` verifies without writing, `pnpm check:manifests` runs inside the existing CI check, and `pnpm test:artifacts` verifies the six plugin tarballs and the packed scaffolder graph after build (`docs/modules/plugin-hardening.md`)
- [x] Extension tables and `extends` for fields on other plugins' entities (PLG-06, §11.3). H2 (ADR 0033, ADR 0034): `defineExtension`, a table of the extending plugin, fields merged into the API, `_meta` and types of the target, one batched read and a write in the transaction of the target, manifest tables for `remove`; filters and sorts by an extension field, relation fields and hand-written targets (`media`, `users.User`) are follow-ups. Evidence: `data/src/schema/extend.test.ts`, `testing/src/extends.dialects.test.ts` (three dialects), `server/src/manifest.test.ts`, the `migrate:make` case of `server/src/migrations.test.ts`, the `PLG-06` cases of `cli/src/plugin.test.ts`
- [x] `bieberkit plugins` graph, `make:plugin`, `remove` with migration prompt (PLG-03). H3: the graph with edges, `requiredBy` and owned tables in text and JSON; `make:plugin` makes a plugin whose manifest passes `build --check` and that resolves on three dialects; `remove` reads the manifest and changes nothing when pnpm fails or the question is cancelled. Evidence: `cli/src/make.test.ts`, `commands.test.ts`, `plugin.test.ts`. These tests do not install the made plugin in a new project; what does not work there is the item of the plugin author in M2.2 (UI-38)
- [x] `check` rules for plugin imports and cross-plugin table queries (PLG-01, PLG-02). H4: `boundaries` sees relative and `node_modules` paths into another plugin, exports patterns and plugins known by keyword; the new `plugin-tables` rule sees tables and entities of another plugin as far as static code shows, and says what it cannot. Evidence: the `PLG-01` and `PLG-02` cases of `cli/src/check/check.test.ts`, `plugin-tables.repo.test.ts` (the six first-party plugins pass)
- [x] Expand then contract guard in the migrate role (DATA-08). H5: `DEPLOY_ID` / `bieberkit migrate --deploy-id` make every run of one release one deploy; the refusal is proven through the migrate role in `server/src/migrations.test.ts` (refusal, next deploy, backfill of rows from the old version, retry, two migrate roles) and on three dialects in `data/src/orm/plugin-migrate.dialects.test.ts`; `check plugin-steps` warns about a contract step with no `after`

### M2.2 Admin renderer

- [x] Generic list with filters, saved views, bulk actions, export; form with `visibleWhen`, `requiredWhen`, inline child tables, relation pickers, file fields; detail with tabs (UI-03, UI-11). Evidence: `admin-core/src/{lists,transitions,validation,when,inline,related,files}.test.ts`, `http/src/entity-{conditions,search,inline,files}.test.ts`, `testing/src/{inline,search}.dialects.test.ts` (SQLite, PostgreSQL, MySQL), and the browser tests of `e2e/screens.spec.ts` with axe. Not tested: an upload to a real S3 or MinIO (ADR 0036); nested lines are one level and the 412 view does not merge them by id
- [x] Lazy chunks per route, per-language translations, virtualized lists, prefetch, optimistic updates (UI-12, UI-13, UI-15). Done (browser-tested): a lazy chunk for each screen, a chunk for each language, prefetch on intent, `fields=` from the metadata, optimistic moves with rollback, a table that draws only the rows in view over 200 rows. Invalidation of the caches from realtime signals (UI-13) is done with the realtime stream of M2.4 (RT-03): `admin-core/src/realtime.test.ts` and the RT-03 case of `e2e/realtime.spec.ts`
- [x] Mobile layout to 360 px, unsaved-change guard, local drafts, shortcuts, 412 conflict view, error boundaries, offline banner (UI-16 to UI-19). Evidence: the UI-16 to UI-19 and UI-22 cases of `e2e/screens.spec.ts` (360 px with no sideways scroll, `n` and `/`, a draft, the 412 view, the offline banner, a missing chunk, a list that fails) and the unit tests of `admin-core`
- [x] Languages en, vi, zh; font stack; theme tokens (UI-05, UI-06, TOK-01 to TOK-03). Evidence: `admin-core/src/i18n.test.ts`, `tokens/src/theme.test.ts`, the `UI-06` cases of `server/src/admin.test.ts`; the screens are typechecked and built, and the Playwright run needs the browser of the pinned version, which this machine does not have
- [x] Hashed assets kept 24 hours after deploy; reload on chunk error (UI-22). Evidence: `server/src/admin-assets.test.ts`, the UI-22 cases of `http/src/static.test.ts` and `server/src/boot.test.ts`; the reload on a missing chunk is `admin-antd/src/app/chunk.ts`
- [x] Custom widgets, replacement pages, plugin pages and dashboard widgets (UI-04). Evidence since ADR 0040, which superseded the loader of ADR 0037: `admin-core/src/{part,compose}.test.ts` and `e2e/slots.spec.ts`
- [x] `@bieberkit/tokens` compiling to Ant Design theme and CSS variables. Also a Tailwind theme and the `theme` key of the config; evidence: `tokens/src/theme.test.ts`, the `UI-06` cases of `server/src/admin.test.ts`
- [x] Second small adapter as a test fixture to prove the contract (§26). Evidence: `admin-core/src/fixtures/text-adapter.ts` and `adapter.test.ts`
- [x] Axe checks on generic screens at WCAG 2.2 AA, admin initial JS under 400 KB (UI-07, §18.1). Evidence: `e2e/accessibility.spec.ts` (nine pages, light and dark, wide and 360 px), `pnpm check:admin-size` (320 kB compressed), ADR 0035 for the dev dependency
- [x] Client errors and web vitals to the error-reporter contract (UI-21). Evidence: `admin-core/src/reporting.test.ts`, `server/src/client-reports.test.ts`, and the UI-21 cases of `e2e/screens.spec.ts`

The identity, the frame and the account screens:

- [x] Identity of the admin: default tokens, typography, sign in, empty, loading and error states, light and dark; the `theme` key still changes it; contrast, 360 px and the size budget hold (UI-23). Evidence: `docs/modules/admin-identity.md`, `tokens/src/{theme,chrome}.test.ts`, `e2e/identity.spec.ts`, `pnpm check:admin-size`. Open: ADR 0039 (the license of the font) is Proposed and waits for the maintainer
- [x] Frame of the admin: grouped navigation with icons, menu order (`admin.menu`, without it the order of `blank`), breadcrumb, go to page, account menu, permissions, and the brand of a project (UI-24, UI-33). Evidence: `admin-core/src/{menu,settings}.test.ts`, the `UI-33` cases of `server/src/admin.test.ts`, `e2e/identity.spec.ts`. Not in a browser test: `admin.menu` and `admin.brand.logo`
- [x] **[D]** Account screens: sign in with a second factor, forgotten and reset password, invitation, enrolment, own profile and sessions (UI-26, UI-25). Evidence: `docs/modules/admin-account.md`, `auth/src/account.dialects.test.ts`, `auth/src/role-lifecycle.dialects.test.ts`, `server/src/account.test.ts`, `admin-core/src/account.test.ts`, the plugin tests of `users` and `roles`, and the browser tests of `e2e/account.spec.ts` with axe at both widths and both palettes. Not tested: a scan by a real authenticator app and a real mail server. Passkeys and magic link stay off. Built in `admin-antd` and `admin-core`; the move into the `users` plugin is an item below

**Plugin-owned admin UI** (ADR 0040, `docs/modules/plugin-admin.md`). Each plugin ships its own screens, and a project builds its admin from its plugins. Do these in this order, and all of them before the screens of UI-27 to UI-32:

- [x] **[D]** Spike, thrown away: from packed tarballs, in a new project outside the repository, Node runs the `.ts` backend of a local plugin through its workspace link; Vite builds one admin from published and local admin parts with one copy of React under the policy of UI-14; an edit of a local screen shows with no manual build. Passed on 2026-11-28; the numbers and what it binds are in the Evidence of ADR 0040
- [x] **[M]** Accept ADR 0040 (ADR 0037 is superseded, and the build rule of ADR 0025 replaced) and approve the public API of the admin part. Accepted on 2026-11-28 by delegation of the maintainer
- [x] **[D]** The contract and the ten slots, with the rules of control, and `@bieberkit/admin-antd` as a typed library; the shared packages name no first-party plugin, held by a check (UI-34, UI-35, UI-36). On branch `feat/plugin-owned-admin` (2026-11-28; the test review was delegated with the plan): `compose.test.ts`, `slot-types.test.ts`, `e2e/slots.spec.ts` 12 cases, `tools/check-shared-admin.ts` in `pnpm check`
- [x] **[D]** The admin build of a project: `apps/admin` with the generated list of admin parts, hot reload in `bieberkit dev`, `apps/admin/dist` from `bieberkit build`, `create`, the Dockerfile and the web role, one React and one Ant Design, the policy and the size budget on the built project (UI-37, DEP-06). `admin-vite.test.ts`, `admin.test.ts`, `build.test.ts`, `runtime.test.ts`, `deploy.test.ts`; `e2e/serve.mjs` holds the built admin to `tools/check-admin-size.ts`
- [x] The plugin author in a new project: `make:plugin` makes both parts and wires them in; the workspace of `create` lists `plugins/*`; the build tools are declared; `dev` compiles the plugin from source; the plugin can be published as it is; a guide for authors (`docs/guides/writing-a-plugin.md`) (UI-38). `make.test.ts` (strict type check of the made files); the acceptance shows that `dev` restarts after an edit of the backend in `plugins/`
- [x] Acceptance with packed tarballs: a new project outside the repository, `make:plugin`, `dev` with an edit, `build`, and a browser that sees the screen of the plugin, from the web role and from the folder of the image (UI-38): `pnpm test:acceptance`, passed on 2026-11-28
- [ ] **[M]** The CI job of the acceptance, a change of `.github/workflows/`: after `pnpm build`, `pnpm exec playwright install chromium` and `pnpm test:acceptance`
- [x] **[D]** Move the account screens and the account calls into the `users` plugin; the shell has no sign in of its own. The tests of UI-26, with `e2e/account.spec.ts` unchanged (9 cases), keep passing (UI-26, UI-34)
- [x] Move the control of a file field to the `media` plugin and the history tab of a record to the `audit-log` plugin (UI-03, UI-11, UI-34). The file and history cases of `e2e/screens.spec.ts` pass unchanged
- [x] The escape hatches of UI-04 (custom widget, replaced screen, plugin page, home block) on the new contract (`e2e/slots.spec.ts`); the loader of ADR 0037 is removed and its fixture plugin rewritten. `admin` of `definePlugin` and `_meta.extensions` are gone, `_meta` is version 2, and the changeset `plugin-owned-admin.md` names the break

**Screens of the base plugins**, which M1.11 left to this milestone (`docs/modules/base-plugins-complete.md`, non-goals). Each is the admin part of its plugin and ships with the rules of UI-25 (in `blank` by default, lazy chunks, three languages, permissions, browser tests with axe):

- [x] **[D]** Users screens, in `plugin-users` (UI-27, UI-25). Design `docs/modules/admin-screens.md` (approved by delegation, with the test review). Evidence: `plugins/users/src/admin/lib/people.test.ts`, the UI-27 cases of `e2e/base-screens.spec.ts` with axe in both palettes and at 360 px. Not in a browser test: invitation, password link, reset of the second factor, an identity of a provider
- [x] **[D]** Roles screens and permission editor, in `plugin-roles` (UI-28, UI-25). Evidence: `plugins/roles/src/admin/lib/roles.test.ts`, the UI-28 cases of `e2e/base-screens.spec.ts`. Not in a browser test: giving a role in a group
- [x] Settings screens, with security policies, export and import, in `plugin-settings` (UI-29, UI-25). Evidence: `plugins/settings/src/admin/lib/settings.test.ts`, the UI-29 cases of `e2e/base-screens.spec.ts`. Not in a browser test: a secret setting (no base plugin declares one)
- [x] Notification screens, in `plugin-notifications`: inbox, unread count in the header, preferences, sending and support list (UI-30, UI-25). Evidence: `plugins/notifications/src/admin/lib/inbox.test.ts`, the UI-30 cases of `e2e/base-screens.spec.ts`; the support list is the generic list of the entity. The count is read each minute without a realtime stream, and not at all while one is open (RT-03, `useInbox.ts`)
- [x] Media library, in `plugin-media` (UI-31, UI-25). Evidence: `plugins/media/src/{index.test.ts,admin/lib/{api,library}.test.ts}`, the UI-31 case of `e2e/base-screens.spec.ts` against the real server of a `single` project (CFG-11, ADR 0041). Uploads, previews and a download run in the browser against the local disk (ADR 0044, Proposed). Not in a browser test: filters, an upload to S3. The filters of size and date of the API are not on the screen
- [x] Audit log screens, with export and holds, in `plugin-audit-log` (UI-32, UI-25). Evidence: `plugins/audit-log/src/admin/lib/log.test.ts`, the UI-32 cases of `e2e/base-screens.spec.ts`

### M2.3 Content and public site

- [x] Cohesive CMS authoring and public-site UX follow-up (UI-05, UI-07, UI-16, UI-17, UI-40, CNT-04, SITE-15 to SITE-17): localized publication list/editor, safe draft recovery and publication, shared taxonomy/menu/SEO/redirect screens, and themed public controls/status/preview pages. Implementation and verification are recorded in `docs/modules/cms-ux.md` and `docs/superpowers/plans/2026-12-07-cms-ux.md`.
- [x] `@bieberkit/content`: versioned block schema, shared React renderers, sanitization and framework-free HTML serializer (CNT-01 to CNT-03, CNT-05). The generated site renders the block document from composition. The admin preview uses the same renderer and `f.custom(contentFieldOptions())` stores validated JSON. See `content/src/{parse,safety,html,react}.test.ts`, `docs/modules/content.md` and ADR 0038.
- [x] Register custom content blocks through `definePlugin` (CNT-01). The publication API validates against the configured registry, the admin and SSR load browser-safe exports, and the server exposes the same block renderer for HTML. A generated SQLite project verified a custom block through saving, admin preview and publishing. See ADR 0056.
- [x] Editor integrated per the accepted ADR (CNT-04). Chromium verifies the lazy editor, saved formatting, table placement, the preview and rejection of raw HTML by the API. Both Telex and VNI passed through Linux IBus UniKey on Tiptap and Lexical, including a mid-word tone correction, table cell and list item. Tiptap retained the text across save and reopen. See ADR 0050.
- [x] `apps/site` on TanStack Start with SSR on by default, same-origin routing, no data store credentials (SITE-01 to SITE-04, SITE-09). Evidence: Nitro and Caddy smoke tests, including SSR of a locale-prefixed page from a live composition API, ADR 0049 and `create/src/{create,deploy}.test.ts`.
- [x] `@bieberkit/site-kit`: `seoHead()`, sitemap, preview tokens, cache helpers (SEO-01, SEO-05, SITE-05). The generated site serves `robots.txt` and sends `X-Robots-Tag: noindex` when indexing is disabled. The publish worker rebuilds independent page and article sitemap listings. Chromium and Nitro verified a signed admin preview with `private, no-store`, `noindex, nofollow`, and an article sitemap rebuilt from the published locale records. Evidence includes `site-kit/src/{seo,slug,sitemap,preview}.test.ts`, `plugins/pages/src/index.test.ts` and `server/src/site.test.ts`.
- [x] Composition endpoints and `site.fragment` with tag purging (API-10, API-12, COMP-01 to COMP-03). Tests cover fragment caching and purging, private-peer service token verification, session permissions, CSRF and rate limits by visitor IP. Nitro and Caddy probes cover credential forwarding, proxy header replacement and client assets.
- [x] Locale routing, hreflang, per-locale slugs, redirects, JSON-LD (SEO-02 to SEO-04, SEO-06). Published snapshots have unique locale slugs. Publishing a change to a slug records a 301 in the same transaction. The generated site serves canonical locale routes, published alternate links and validated JSON-LD. Chromium verified real localized publication, a 301 after changing the slug, and an admin-managed Unicode redirect with localized 410 and 404 after deletion. ADRs 0052 and 0053 record the design.
- [x] Private caching for session-rendered pages and the generated test for it (SITE-18). A generated SSR test exercises a cacheable content route with a visitor cookie. Nitro and Caddy probes cover tagged public HTML, `private, no-store` on API and session responses, and maintenance. The settings plugin enqueues a purge when site policy changes. The composition module documents the cookie-independent CDN key and route bypasses.
- [x] CDN purge driver contract with webhook and Cloudflare drivers (SEO-07). Evidence: `cache/src/adapters/purge-{webhook,cloudflare}/index.test.ts`, `server/src/site.test.ts`. Not tested against Cloudflare itself
- [x] Image variants in the worker, `srcset` (SEO-08). Evidence: `storage/src/adapters/sharp/index.test.ts`, the SEO-08 cases of `plugins/media/src/index.test.ts`, `site-kit/src/image.test.ts`, ADR 0043. `sharp` is installed by the project; a packed install was checked with and without it. Not done: copies for files uploaded before the widths were set
- [x] Forms with honeypot and rate limit and a stored consent banner (SITE-15, SITE-16). Chromium and a live SQLite project verified the localized contact, newsletter and lead forms, private consent storage, independent script grants and withdrawal. The default site keeps optional scripts disabled. See ADR 0051 and `plugins/privacy/src/index.test.ts`.
- [x] Admin-editable localized 404, 500 and maintenance pages (SITE-17). The settings plugin stores the switch, retry delay and messages. The generated site serves 503 with `Retry-After` and `private, no-store` until the switch is cleared. Evidence: settings persistence tests and Nitro probes for 404, 500, 503, health and recovery.
- [x] Streaming and Suspense for slow content sections (SITE-11). Nitro streamed a real published article while both API requests were held, then flushed related articles before the independently released comments. A Chromium probe confirmed that the sections became visible, comments were rendered as text and the article fetched no external JavaScript. See `docs/modules/article-sections.md`.
- [x] Stock content pages stay under the client JavaScript budget (SITE-13). Chromium downloaded zero JavaScript on the localized home and content routes and loaded the stylesheet and JSON-LD. An interactive route on the same Nitro server hydrated and responded to input.
- [x] Lighthouse CI on `cms` home and article pages (SEO-09, §21). `pnpm test:seo` passed on Node 26 against the seeded `--template cms` starter. The release `build` and main-PR `acceptance` jobs invoke it. See ADR 0054.
- [x] Site Dockerfile and image (§19.7). A generated site runs in the digest-pinned read-only runtime behind Caddy. A built Nitro site returned 503 on SIGTERM, waited five seconds before closing the listener, finished an active request with exit code 0 and exited with code 1 when a request exceeded the deadline. See ADR 0055.

### M2.4 Cross-cutting features

- [x] Realtime: SSE `/api/v1/events`, Valkey fan-out, heartbeat, shutdown hint (RT-01 to RT-05). Evidence: `data/src/orm/realtime.test.ts`, `queue/src/realtime.test.ts`, `queue/src/adapters/redis/realtime.test.ts`, `http/src/{stream,realtime,meta}.test.ts`, the RT cases of `server/src/boot.test.ts`, `admin-core/src/realtime.test.ts`, `plugins/notifications` (`index.test.ts`, `admin/lib/inbox.test.ts`) and the browser test `e2e/realtime.spec.ts`. Also tested on 2026-12-18 against the pinned Valkey of `tools/test-services.sh`: the Valkey cases of `queue` and the RT-02 worker-to-web and RT-05 cases of `server/src/boot.test.ts` pass (the first run of the worker-to-web case found two bugs, a stream in a project with one tenant and a subscription refused at the start, both fixed with unit tests). Not tested: the browser test plays the stream (no Valkey or worker in the `e2e` server); the size of the admin (`pnpm check:admin-size`) was not measured. Not done: the progress of an import or an export over realtime. ADR 0059 is Accepted
- [x] Workflows with persistence, compensation, wait on event or timer, admin view (WF-01 to WF-06). `@bieberkit/workflows`, ADR 0063 (Accepted), `docs/modules/workflows.md`. Evidence: `packages/testing/src/workflows.dialects.test.ts` on SQLite, PostgreSQL and MySQL, `workflows/src/define.test.ts`, and the WF-01 cases of `server/src/boot.test.ts`. The plugin `plugins/workflows` and its screen with the history, retry and cancel (WF-06): `plugins/workflows/src/index.test.ts` on three dialects and `admin/messages.test.ts`. Not tested: the screen in a browser (no e2e case yet), and the translations in Vietnamese and Chinese need a native reader. Not done: retention of finished runs; the realtime signal (the screen asks every 10 seconds). Not tested: a worker that dies in the middle of a step on a real queue (the tests lose the next turn instead); a sweep over many thousand runs
- [x] Search contract with `database` driver and Vietnamese normalization (SR-01, SR-02). `@bieberkit/search`, ADR 0061, `docs/modules/search.md`: a token table, the job `search.index` on every write event, `reindex`, the service `search`. Evidence: `packages/testing/src/search-index.dialects.test.ts`, `search-plan.dialects.test.ts` (the query reads the index) and `search-job.dialects.test.ts` on SQLite, PostgreSQL and MySQL, `search/src/tokens.test.ts`, and the SR-02 case of `server/src/boot.test.ts`. Not tested: a search over a million rows; Chinese, Japanese and Thai text is one word per run of characters. Not done: a `search:reindex` command, a search route and a box in the admin, the `pg_trgm` driver and ranking. ADR 0061 stays Proposed
- [x] Import and export with dry run, error file and formula escaping (IO-01 to IO-04), with their rules of ownership and the import of people (IO-05, IO-06). `@bieberkit/transfer`, ADR 0045, `docs/modules/transfer.md`. Evidence: `tools/transfer-security.dialects.test.ts` and `tools/transfer-import-security.dialects.test.ts` (SQLite, PostgreSQL, MySQL), `packages/transfer/src/**/*.test.ts`, the export and import cases of `e2e/base-screens.spec.ts` and `e2e/screens.spec.ts` with axe. Progress is asked for, not streamed, until realtime (RT-01). Not tested: a file written by Microsoft Excel itself; 50,000 rows on PostgreSQL and MySQL (measured on SQLite, ADR 0045)
- [x] PDF documents rendered in the worker (MOD-14, DOC-01 to DOC-08). `@bieberkit/documents`, ADR 0065, `docs/modules/documents.md`: `defineDocument`, the route `POST /api/v1/documents/:name/:id`, the job `documents.render` that asks the permission and the record again as the person who asked, a private PDF with a link of 5 minutes, a prune after `DOCUMENTS_RETENTION_HOURS`; `@bieberkit/documents/react-pdf` renders on a Q-09 thread with the bundled Noto Sans (Vietnamese and English). Evidence: `packages/testing/src/documents.dialects.test.ts` on SQLite, PostgreSQL and MySQL (including one run with the real renderer in a pool thread), `documents/src/define.test.ts`, `documents/src/adapters/react-pdf/render.test.ts`, `admin-core/src/documents.test.ts`, and the DOC-07 case of `core/src/config/core-env.test.ts`. Not tested: the Print button in a browser (no e2e case) and the size of the admin; the translations of vi and zh were written by the agent and need a reader; a template of many pages or of a large image; a worker that dies in the middle of a render. Not done: Chinese needs a font of the project (none is bundled); one PDF of many records; a `.tsx` template needs a build step first. ADR 0065 stays Proposed
- [x] `webhooks` plugin with signed, retried deliveries (WH-01 to WH-03). `@bieberkit/plugin-webhooks`, ADR 0062, `docs/modules/webhooks.md`, and a change of the queue: an event may have several jobs and `*` is every event (Q-06). Evidence: `plugins/webhooks/src/index.test.ts` on SQLite, PostgreSQL and MySQL against a real receiver, `services/signature.test.ts`, `services/patterns.test.ts`, `admin/messages.test.ts`; `packages/queue/src/subscriptions.test.ts` and the queue contract suite on the three drivers. Not tested: a receiver on the internet and over TLS; the endpoint that never answers does not hold the other deliveries (rests on the queue running each delivery as its own job); the screen in a browser (no e2e case) and the size of the admin; the translations of vi and zh were written by the agent and need a reader. Not done: an endpoint that turns itself off after many dead deliveries, pruning the log, several secrets during a rotation. ADR 0062 stays Proposed
- [x] `privacy` plugin: consent, data subject requests, retention, redacted audit, PII inventory in `check` (PDP-01 to PDP-06). ADR 0064, `docs/modules/privacy.md`. PDP-06 changed: the audit keeps `[redacted]`, with no per-person key. Evidence: `packages/cli/src/check/privacy.test.ts` (the inventory and `BK_PII_NO_RETENTION`), `packages/testing/src/pii-audit.dialects.test.ts` (one read row for each request and entity), `anonymize.dialects.test.ts`, `data/src/schema/retention.test.ts`, `plugins/privacy/src/retention.test.ts` and `requests.test.ts` on SQLite, PostgreSQL and MySQL, and `admin/lib/read.test.ts`, `admin/messages.test.ts`. Not tested: the screen in a browser (no e2e case) and the size of the admin; the translations of vi and zh were written by the agent and need a reader; a million rows in the retention job; a soft-deleted row is not reached by the job or by a deletion; `privacy.Consent` has no subject field, so an access request lists it as left out. Not done: consent withdrawal that starts a deletion request, an alert before a request is overdue, a subject field of more than one value. ADR 0064 stays Proposed
- [x] `custom-fields` plugin (MOD-10, CF-01 to CF-07). `@bieberkit/plugin-custom-fields`, ADR 0066, `docs/modules/custom-fields.md`: an entity opts in with `customFields({ entity })` under `extends`, the values are one JSON object in an extension table that is checked on every write against the definitions of the tenant (a problem at `body.customFields.<key>`), the route `GET /api/v1/custom-fields/:entity/records` filters by equality, an archived definition keeps its values and the job `custom-fields.purge` removes them in batches of 200. The screen `/custom-fields` and the control of the widget `custom-fields` are in the admin; `@bieberkit/admin-antd` gives a control the `entity` of its form. Evidence: `plugins/custom-fields/src/index.test.ts` on SQLite, PostgreSQL and MySQL (including the equality on a JSON key on the three dialects, the purge in batches and the width of a filter), `services/extension.test.ts`, and `admin/messages.test.ts` and `admin/lib/rules.test.ts`. Not tested: the screen and the control in a browser (no e2e case; `FieldProps.entity` is checked by the types only); the translations of vi and zh were written by the agent and need a reader. Known limits: a create that leaves `customFields` out is not asked for its required keys (the check runs on a field that is sent); a `null` for a key that is not required is stored as `null`; the entity list route does not filter or sort by a custom field. ADR 0066 stays Proposed
- [x] Mail templates in en, vi, zh with block rendering (M-02). Evidence: `mail/src/adapters/react-email/template.test.ts` (three languages, the fallback to en, escaping, one-line subject, block HTML), the M-02 and CNT-05 cases of `server/src/auth-mail.test.ts` (the five account mails in each language, a script block and a `javascript:` link refused). Not tested: a mail opened in a real client (Gmail, Outlook, Apple Mail), and the translations were written by the agent and need a reader of vi and zh. The language of a person is not read (no profile field, ADR 0060). ADR 0060 stays Proposed

### M2.5 Template plugins

- [x] `cms`: pages and posts, categories, tags, menus, SEO, theme and redirects, with the seeded home page, sample post and main menu. Pulled into M2.3. See ADR 0057.
- [ ] `crm`: contacts, companies, deals, pipelines, activities, tasks, imports, with the default pipeline
- [ ] `saas`: tenants, teams, invitations, plans, subscriptions, api-keys, usage, payment driver contract and manual-invoice driver, with demo tenant and plans
- [ ] `template.ts` for each template; adding one needs no scaffolder change (§12). The bundled index contains `blank` and `cms`.
- [ ] One Playwright flow per template (§21). The CMS flow follows the seeded menu to the sample article and verifies the rendered theme and metadata.

### M2.6 Registry

- [x] `registry/` with dashboards, approval forms, import wizard, shadcn/ui site components, module recipes (UI-09, SITE-08). Done (ADR 0067, `docs/modules/registry.md`): three admin blocks, the module `approvals`, and the site components on Base UI with Tailwind CSS 4
- [x] `bieberkit add` installs registry blocks as owned source with the BieberKit header kept (§23.7). Done (REG-01 to REG-08): `bieberkit add <app>/<name>`, `--list`, `--dry-run`, `--overwrite`

### M2.7 Dialect matrix

- [x] Full suite, generated permission and tenant tests green on PostgreSQL for every first-party plugin. `BK_TEST_DIALECT=postgres` runs every test app on it, `describeEntityPermissions` generates the permission matrix, and `tools/plugin-permissions-coverage.test.ts` fails when a plugin with a generated API lacks it (TST-04); the other plugins have hand-written routes, covered by their own tests and by `tools/tenant-isolation.test.ts`
- [x] Same on MySQL 8.4 (`BK_TEST_DIALECT=mysql`, 7607 tests passed on 8.4.7)
- [x] Same on SQLite (no load tests). `pnpm test:matrix` runs the three in turn and refuses to skip one
- [x] Upgrade tests on `examples/` apps for each template (§21). `examples/blank` and `examples/cms` pin 0.5.0, and `tools/upgrade-examples.test.ts` upgrades a copy of each with `bieberkit upgrade` (UPG-01 to UPG-04); it fails for a template without a sample app, so `crm` and `saas` (M2.5) cannot ship without theirs. The sample apps stand for the previous minor only: the previous major comes with 1.0, and no codemod exists yet because no release has broken a project

### Phase 2 gate **[M]**

- [ ] **[M]** All three dialects green

---

## Phase 3. Hardening and 1.0

Goal: security review, documentation and upgrade path. No estimate until Phase 2 ends.

### M3.1 Security

- [x] **[M]** Review against §17 and OWASP ASVS 5.0 Level 2; findings fixed or recorded. The author's evidence map is in `docs/audits/2026-12-22-security-review-pack.md`. An agent's review at the maintainer's request is in `docs/audits/2026-12-22-security-review.md` (findings fixed, recorded or refused). Ticked by the maintainer after reading it. The review is the agent's own, not an independent person's. Still open for a person: ASVS 5.0 requirement by requirement, the strength of SEC-08, and file handling (no requirement in §17)
- [x] **[M]** Independent review of tenant isolation, authorization and release pipeline. Questions for the reviewer: section 4 of `docs/audits/2026-12-22-security-review-pack.md`. An agent's review at the maintainer's request is in `docs/audits/2026-12-22-security-review.md` (sections 2 and 4). Ticked by the maintainer after reading it and checking the host settings of its section 4 (ruleset on `v*`, environment `release`, trusted publishing, code owner review). The reviewer was the agent that wrote most of the code, so it is not independent in the sense of the item; the maintainer accepted it. Fixed since: SEC-12 in the checker, the tag suffix `latest`, the hash of the checksum file (A5, C1, C2). Fixed as well: a rule against a raw `fetch` (A3), a warning for raw SQL with no `tenant_id` (B8), a test that every tenant plugin is called as another tenant (B4), SEC-23 for files (A4). Open: the browser download in the build job (C3, accepted), and what only a person can review (ASVS requirement by requirement, SEC-08)
- [x] Supply-chain audit of dependency list, licenses and ADR lines for each runtime dependency (P9). [docs/audits/2026-12-22-supply-chain.md](audits/2026-12-22-supply-chain.md): 42 direct dependencies and 409 packages in the tree, all with licenses that Apache-2.0 takes and no advisory in a published package; `pnpm check` keeps it so (SEC-22). Two findings wait for the maintainer, the font in `dependencies` against ADR 0039 and the registry blocks
- [ ] `SECURITY.md` process exercised once with a test report (SEC-20). Half done: [docs/security-response.md](security-response.md) is the runbook, and a tabletop with a synthetic report found three gaps that it closed and three that are the maintainer's. Open: a test report through the real channel, which needs private reporting switched on and a second account

### M3.2 Performance

- [ ] k6 runs on release candidates and fails on a regression above 10% (PERF-08). `pnpm bench:compare baseline.json current.json` is the check and is tested; open: the baseline of a reference runner and the job of the release workflow (the maintainer's file)
- [ ] All §18.1 targets met on the reference setup

### M3.3 Developer experience for agents and humans

- [x] `@bieberkit/mcp` and `bieberkit mcp`: localhost only, off in production (AI-04, §22.1). MCP-01 to MCP-05, [docs/modules/mcp.md](modules/mcp.md): JSON-RPC over stdio and over HTTP on the machine itself, nine read-only tools, `BK_MCP_PRODUCTION` in production
- [x] Shipped skills (§22.1, AI-07): 14 skills, each with a `references/` folder and compiled examples, mirrored to `.claude/skills/` (ADR 0070). The first five were `bieberkit-add-entity`, `bieberkit-add-module`, `bieberkit-add-workflow`, `bieberkit-write-tests`, `bieberkit-upgrade`. Written in `skills/`, bundled in `create-bieberkit` and copied into `.agents/skills/` of each new project
- [x] Bundled docs in each package and `llms.txt`, matching the installed version (§22.1). `pnpm docs:bundle` (part of `pnpm build`) writes `docs/` in each package, stamped with its version, and `docs/llms.txt` in core; `tools/bundle-docs.test.ts` fails for a doc that no package carries (AI-05)
- [x] Short hand-written `AGENTS.md` and one-line `CLAUDE.md` in generated projects (AI-01). The scaffolder writes a fixed text, under 70 lines, that points at the bundled docs and the skills; a test in `create.test.ts` keeps it short and `CLAUDE.md` to `@AGENTS.md`
- [x] User documentation site on the chosen generator (§26). `docs-site/` (Starlight, ADR 0006) is made from `docs/` by `pnpm docs:site`: 117 pages, search and `llms.txt`, and `tools/docs-site.test.ts` checks the links. Hosting on Cloudflare Pages and the domain are the maintainer's, and the versions and the translations wait (`docs-site/README.md`)

### M3.4 Deployment and upgrades

- [ ] `bieberkit deploy:helm` chart with probes, preStop, migrate job, autoscaling (§19.2)
- [ ] `bieberkit docker:init`
- [ ] `bieberkit upgrade` moves all `@bieberkit/*` to one version and runs codemods, tested on `examples/` from the previous minor and major (P11, §24.2). The command, the codemod mechanism and the test on the previous minor came with M2.7; open: the previous major, and the codemods that the first breaking release brings
- [ ] Deployment guide with recovery figures and bucket versioning notes (DEP-08, DEP-10)

### M3.5 Release 1.0

- [ ] Release candidates pass upgrade, load, accessibility and Lighthouse checks
- [ ] Changelog generated from changesets
- [ ] **[M]** Publish 1.0 through the trusted publishing workflow

### Phase 3 gate **[M]**

- [ ] **[M]** 1.0 released

---

## Parking lot

Not scheduled. Items move into a phase only after a spec change.

- GraphQL plugin, other admin adapters (shadcn/ui, MUI), schema-per-tenant (§1.3, §9.4), pg_trgm search driver (§15.7), other site renderers as headless clients (SITE-07)
