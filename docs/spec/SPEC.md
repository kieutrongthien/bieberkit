<!--
  BieberKit

  @file        docs/spec/SPEC.md
  @description The BieberKit specification: design, requirements and roadmap. Its versions are in the document history.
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

# BieberKit specification

> Exported from the BieberKit specification doc, version 0.8 (revision 134), on 2026-11-22. From now on this file is the copy agents read. Change it through pull requests together with the code or ADR that needs the change.

Nov 21, 2026 · @Bieber Kieu

## 1. Overview

BieberKit is an open-source TypeScript framework for management-style web apps and APIs. It is licensed under Apache 2.0. One command creates a production-ready project with API, admin UI, auth, permissions, queue, cache and storage already wired. Features come from plugins, and starter templates are presets of plugins.

| Item | Value |
| --- | --- |
| Project name | BieberKit |
| Scaffolder | `create-bieberkit` (run as `pnpm create bieberkit`) |
| Project CLI | `bieberkit` |
| npm scope | `@bieberkit/*` (to be reserved before the first release) |
| License | Apache License 2.0 |
| Author and maintainer | Bieber Kieu (kieutrongthien@gmail.com) |
| Runtime | Node.js 26 LTS by default, Node.js 24.12 or later supported |
| Language | TypeScript, erasable syntax only |
| Package manager | pnpm |
| Status | Draft specification, before implementation |

### 1.1 Problem

Every new back-office, CMS or CRM project rebuilds the same parts: login, roles, CRUD screens, uploads, background jobs, settings and audit logs. Requirements differ per project, but most of this work repeats. Earlier stacks (Laravel with Bootstrap or Vue, then Nuxt and Next) still required both backend and frontend to be assembled by hand each time.

### 1.2 Goals

- **G1** Create a working project (API, admin UI, auth, seeded admin user) with one command.
- **G2** Define an entity once and derive the database schema, validation, REST API, OpenAPI, permissions, admin screens and typed client from it.
- **G3** Compose features from plugins. A template is a preset list of plugins.
- **G4** Ship production-ready defaults for security, observability, graceful shutdown and Docker packaging.
- **G5** Scale horizontally with stateless processes and separate web, worker and scheduler roles.
- **G6** Run the same application code on PostgreSQL, MySQL and SQLite.
- **G7** Make correct usage easy for AI coding agents.
- **G8** Stay sustainable for a single maintainer through a small core, automated releases and automated upgrades.
- **G9** Server-render public sites so search engines and social previews receive full HTML, with SEO handled by the framework.

### 1.3 Non-goals

- Edge or serverless runtimes as a primary target.
- React Server Components anywhere, and server-side rendering for the admin UI. Public sites are server-rendered (section 16.2).
- GraphQL in core (possible as a plugin later).
- MongoDB or other non-relational primary stores.
- A visual low-code builder.
- Bun or Deno support in version 1.

### 1.4 Terminology

| Term | Meaning |
| --- | --- |
| Core | The `@bieberkit/*` runtime packages every project depends on |
| Module | A unit of application code that owns its entities, services, routes and jobs |
| Plugin | A distributable module with a manifest, installed with `bieberkit add` |
| Template | A preset of plugins, configuration and seed data used by the scaffolder |
| Entity | A data model declared with `defineEntity` |
| Process role | One of `web`, `worker`, `scheduler` or `migrate`, all served by the same image |
| Driver | An interchangeable backend for a service contract (queue, cache, storage, mail) |

### 1.5 Requirement keywords

MUST, MUST NOT, SHOULD, SHOULD NOT and MAY are used as defined in RFC 2119. Requirements carry IDs (for example SEC-04) so issues and pull requests can reference them.

## 2. Design principles

These principles settle disagreements during design and review. When two of them conflict, security (P5) wins.

1. **P1 One way to do each thing.** Adding an entity always uses `defineEntity`, adding a module always uses `defineModule`. Humans and AI agents both copy patterns, so the framework offers one pattern per task.
2. **P2 Define once, derive the rest.** Entity metadata is the single source for schema, validation, API, OpenAPI, permissions, admin screens and test factories.
3. **P3 Types carry the rules.** Mistakes SHOULD fail at type check, not at runtime. Code is erasable TypeScript: no enums, no decorators, no parameter properties, no runtime namespaces.
4. **P4 Small core, everything else is a plugin.** Core holds only what every project needs. Business features live in plugins.
5. **P5 Secure by default.** Insecure behavior requires an explicit, documented opt-out that `bieberkit check` reports.
6. **P6 Stateless processes.** No process keeps sessions, files or locks in local memory or disk in production.
7. **P7 Explicit boundaries.** Modules talk through events, declared entity extensions and published services. They never import each other's internals or query each other's tables.
8. **P8 Validated configuration.** All configuration comes from environment variables that are validated against a schema at boot.
9. **P9 Few, maintained dependencies.** Each third-party dependency needs a recorded reason, an active maintainer and a compatible license.
10. **P10 AI-legible.** Predictable structure, errors that state the fix, machine-readable CLI output and version-matched docs inside the package.
11. **P11 Upgradable.** Every breaking change ships a codemod run by `bieberkit upgrade`.

12. **P12 Contracts where swapping is real.** Swappable infrastructure sits behind BieberKit contracts with drivers: queue, cache, storage, mail, search, error reporting, CDN purge and payment. Project code imports foundation libraries only through `@bieberkit/*`. These re-exports keep versions aligned. Fastify, MikroORM, Standard Schema with Zod, React with TanStack and Ant Design are committed foundations rather than wrapped, so replacing one of them is a major release, not a driver swap.

## 3. Technology baseline

The baseline below is fixed for version 1. Changing any row requires an ADR (architecture decision record).

| Layer | Choice | Notes |
| --- | --- | --- |
| Runtime | Node.js 26 LTS by default, 24.12 or later supported | Minimum 24.12, the first release with stable type stripping. Maintenance LTS since 2026-10-20, end of life 2028-04-30. Docker images and CI default to Node.js 26 LTS (Active LTS since 2026-10-28, end of life 2029-04-30) from Phase 1. Node.js 24 stays in the CI matrix until its end of life. |
| Language | TypeScript 7 for type checking | TypeScript 6 is kept only for tools that still need the JavaScript compiler API. |
| Compiler options | `strict`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `module: nodenext`, `target: esnext` | Lets Node.js run sources directly through type stripping in development. Relative imports keep their .ts extension, and published packages ship compiled JavaScript because Node.js does not strip types inside node\_modules. |
| Package manager | pnpm 12 with workspaces | Only pnpm is supported, for both the framework and generated projects. |
| Task runner | Turborepo 2 | Cached builds and tests across workspace packages. |
| HTTP server | Fastify 5 | Plugin encapsulation, response schemas that whitelist fields (API-01), throughput close to raw node:http in the fastify/benchmarks suite. |
| Validation | BieberKit field DSL compiled to JSON Schema and Zod 4 Mini. Zod 4 through Standard Schema for custom routes | Ajv validators and fast-json-stringify serializers are generated from JSON Schema at build as standalone modules (SCH-06). Formats come from ajv-formats. Design in ADR 0009, section 10.6. |
| ORM | MikroORM 7.2, pinned exactly, with `defineEntity` | One entity definition for PostgreSQL, MySQL and SQLite. No decorators. Rules and spike results in ADR 0008. |
| Databases | PostgreSQL 15+, MySQL 8.4 LTS+, SQLite 3 | Support tiers in section 9. |
| Authentication | Better Auth 1.7 (1.7.16 or later), pinned exactly | Sessions, MFA, passkeys, OAuth, organizations. Runs on MikroORM's Kysely (ADR 0012). |
| Authorization | CASL | Action, subject, field and condition rules per request. Own condition translator (ADR 0013). |
| Queue | BullMQ 6 on Valkey or Redis, pinned exactly, plus a built-in database driver | Section 15 and ADR 0010. BullMQ's PostgreSQL backend is not used. |
| Cache | BentoCache: memory first level, Valkey second level, tags, stampede protection, grace periods | Section 15. |
| File storage | FlyDrive | Local disk, S3, R2, GCS and S3-compatible stores. |
| Logging and telemetry | pino, OpenTelemetry | Section 20. |
| Admin UI | React 19.2 (19.2.4 or later), Vite 8, TanStack Router and Query, Ant Design 6 | Single-page app, no server components. Ant Design is the default UI adapter (UI-10). |
| API client | OpenAPI 3.1 and Orval | Typed client and TanStack Query hooks generated per project. |
| Testing | Vitest 4, Testcontainers, Playwright, k6 | Section 21. |
| Container | Docker, Docker Hardened Images `node:26` | Section 19. |
| Public site | TanStack Start 1.x on Node.js through Nitro | Server-side rendering for SEO. Shares React, TanStack Router and Query with the admin UI. Section 16.2. |
| Site styling | Tailwind CSS 4, shadcn/ui on Base UI | Copied in from the registry and owned by the project. |
| Content editor | Tiptap 3 | Chosen in ADR 0004. Content stored as block JSON, so the engine can be replaced. Section 16.5. |
| Lint and type check | Oxlint with type-aware rules (tsgolint on TypeScript 7) | One pass runs lint rules and TypeScript diagnostics on the same program. BieberKit rules ship as an Oxlint plugin used by bieberkit check. |
| Formatting | Oxfmt | Same Oxc toolchain as Oxlint, Rolldown and Vite. Pinned to an exact version. The Biome formatter is the fallback (ADR 0002). |
| Docs site | Starlight (Astro) on Cloudflare Pages | ADR 0006. Static output, so the host can change. Built from `docs/`, with `llms.txt` and per-version docs. Section 22.1. |
| Package build | tsdown, pinned (pre-1.0) | ESM-only packages with exports maps. isolatedDeclarations for fast .d.ts output. publint and attw check every package in CI, with `attw --profile esm-only`. |
| Workflow checks | actionlint, zizmor and `tools/check-workflows.ts` | Run in `pnpm check` for SEC-13, SEC-15, SEC-16 and SEC-21 (ADR 0014). |

Dependency policy:

- Exact versions are pinned in `pnpm-lock.yaml`, and CI installs with `--frozen-lockfile`.
- Renovate opens update pull requests no sooner than 7 days after a release is published.
- Every dependency MUST use a license compatible with Apache 2.0 (MIT, BSD, ISC, Apache 2.0). Copyleft and source-available licenses are not allowed in core. A driver library that a project installs itself, declared as an optional peer, is not part of core, and its license is the project's to accept (ADR 0043).

## 4. Repository layout

The framework lives in one pnpm monorepo. Every package is published under `@bieberkit/*` on one shared version number.

### 4.1 Framework repository

```text
bieberkit/
├── packages/
│   ├── core/        @bieberkit/core      kernel, container, config, lifecycle, events
│   ├── http/        @bieberkit/http      Fastify integration, routing, OpenAPI
│   ├── data/        @bieberkit/data      defineEntity, MikroORM integration, migrations
│   ├── auth/        @bieberkit/auth      Better Auth and CASL integration
│   ├── queue/       @bieberkit/queue     queue contract and drivers
│   ├── cache/       @bieberkit/cache     cache contract, locks, tags
│   ├── storage/     @bieberkit/storage   storage contract on FlyDrive
│   ├── mail/        @bieberkit/mail      mail contract and drivers
│   ├── search/      @bieberkit/search    search contract and database driver
│   ├── workflows/   @bieberkit/workflows  persistent workflows with retry, compensation and waits (ADR 0063)
│   ├── log/         @bieberkit/log       logger contract and pino adapter
│   ├── transfer/    @bieberkit/transfer  import and export with the rules of the API (ADR 0045)
│   ├── documents/   @bieberkit/documents  printable documents rendered to PDF in the worker (ADR 0065)
│   ├── admin-core/  @bieberkit/admin-core  headless admin: metadata, routing, state
│   ├── admin-antd/  @bieberkit/admin-antd  default UI adapter on Ant Design
│   ├── tokens/      @bieberkit/tokens    design tokens to Ant Design and CSS variables
│   ├── content/     @bieberkit/content   block content schema and renderers
│   ├── site-kit/    @bieberkit/site-kit  SEO head, sitemap, preview, cache helpers for the site
│   ├── testing/     @bieberkit/testing   test app, factories, actingAs helpers
│   ├── server/      @bieberkit/server    boot of the process roles (ADR 0024)
│   ├── mcp/         @bieberkit/mcp       MCP server for AI agents
│   ├── cli/         bieberkit            project CLI
│   └── create/      create-bieberkit     scaffolder
├── plugins/         @bieberkit/plugin-*  first-party plugins (section 12)
├── templates/       blank, cms, crm, saas
├── registry/        copy-in UI blocks and module recipes
├── skills/          Agent Skills shipped to projects
├── docs/            documentation source, bundled into packages at build
├── examples/        sample apps used by upgrade and compatibility tests
├── tools/           header checker, codemods, release scripts
├── LICENSE  NOTICE  README.md  CONTRIBUTING.md  SECURITY.md
├── CODE_OF_CONDUCT.md  AGENTS.md  CLAUDE.md
└── pnpm-workspace.yaml  turbo.json  tsconfig.base.json
```

### 4.2 Generated project

```text
example-project/
├── apps/
│   ├── server/              API, workers, scheduler (one codebase, many roles)
│   │   └── src/
│   │       ├── modules/     the project's own modules
│   │       └── main.ts      entry point, selects the process role
│   ├── admin/               admin SPA (React, Vite)
│   └── site/                public site with SSR (TanStack Start), optional
├── packages/
│   └── client/              generated typed API client
├── migrations/              generated per project dialect
├── bieberkit.config.ts      plugins, project metadata, feature flags
├── .env  .env.example
├── Dockerfile  compose.yaml  compose.prod.yaml
├── AGENTS.md  CLAUDE.md  .agents/skills/
└── pnpm-workspace.yaml
```

Rules:

- Plugins are dependencies in `package.json`, never copied into the project. They upgrade with the framework.
- Registry blocks are copied into the project and owned by it after installation.
- `apps/server` is the only process codebase. The role is chosen at start (section 7).

### 4.3 Package layers

Framework packages form four layers, and imports only point downward. The contracts layer is the stable seam: everything above it is BieberKit's own API, and swappable infrastructure sits beside it as driver adapters. Foundation libraries are re-exported, not wrapped.

Layers, top to bottom. Imports point downward only.

| Layer | Packages | Notes |
| --- | --- | --- |
| Tools | `bieberkit` (cli), `create-bieberkit`, `@bieberkit/mcp` | Act on the project, never imported by it |
| Your project and plugins | | Use foundation libraries through `@bieberkit/*` re-exports |
| Product | admin-core, admin-antd, site-kit, tokens, content, testing, server | |
| Contracts | http, data, auth, queue, cache, storage, mail, search, log | Driver adapters sit behind them: BullMQ, BentoCache, FlyDrive, mail, search, error reporting, CDN purge |
| Foundation | `@bieberkit/core` | Kernel, container, config, errors, events, plugin resolver |

Project code and plugins see only BieberKit packages. Tools act on the project but are never imported by it.

- **PKG-01** A package imports only packages in its own layer or below. `bieberkit check` enforces this in the framework repository.
- **PKG-02** Each contract package exports its interface and its default adapter under a subpath, for example `@bieberkit/cache` and `@bieberkit/cache/bentocache`, so a new adapter never touches callers.
- **PKG-03** Swappable infrastructure libraries (BullMQ, BentoCache, FlyDrive, mail transports, search engines) are imported only inside driver adapters. Foundation libraries are re-exported by BieberKit packages so versions stay aligned (P12).
- **PKG-04** `@bieberkit/core` has no runtime dependency besides Node.js built-ins.

## 5. CLI specification

Two binaries exist. `create-bieberkit` creates projects, and `bieberkit` runs inside a project from its local dependencies. No global install is required.

### 5.1 Creating a project

```bash
pnpm create bieberkit@latest example-project
```

`bieberkit create example-project` is an alias that calls the same scaffolder.

| Flag | Values | Default | Purpose |
| --- | --- | --- | --- |
| `--db` | `postgres`, `mysql`, `sqlite` | asked, `sqlite` with `--yes` | Database dialect |
| `--template` | `blank`, `cms`, `crm`, `saas` | asked, `blank` with `--yes` | Starter template |
| `--plugins` | comma-separated plugin names | none | Extra plugins on top of the template |
| `--admin` / `--no-admin` | flag | `--admin` | Include the admin SPA |
| `--author` | `"Name <email>"` | from git config | Author written into project file headers |
| `--install` / `--no-install` | flag | `--install` | Run `pnpm install` |
| `--git` / `--no-git` | flag | `--git` | Initialize a git repository |
| `--yes` | flag | off | Accept defaults, never prompt |
| `--json` | flag | off | Print a machine-readable result |
| --site / --no-site | flag | --site for cms, otherwise --no-site | Include the server-rendered public site app |
| `--license` | an SPDX identifier or `UNLICENSED` | `UNLICENSED` | License written into `bieberkit.config.ts`, file headers and the `LICENSE` file (ADR 0007) |

A person at the terminal is asked for every choice that no flag gave, the name included, with arrow keys, then sees a summary and confirms it before anything is written (ADR 0029). A cancel writes nothing (`BK_CANCELLED`). Every prompt MUST have an equivalent flag, so CI and AI agents can run the scaffolder without interaction. With nobody to ask and no `--yes`, the command lists every flag that is missing (`BK_CREATE_CHOICE_NEEDED`, exit code 2), so that an agent repairs its command in one go.

### 5.2 Project commands

| Command | Purpose |
| --- | --- |
| `bieberkit dev` | Start local services from `compose.yaml`, then the server in watch mode with web, worker and scheduler in one process, plus the admin and site dev servers |
| `bieberkit build` | Type check, build server, admin and site, generate OpenAPI and the client |
| `bieberkit start <role>` | Start `web`, `worker`, `scheduler` or `migrate` from the built output |
| `bieberkit migrate:make [name]` | Generate a migration from entity changes for the project dialect |
| `bieberkit migrate` | Apply pending plugin steps and migrations under a lock (`--status`, `--rollback`, `--allow-destructive`) |
| `bieberkit db:seed` | Run seeders |
| `bieberkit backup:verify` | Restore the newest backup into a throwaway database and check that nothing is left to migrate (DEP-09) |
| `bieberkit audit:prune --before <date> [--yes]` | Count the audit entries before a date and, with `--yes`, delete them on `MIGRATE_DATABASE_URL`, except those under a legal hold, whose number it prints (AUD-06, AUD-09) |
| `bieberkit make:entity`, `make:module`, `make:plugin`, `make:job` | Generate code from the official recipes. `make:plugin <name>` makes a plugin with its backend and its admin part, wired into the project when it runs in one (UI-38): a package (a `bieberkit-plugin-<name>` or `@scope/bieberkit-plugin-<name>` name, PLG-05) with one entity, its permissions, a test and its static manifest, so that `bieberkit build --check` passes at once; it needs no application |
| `bieberkit add <plugin>` / `remove <plugin>` | Install or uninstall a plugin and update config, env schema and migrations. `add <app>/<name>` copies a block of the registry into the project as owned source (REG-03, section 16.8); `add --list` prints the blocks |
| `bieberkit plugins` | List installed plugins in boot order, with versions, the graph (what each requires, with the range, and what requires it) and what each owns (tables, routes); `--json` gives the same graph with its edges |
| `bieberkit env:check` | Validate the current environment against the merged schema |
| `bieberkit env:example` | Regenerate `.env.example` |
| `bieberkit check [rule]` | Run framework rules: headers, env-access, boundaries, orm, sql, transactions, migrations, routes, generated, plugin-steps, plugin-tables, scoped-permissions, layout, shadow-writes. `// bieberkit-ignore BK_CODE: reason` lets one violation through |
| `bieberkit doctor` | Check connectivity to database, Valkey or Redis, storage and mail |
| `bieberkit routes` | Print routes with their permissions |
| `bieberkit openapi` / `client:generate` | Emit `openapi.json` / regenerate the typed client |
| `bieberkit generate` | Write everything that is generated (`.bieberkit/` and `packages/client`). `--check` writes nothing and exits with 3 when a file is stale |
| `bieberkit test` | Run tests through Vitest with framework presets |
| `bieberkit upgrade [--to <version>] [--dry-run] [--no-install]` | Move all `@bieberkit/*` packages to one version and run the codemods of the releases in between (UPG-01 to UPG-04) |
| `bieberkit mcp` | Start the MCP server for AI agents (development only) |
| `bieberkit docker:init` / `deploy:helm` | Regenerate Docker files / generate a Helm chart |

### 5.3 Output and exit codes

- Human-readable output by default. `--json` prints one JSON document on stdout and logs on stderr. The help groups the commands by what they are for and wraps to the width of the terminal. Colour is used only when stdout and stderr are terminals that have it (`NO_COLOR` and `FORCE_COLOR` are followed), never under `--json`, and the words are the same with and without it.
- Every error has a stable code (for example `BK_ENV_MISSING`), a one-line cause, the fix, and a docs link.
- Exit codes: `0` success, `1` failure, `2` usage error, `3` check violations found.
- The CLI sends no telemetry.

### 5.4 Generated files

| Path | Content | Committed |
| --- | --- | --- |
| `.bieberkit/types/` | Entity, client and permission types (SCH-04) | No |
| `.bieberkit/schemas/` | JSON Schema and Zod Mini output (section 10.6) | No |
| `.bieberkit/meta/` | Resolved plugin graph and metadata snapshot | No |
| `packages/client/` | Typed API client and query hooks (API-07) | Yes |
| `migrations/` | Migrations for the project dialect (section 9.3) | Yes |
| `.env.example` | Generated from the env schema (CFG-06) | Yes |

- **GEN-01** Generated files carry a `@generated` header and are never edited by hand. `bieberkit check` fails when a committed generated file is stale.
- **GEN-02** `bieberkit dev` regenerates on change. `bieberkit build` regenerates from scratch, so CI never depends on a developer's local state.
- **GEN-03** Generators are deterministic: the same input gives byte-identical output, so diffs only show real changes.

## 6. Project creation flow

The scaffolder resolves every choice into a valid plugin graph before it writes a single file. A failed check leaves the target directory untouched.

1. **Name.** Ask for it when it is missing. Validate it as an npm package name and check that the target directory is empty, at the prompt, so that a wrong name is typed again.
2. **Database.** Ask for `postgres`, `mysql` or `sqlite`. Choosing `sqlite` with the `saas` template prints a warning that SQLite is meant for development and single-server deployments.
3. **Template.** Ask for `blank`, `cms`, `crm` or `saas`, among those that ship. With one template the question is not asked.
4. **Extra plugins.** Offer only plugins that support the chosen dialect and do not conflict with the template. With none to offer the question is not asked. Then ask for the admin, the license, the install and git, show a summary of every choice, and write nothing until the person confirms it.
5. **Resolve.** Build the plugin dependency graph, sort it topologically, and stop on a missing dependency, a cycle, a version mismatch, or two plugins claiming the same table, route, permission or env key.
6. **Write files.** Copy the template, render `bieberkit.config.ts`, and write file headers with the project author (section 23).
7. **Environment.** Merge the env schemas of core and all plugins, then write `.env` with development defaults and freshly generated secrets, plus `.env.example` without secrets.
8. **Install.** Run `pnpm install` with the supply-chain settings from section 17.
9. **Services.** Generate `compose.yaml` with the chosen database and Valkey, so `bieberkit dev` can start them.
10. **Database setup.** On the first `bieberkit dev`, generate the initial migration, apply it, and seed one administrator account with credentials asked for interactively or printed once.
11. **Git.** Initialize a repository and create the first commit.
12. **Next steps.** Print the commands to run next and the URLs of the API, the admin UI and the docs. When step 8 did not install, or the `bieberkit generate` that follows it did not run or failed, the commands include `pnpm install` and `pnpm exec bieberkit generate`, so that a new project passes `bieberkit check` (GEN-01). A person sees steps 6, 8 and 11 under a spinner, and the output of a step only when it fails.

Development defaults written to `.env`:

| Setting | Development default | Typical production value |
| --- | --- | --- |
| `QUEUE_DRIVER` | `sync` | `redis` |
| `CACHE_DRIVER` | `file` | `redis` |
| `STORAGE_DISK` | `local` | `s3` |
| `MAIL_DRIVER` | `log` | `smtp` |

## 7. Core runtime architecture

Every process starts from the same entry point and the same kernel. Only the role chosen at start decides what runs after boot.

One kernel boots every process role from the same code:

1. `main.ts` reads the role from argv.
2. Kernel: config (validated env), container (services by name), plugin resolver (graph, collisions), lifecycle (boot, ready, stop).
3. Modules and plugins: entities, routes, jobs, events, workflows.
4. Service contracts: data, HTTP, auth, queue, cache, storage, mail.
5. Role: `web` (Fastify, admin assets), `worker` (queues and outbox), `scheduler` (cron under a lock) or `migrate` (migrate, then exit).

The kernel validates config, resolves plugins and fills the container before any module code runs. Each role then starts only the part it needs.

### 7.1 Process roles

| Role | Starts | Scales by | Replicas |
| --- | --- | --- | --- |
| `web` | Fastify server, admin static assets, health endpoints | CPU and p95 latency | 2 or more in production |
| `worker` | Queue consumers, outbox dispatcher | Queue depth | 1 or more, per queue group |
| `scheduler` | Schedule ticks under a distributed lock | Does not scale | Exactly 1 |
| `migrate` | Pending migrations, then exits | Once per deploy | 1 job |

### 7.2 Boot sequence

1. Read the static plugin manifests and resolve the plugin graph (section 11.2, PLG-07).
2. Load and validate configuration against the env schema merged from core and the resolved plugins. Exit on error.
3. Register services in the container.
4. Boot modules and plugins in dependency order: entities, routes, jobs, events, admin metadata.
5. Connect to the database, Valkey or Redis, and storage, with bounded retries.
6. Start the role and report ready on `/health/ready`.
7. On SIGTERM, run the shutdown sequence in section 19.4.

### 7.3 Container

- Services are registered as factories with a scope: `singleton`, `request` or `transient`.
- The request scope holds the ORM context, current user, tenant and CASL ability.
- Resolution is by name with inferred types, for example `ctx.services.pipeline`. No decorators and no reflection metadata.
- Circular dependencies and missing services fail at boot, not at first use.

### 7.4 Module structure and layering

Every module, in a project or a plugin, has the same shape, so humans and agents always know where code goes.

```text
modules/crm/
├── module.ts        defineModule: the only public entry point
├── entities/        defineEntity files, one per entity
├── services/        business logic, transactions, published service API
├── routes/          custom HTTP routes (entity routes are generated)
├── actions/         entity actions and transition handlers
├── jobs/            defineJob files
├── events/          event names, payload schemas and subscribers
├── workflows/       multi-step workflows with compensations
├── settings/        defineSetting files
└── admin/           the admin part of a plugin: index.ts, pages/, tabs/, fields/, components/, lib/, messages/
```

- **MOD-19** A file is in the folder of its kind, and the root of a module or of the source of a plugin holds its entry only. A folder is made when it has a file, and a test lies next to what it tests. `bieberkit check layout` warns about a file that is out of place (`docs/modules/file-layout.md`).
- **MOD-15** Dependencies point one way: routes, actions, jobs and subscribers call services. Services use the data layer. Nothing below calls upward.
- **MOD-16** Only services open transactions. A request handler never writes to the database directly, so business rules have one home and can be reused by jobs and the CLI.
- **MOD-17** Errors are thrown as `BkError` subclasses with a stable code, an HTTP status and a safe message. The HTTP layer maps them to RFC 9457 problems, and jobs map them to retry or fail decisions. Unknown errors become 500 and are reported (OBS-06).

### 7.5 Write path

A write commits exactly once, in one transaction that also records the audit entry and the outbox rows. Everything that talks to the outside world runs after the commit, so a failed side effect never corrupts data and a rolled-back write never sends an email.

Writes commit once, and every side effect runs after the commit.

- In the request: HTTP request (pipeline stages 1 to 8), then service (business rules), then transaction (data, audit, outbox), then commit (cache purge, response).
- After commit, in the worker role: outbox dispatcher (batches, versioned), then subscribers and jobs (idempotent, retried), then side effects (realtime signals, which the dispatcher sends itself after the queue took the row, webhooks, search index, mail).

The request only waits for the transaction and the cache purge. Realtime events, webhooks, search indexing and mail follow from the outbox within moments.

- **WP-01** Code never calls external systems (mail, webhooks, payment, search engines) inside a transaction. `bieberkit check` reports calls to `http.fetch`, `mail.send` or queue dispatch made outside the outbox inside a service transaction.
- **WP-02** A side effect that must happen exactly once (charging a card) uses an idempotency key stored with the outbox row and passed to the external system.

## 8. Configuration and environment

All runtime configuration comes from environment variables, validated once at boot against a merged schema. The process exits with a clear error if a required key is missing or invalid.

### 8.1 Rules

- **CFG-01** Core and each plugin declare their keys with `defineEnv`, including type, default, description and whether the value is secret.
- **CFG-02** Code MUST read configuration through the typed `config` object. Direct `process.env` access outside `bieberkit.config.ts` is reported by `bieberkit check`.
- **CFG-03** Real environment variables take precedence over the `.env` file. Node.js loads `.env` natively, so no dotenv dependency is used.
- **CFG-04** In production, `.env` files are optional. Containers SHOULD receive configuration from the orchestrator or a secret manager.
- **CFG-05** Secret values are redacted in logs, error reports and `bieberkit env:check` output.
- **CFG-06** `.env.example` is generated from the schema and never edited by hand.
- **CFG-07** Boot fails in production when unsafe settings are detected, such as `STORAGE_DISK=local` without APP\_SINGLE\_NODE=true, `APP_KEY` shorter than 32 bytes, a `sync` queue driver, or a `memory` or `file` cache driver without `APP_SINGLE_NODE=true`.

### 8.2 Core keys

| Key | Values | Default | Notes |
| --- | --- | --- | --- |
| `APP_NAME` | string | project name |  |
| `APP_ENV` | `development`, `test`, `production` | `development` |  |
| `APP_URL` | URL | `http://localhost:3000` | Used for links, CORS and cookies |
| `ADMIN_URL` | URL | `APP_URL` and `/admin` | Where the admin is: a path of the application (`https://example.com/panel`), a host of its own (`https://admin.example.com`), or a path of that host. Never a path of the API (`/api`, `/health`, `/metrics`) |
| `ADMIN_ASSETS_DIR` | path | `data/admin-assets` | Where the hashed files of the previous releases of the admin are kept for 24 hours (UI-22). The instances of a rolling deploy share it |
| `APP_PORT` | integer | `3000` |  |
| `APP_HOST` | an address | unset | What the web role and the metrics listen on. Unset: this machine alone in `bieberkit dev`, every address elsewhere |
| `APP_KEY` | 32+ random bytes, base64 | generated | Secret. Encryption and signing. Rotation supported through `APP_KEY_PREVIOUS` |
| `AUTH_SECRET` | 32+ random bytes | generated | Secret. Session signing |
| `LOG_LEVEL` | `fatal` to `trace` | `info` |  |
| `TRUST_PROXY` | boolean or hop count | `false` | Required behind a load balancer |
| `DB_CONNECTION` | `postgres`, `mysql`, `sqlite` | from scaffolder |  |
| `DATABASE_URL` | connection URL | from scaffolder | Secret |
| `DATABASE_READ_URLS` | comma-separated URLs | empty | Read replicas |
| `DB_POOL_MAX` | integer | `10` | Per process |
| `REDIS_URL` | URL | empty | Valkey or Redis. Secret |
| `QUEUE_DRIVER` | `sync`, `database`, `redis` | `sync` |  |
| `CACHE_DRIVER` | `memory`, `file`, `database`, `redis` | `file` |  |
| `CACHE_PREFIX` | string | `APP_NAME` | Isolates apps that share one Valkey |
| `STORAGE_DISK` | `local`, `s3` | `local` |  |
| `STORAGE_LOCAL_ROOT` | path | `./storage` |  |
| `TRANSFER_MAX_FILE_MB` | integer | `10` | Largest file of an import, in MB (IO-05) |
| `TRANSFER_MAX_ROWS` | integer | `50000` | Most rows of one export or import (IO-05) |
| `TRANSFER_RETENTION_HOURS` | integer | `24` | Hours that an exported file is kept (IO-05) |
| `DOCUMENTS_RETENTION_HOURS` | integer | `24` | Hours that a rendered PDF is kept, from 1 to 168 (DOC-07) |
| `QUEUE_DEAD_RETENTION_DAYS` | integer | `30` | Days that a job that failed for good is kept (Q-04) |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT` | strings | empty | `S3_ENDPOINT` for R2 and MinIO |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | strings | empty | Secrets |
| `S3_FORCE_PATH_STYLE` | boolean | `false` | MinIO |
| `MAIL_DRIVER` | `log`, `smtp` | `log` |  |
| `SMTP_URL` | URL | empty | Secret |
| `MAIL_FROM` | address | empty |  |
| `ERROR_REPORTER_DSN` | URL | empty | Secret. A Sentry, GlitchTip or Bugsink project. Errors are not sent when empty (OBS-06) |
| `ERROR_REPORTER_SAMPLE_PERCENT` | integer 0 to 100 | `100` | Fatal reports are always sent |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | URL | empty | Tracing is off when empty |
| `METRICS_PORT` | integer | `9464` | Prometheus endpoint on a separate port |
| APP\_KEY\_PREVIOUS | base64 | empty | Secret. Previous key, still accepted for decryption during rotation |
| APP\_SINGLE\_NODE | boolean | false | Declares a one-server deployment, which allows local storage and file cache in production |
| API\_DOCS\_PUBLIC | boolean | false | Serves openapi.json publicly in production (API-06) |
| SITE\_URL, SITE\_API\_URL | URLs | empty | Public site address and the internal API address it calls |
| SITE\_SERVICE\_TOKEN, SITE\_REVALIDATE\_SECRET | 32+ random bytes | generated | Secrets. Site to API authentication (API-12) and cache purge calls |
| CDN\_PURGE, CDN\_PURGE\_URL, CDN\_PURGE\_ZONE, CDN\_PURGE\_TOKEN | `none`, `webhook` or `cloudflare`, with the keys of the one chosen | `none` | How a publish purges the CDN (SEO-07) |
| CACHE\_REDIS\_URL | URL | REDIS\_URL in development only | Secret. Separate Valkey instance with allkeys-lru for cache. REDIS\_URL keeps noeviction for queue, sessions, locks and rate limits |
| MIGRATE\_DATABASE\_URL | connection URL | DATABASE\_URL in development only | Secret. Schema-owning role used only by the migrate role (DATA-25) |

Plugins add their own keys with a prefix equal to the plugin name, for example `SEO_SITEMAP_CRON`.

### 8.3 Project configuration

`bieberkit.config.ts` holds everything about a project that is not a secret and does not change between environments.

```ts
import { defineConfig } from '@bieberkit/core'

export default defineConfig({
  name: 'example-project',
  author: 'Nguyen Van A <a@example.com>',
  license: 'UNLICENSED',
  database: { dialect: 'postgres' },
  tenancy: { mode: 'single' },
  locales: { default: 'vi', supported: ['vi', 'en', 'zh'] },
  plugins: [
    '@bieberkit/plugin-users',
    '@bieberkit/plugin-roles',
    '@bieberkit/plugin-media',
    ['@bieberkit/plugin-seo', { sitemap: true }],
  ],
  admin: { path: '/admin', adapter: '@bieberkit/admin-antd' },
  site: { enabled: true, theme: '@bieberkit/theme-default' },
  theme: { colors: { primary: '#2563EB' }, radius: 8, font: 'system' },
})
```

- **CFG-08** The config file never holds secrets or environment-specific values. Those come only from environment variables.
- **CFG-09** The config is validated by a schema at build and at boot, with the same error format as env validation.
- **CFG-10** Project modules are discovered by convention from `apps/server/src/modules/*/module.ts`. Plugins are listed explicitly, because their order and options matter.
- **CFG-11** `tenancy.mode` is `single` or `shared-schema` (section 9.4). Both have the `tenant_id` columns. A `single` project has one default tenant (`DEFAULT_TENANT`), which the data layer, `storage.tenant` and `cache.tenant` use where none is set; it is not the tenant of the request, so roles and settings are unchanged (ADR 0041). The `saas` template starts in `shared-schema`, the others in `single`. Switching to `shared-schema` changes no schema: the default tenant is the first tenant.

## 9. Data layer

BieberKit uses MikroORM 7 because one `defineEntity` definition works on PostgreSQL, MySQL and SQLite without decorators. Drizzle was rejected for this reason: it has no shared table type, so every plugin would need three schemas.

### 9.1 Dialect support tiers

| Dialect | Tier | Intended use | CI coverage |
| --- | --- | --- | --- |
| PostgreSQL 15+ | 1 | Production, multi-tenant SaaS | Full suite |
| MySQL 8.4 LTS+ | 1 | Production, common shared hosting in Vietnam | Full suite |
| SQLite 3 | 2 | Development, demos, single-server small apps | Full suite, no load tests |

MariaDB is best effort and not in CI (ADR 0005). The only MySQL-family dialect value in configuration is `mysql`, and the docs call MariaDB untested. Revisit after the Phase 2 gate.

### 9.2 Rules

- **DATA-01** Core and first-party plugins MUST NOT depend on dialect-only features (JSONB operators, arrays, full-text syntax). Such features go behind a driver, for example a search plugin.
- **DATA-02** Each plugin declares `dialects` in its manifest. The CLI refuses to install a plugin on an unsupported dialect.
- **DATA-03** Primary keys are UUIDv7 by default: unique across nodes and roughly time-ordered for index locality.
- **DATA-04** Timestamps are stored in UTC. Conversion to the user's time zone happens at the edge.
- **DATA-05** Every request and every job runs in its own MikroORM request context (unit of work).
- **DATA-06** List queries MUST be paginated. The maximum page size is 100.
- **DATA-07** Fields used in filters or sorting MUST declare an index. `bieberkit check` reports missing ones.

### 9.3 Migrations

- Project modules: `bieberkit migrate:make` diffs project entities against a committed schema snapshot (`migrations/.snapshot-<dialect>.json`), never against a live database, so the output is the same on every machine.
- **DATA-24** Plugins own their migrations: ordered, versioned steps written with a portable schema builder plus data steps, keyed by plugin version and recorded in a `bk_plugin_migrations` table. `bieberkit add` and `bieberkit migrate` run each plugin's pending steps in version order (`bieberkit upgrade` moves the versions and the source, then names `bieberkit migrate` as the next step, UPG-03), so a rename or a split moves data before anything is dropped. A step is `{ plugin, version, id, kind: 'expand' | 'migrate' | 'contract', after?, up(trx, dialect) }` and runs in its own transaction. The ledger row holds the plugin, step id, version, kind, time and the `deploy_id` of the `bieberkit migrate` run, with `(plugin, step_id)` as primary key. The portable builder is Kysely's schema builder with helpers for UUID columns and `setNotNull` (ADR 0011).
- **DATA-08** Schema changes follow expand, migrate, contract. Old and new versions run side by side during a rolling deploy, so a column is added first, filled, and only removed or constrained in a later release. A plugin MUST NOT ship an expand and its contract in the same minor release, and the migrate role refuses a contract step whose expand step was applied in the same deploy, so skipping several versions can never merge them. `bieberkit check` flags destructive statements (drop, rename, type narrowing, new non-null column without default). The refusal is `PLG_CONTRACT_SAME_DEPLOY`, and later steps of that plugin wait. A deploy is named by `DEPLOY_ID` (1 to 40 characters, or `bieberkit migrate --deploy-id`), which CI and orchestration set to the id of the release, so that every run of one release, a retry or a second migrate role that waited for the lock included, is one deploy and cannot finish what the first refused. Without it each run gets a random id, which is only right for a release that is run once. A contract step starts with an idempotent backfill, because rows written by the old version between the two deploys can still be incomplete (ADR 0011).
- Migrations run only in the `migrate` role, once per deploy, never at web start, using `MIGRATE_DATABASE_URL` (DATA-25).

### 9.4 Multi-tenancy

- Model: shared schema, one `tenant_id` column on every tenant-scoped table (`tenant: true` in `defineEntity`).
- **DATA-09** Tenant isolation is enforced by a MikroORM global filter that is on by default and cannot be disabled inside request handlers. Disabling it requires the explicit `asSystem()` scope, which is audit-logged. A raw statement does not pass the filter: `bieberkit check` warns (`tenant-sql`, `BK_SQL_NO_TENANT`) when one names the table of a tenant entity and not the tenant.
- On PostgreSQL, row-level security MAY be enabled as a second layer. Tenant context is then set per transaction with `set_config('app.tenant_id', $1, true)`, tables use `FORCE ROW LEVEL SECURITY`, and the application role has no `BYPASSRLS`.
- Schema-per-tenant and database-per-tenant are out of scope for version 1.

### 9.5 Connections

- Pool size per process comes from `DB_POOL_MAX`. Replicas times the total pool size per process (Better Auth shares the ORM pool, AUTH-09) MUST stay below the database connection limit.
- PostgreSQL deployments with many replicas SHOULD put PgBouncer in transaction mode in front. MySQL deployments MAY use ProxySQL.
- Read replicas from `DATABASE_READ_URLS` serve queries marked read-only, such as reports and large lists.

### 9.6 Read performance

- **DATA-10** List, export and report endpoints use read-only queries: no identity map tracking, only the requested or listed fields selected, relations loaded in one batched query per relation.
- **DATA-11** Large tables use keyset (cursor) pagination on an indexed, unique sort. `meta.total` is computed only when the client asks with `withTotal=true`, because exact counts are expensive on big tables.
- **DATA-12** Hot read paths MAY use the Kysely query builder that MikroORM 7 exposes, with the same tenant filter and permission conditions applied by BieberKit.
- **DATA-13** Query results MAY be cached with `cache.tags()`. Cache keys include a generation number per tag that is bumped right after commit, so an entry written by a racing read before the bump is never served afterwards. First-level memory caches use a short TTL (default 5 s) because the bus that clears them on other replicas is asynchronous. A user's reads go to the primary database for 5 s after their own write. This is done for lists and counts, after every commit of the user, through a store that is shared when there are several processes (`useReadYourWrites`). A failed purge is logged as a warning and never turns a committed write into an error.

### 9.7 Keys, uniqueness and translations

- **DATA-14** UUIDv7 keys are stored as native `uuid` on PostgreSQL, `BINARY(16)` on MySQL and `BLOB` on SQLite, and always appear as strings in the API.
- **DATA-15** On tenant-scoped entities, every unique constraint includes `tenant_id` automatically, so two tenants can use the same customer code.
- **DATA-16** On soft-deleted entities, unique indexes include a `deleted_token` column that is empty for live rows and unique for deleted ones. A deleted record therefore never blocks reuse of its code, on all three dialects. A record that points at a deleted one with a `belongsTo` stays as it is: it is listed, read, changed and deleted, and keeps the id that it holds. The deleted record itself stays hidden, also from `include`, which answers `null` for it, and no write may newly point at it (DATA-20).
- **DATA-17** Fields marked `.localized()` keep translations in a per-entity translation table, which works the same on all dialects. The API takes `?locale=` and falls back to the default locale. Slugs and SEO fields are localized (SEO-02, SEO-03).

* **DATA-18** Standard columns have fixed names and are added by entity options, never by hand: `id`, `tenant_id`, `version`, `created_at`, `updated_at`, `created_by`, `updated_by`, `deleted_at`, `deleted_token`. Plugins and generic features (audit, timeline, sync) rely on these names.
* **DATA-19** The current tenant is resolved once per request: from the X-Tenant header (or a /t/:tenant URL segment) checked against the user's memberships for admin and API calls, from the API key for machine clients, and from the domain mapping for public site calls. It never comes from mutable session state, so two tabs open on two tenants can never cross. A request with no resolvable tenant on a tenant-scoped route is rejected with 400. A request that names a tenant reaches only what is of that tenant; where the data layer does not filter, the route checks, and every route of a first-party plugin is held by a test that calls it from another tenant (ADR 0042).
* **DATA-20** Every write checks that each referenced id (relations, `owner`, `customerId` and so on) is visible under the current tenant filter and the user's CASL read rules. On every dialect, entities keep a single-column `id` primary key and add `UNIQUE (tenant_id, id)`, and relations between tenant-scoped entities use composite `(tenant_id, x_id)` foreign keys onto that pair, so the database rejects a cross-tenant reference even if application code is wrong (ADR 0008). Such a key has the delete rule `no action` also when the relation is optional, because emptying it would empty `tenant_id`: while a record is pointed at, deleting it answers 409 `HTTP_CONFLICT`, and `set null` is refused when the entities are compiled. A relation whose key is one column keeps `set null` when it is optional (ADR 0046). The generated tenant tests cover both the two-tab case and the foreign-id case. A condition on such a relation, in the ORM, in a filter of the API or in the scope of a role, and the collection that points back through it, name the same rows as they do between global entities (ADR 0048).

- **DATA-21** Every text field declares its comparison semantics: `exact` (default), `ci` (case-insensitive) or `ci_ai` (case- and accent-insensitive). `ci` and `ci_ai` use shadow columns that the application folds (Unicode NFC, lowercase, and for `ci_ai` also strip combining marks and map `đ` to `d`), compared with plain equality and a normal index. Native collations are not used, because they disagree across dialects (ADR 0008). So "Lê" and "Le", "đường" and "duong", or "LE01" and "le01" behave the same on every dialect. Contract tests run Vietnamese fixtures on all dialects. Bulk writes (`nativeUpdate`, `insert`) skip entity hooks, so they go through data-layer helpers that add the shadow values, and `bieberkit check` flags direct calls on entities that have compared fields (ADR 0009).
- **DATA-22** Money and decimals are stored as scaled integers (MOD-11), never as floating point and never as `DECIMAL`. This matters on SQLite, which stores DECIMAL values with fractions as REAL. Validation limits every money value to the safe integer range (±9,007,199,254,740,991) on all dialects, because SQLite returns integers to JavaScript as numbers.
- **DATA-23** SQLite runs in WAL mode with a busy timeout and starts write transactions with `BEGIN IMMEDIATE`, so web, worker and scheduler processes can share one file. MikroORM issues a plain `begin`, so `@bieberkit/data` provides the `BEGIN IMMEDIATE` through its own Kysely driver override (ADR 0008).
- **DATA-25** Two database roles: `MIGRATE_DATABASE_URL` owns the schema and runs DDL, `DATABASE_URL` is the application role with no DDL rights. On PostgreSQL and MySQL the application role has only INSERT and SELECT on `bk_audit_log`, which makes the audit log append-only in fact. On SQLite, triggers enforce the same rule. One migrate run is guaranteed by a lock row with a lease in `bk_migration_lock`: a second run waits, then finds nothing to do, and a crashed run frees the lock when its lease ends.
- **DATA-26** Standard options expand into constraints automatically. Every unique constraint on a tenant-scoped entity includes `tenant_id`, on a soft-deleted entity it also includes `deleted_token`, and a tenant-scoped entity gets `UNIQUE (tenant_id, id)` as the target of composite foreign keys (DATA-15, DATA-16, DATA-20, ADR 0009). `f.hasOne()` is the other side of a `belongsTo` that is `.unique()`: without `.unique()` the entities are refused, and declaring the `hasOne` changes nothing in the database.

- **DATA-27** A SQLite table rebuild in a plugin step runs with foreign keys switched off (the runner sets the pragma, because it cannot change inside a transaction), since dropping the old table with foreign keys on silently cascades deletes into dependent tables. On MySQL and MariaDB DDL is not transactional, so a step has one DDL statement or guards every statement with `if not exists` or `if exists`, and `bieberkit check` flags steps that do not (ADR 0011).
- **DATA-28** Every table that the framework or a first-party plugin owns starts with `bk_`: `bk_migrations`, `bk_outbox`, `bk_audit_log`, `bk_auth_users`, `bk_jobs`, `bk_settings`, and the indexes and constraints that go with them (`bk_auth_users_email_unique`). The prefix keeps them apart from the tables of a project, which take the name of their module (`crm_deals`), so a project can never collide with the framework and a person who reads a database knows whose table it is. The same prefix names the metrics (`bk_http_request_duration_seconds`) and the API keys (`bk_...`).

## 10. Entities and modules

An entity is declared once with `defineEntity`, and BieberKit derives everything else from it. A module groups entities with the services, routes, jobs and events that belong to them.

### 10.1 Defining an entity

```ts
import { defineEntity, f, type EntityDef } from '@bieberkit/data'
import { User } from '@bieberkit/plugin-users'

export const Customer: EntityDef<'crm.Customer'> = defineEntity({
  name: 'crm.Customer',
  table: 'crm_customers',
  tenant: true,
  softDelete: true,
  fields: {
    id: f.id(),
    code: f.string({ max: 32 }).unique(),
    name: f.string({ max: 200 }).searchable().index(),
    email: f.email().optional(),
    tier: f.oneOf(['standard', 'gold', 'vip']).default('standard').index(),
    owner: f.belongsTo(() => User),
    createdAt: f.createdAt(),
    updatedAt: f.updatedAt(),
  },
  permissions: {
    read: 'crm.customer.read',
    create: 'crm.customer.create',
    update: 'crm.customer.update',
    delete: 'crm.customer.delete',
    fields: { email: { read: 'crm.customer.read-pii' } },
  },
  api: { list: true, get: true, create: true, update: true, delete: true },
  importKey: 'code',
  admin: { title: 'name', list: ['code', 'name', 'tier', 'owner'], icon: 'users' },
  label: { en: 'Customer', vi: 'Khách hàng', zh: '客户' },
})
```

`importKey` names the natural key that an import matches rows by (IO-03): one field with `.unique()` of the kind `string`, `email` or `int`, that is not encrypted, computed or localized; another is refused at once with `DATA_ENTITY_IMPORT_KEY`.

`retention: { after: '24 months', from: 'updatedAt', action: 'anonymize' }` says how long rows are kept (PDP-04): `after` is a whole number of `days`, `months` or `years`, `from` is a date field, `createdAt` or `updatedAt` (the default), and `action` is `anonymize` or `delete`. `subjectField: 'email'` names the `pii` field of the kind `string` or `email` that finds the rows of a person (PDP-03). A period that is not one, a `from` that is not a date, an entity that anonymizes with no `pii` field, and a required `pii` field of a kind with no placeholder are `DATA_ENTITY_INVALID`. An entity that anonymizes, by `retention` or by `subjectField`, has a column `anonymized_at`.

`f.oneOf` produces a string union type. TypeScript enums are not used anywhere (P3). The type annotation on the exported constant is required by `isolatedDeclarations`. Row, create and update types come from the generated registry (SCH-04), not from the annotation.

### 10.2 What is derived

| Artifact | Derived from | Consumer |
| --- | --- | --- |
| MikroORM entity schema | `fields`, `table`, `tenant`, `softDelete` | Data layer, migrations |
| Zod schemas for create, update and read | `fields` | HTTP validation, client |
| REST routes | `api` | HTTP layer |
| OpenAPI 3.1 components and paths | Zod schemas, routes | Docs, client generator |
| CASL subject, actions and field masks | `permissions` | Authorization |
| Admin list, form and detail metadata | `admin`, `fields`, `label` | Admin UI |
| Test factories | `fields` | `@bieberkit/testing` |
| Generated permission tests | `permissions`, `api` | CI |

The compilers are pure functions over the entity descriptor. Design and spike results are in ADR 0009.

### 10.3 Modules

```ts
import { defineModule } from '@bieberkit/core'

export default defineModule({
  name: 'crm',
  entities: [Customer, Deal],
  services: { pipeline: PipelineService },
  routes: [dealRoutes],
  events: { 'crm.deal.won': DealWon },
  jobs: [syncCustomerStats],
  schedules: [{ job: syncCustomerStats, cron: '0 2 * * *' }],
  workflows: [closeDealWorkflow],
})
```

- **MOD-01** A module owns its tables. Other modules read them only through its published services or declared entity links.
- **MOD-02** Services are registered in the container and resolved by name, with full type inference and no decorators.
- **MOD-03** Cross-module side effects use events. Events that must survive a crash are written to an outbox table in the same transaction and dispatched by the worker role.
- **MOD-04** Multi-step operations that touch several modules or external systems are workflows. Each step declares a compensation that runs when a later step fails.
- **MOD-05** Lifecycle hooks (`beforeCreate`, `afterUpdate` and so on) are limited to the entity's own module. Other modules subscribe to events instead.

* **MOD-18** Outbox delivery is at least once with no ordering guarantee, because open-source BullMQ has no per-group ordering. Every event carries the record version, and subscribers ignore an event older than what they already applied. Processed event ids are recorded per subscriber so a redelivered event is skipped. The dispatcher claims rows with SKIP LOCKED in batches of 100 (one dispatcher on SQLite), wakes on LISTEN/NOTIFY on PostgreSQL and polls every second otherwise, deletes delivered rows and processed ids after 7 days, and exports dispatch lag as a metric. On MySQL and MariaDB the dispatcher deletes delivered rows one at a time by primary key, because range deletes deadlock between dispatchers. After a deadlock the whole batch starts again from the claim, because the deadlock ended the transaction with the jobs in it. With the `database` queue driver the job insert joins the dispatcher's own transaction, so moving a row from the outbox to the queue is atomic, which SQLite requires. With BullMQ the stable `jobId` (`ob-<outbox id>`) absorbs a repeated dispatch (ADR 0010).

### 10.4 Actions and state machines

Management apps revolve around records that move through states (draft, submitted, approved) and buttons that do more than save. Both are first-class so they get permissions, audit, API and admin UI for free.

```ts
export const PurchaseOrder: EntityDef<'purchasing.PurchaseOrder'> = defineEntity({
  name: 'purchasing.PurchaseOrder',
  fields: {
    status: f.state({
      initial: 'draft',
      transitions: {
        submit:  { from: ['draft'], to: 'submitted', permission: 'purchasing.po.submit' },
        approve: { from: ['submitted'], to: 'approved', permission: 'purchasing.po.approve' },
        reject:  { from: ['submitted'], to: 'draft', permission: 'purchasing.po.approve', input: z.object({ reason: z.string().min(3) }) },
      },
    }),
    total: f.decimal({ precision: 14, scale: 2 }).computed((po) => sum(po.lines, 'amount')),
    lines: f.hasMany(() => PurchaseOrderLine).inline(),
  },
  actions: {
    duplicate: { permission: 'purchasing.po.create', handle: duplicatePurchaseOrder },
  },
})
```

- **MOD-06** Each transition and action becomes `POST /api/v1/<module>/<resource>/:id/actions/<name>`, a button in the admin UI shown only to users with its permission, an audit log entry, and an event such as `purchasing.po.approved`.
- **MOD-07** Transitions are validated on the server. A record can only change state through its declared transitions, never through a plain update.
- **MOD-08** Computed fields are calculated on save and stored when `stored: true`, so they can be filtered and sorted. Otherwise they are calculated on read.
- **MOD-09** `.inline()` child collections are edited inside the parent form and saved in the parent's transaction. They are read and written as their own entity says (AUTHZ-02, AUTHZ-03): a caller who may not read the line entity, or not read the record, gets no key for the collection, never an empty list; only the lines in the rows of the caller are answered, changed or removed, and the others stay; a masked field is left out of an answer and refused in a body, whatever its value; a new or changed line passes the rows of the caller, and a line that is sent as it is needs no right to change it.
- **MOD-10** Runtime custom fields (fields added by administrators without code) are provided by an optional `custom-fields` plugin. The owner of an entity opts it in with `customFields({ entity })` under `extends`; the values are one JSON object that travels with the record and is checked on every write against the definitions of the tenant. Filtering on them is limited to equality, through a route of the plugin (CF-01 to CF-07, section 15.11, ADR 0066).

### 10.5 Domain helpers

- **MOD-11** Money uses `f.money({ currency })`: stored as an integer in the currency's minor unit plus a currency code, never as a float. Rounding follows the currency's minor unit (0 decimals for VND, 2 for USD) and is applied once, on save. The amount must stay within the safe integer range (DATA-22).
- **MOD-12** Document numbers (for example `PO-2026-00042`) come from `f.sequence({ pattern, resetEvery })`. Numbers are allocated per tenant inside the saving transaction, so they are unique and gap-free even with many concurrent writers.
- **MOD-13** Any entity can enable shared record features with `features: ['attachments', 'comments', 'timeline', 'tags']`. They are stored once in generic tables, carry the record's permissions, and appear as tabs in the admin detail screen.
- **MOD-14** Printable documents (invoices, purchase orders, delivery notes) are React templates rendered to PDF in the worker role (Q-09). A module declares each with `defineDocument`: the entity it prints, the permission needed and the template. The PDF is made as the person who asked and given by a signed link (DOC-01 to DOC-08, section 15.10, ADR 0065).

### 10.6 Schema pipeline

The field DSL (`f.*`) is the single source of truth, and it belongs to BieberKit, not to any library. At build and boot it compiles into every format the stack needs, so nothing is written twice and entity definitions never depend on a library's own API (P12). Descriptors are plain immutable data (`FieldDef`), and `defineEntity` returns a nameable `EntityDef<Name>`. `@bieberkit/data/schema` holds the descriptors, JSON Schema and Zod outputs and imports no ORM, so the client and the admin can use it. `@bieberkit/data/orm` is the only module that imports MikroORM, and the CASL compiler lives in `@bieberkit/auth` (ADR 0009).

| Output | Used by | Why this format |
| --- | --- | --- |
| MikroORM entity metadata | Data layer, migrations | Portable across the three dialects |
| JSON Schema 2020-12 | Ajv request validation, fast-json-stringify responses, OpenAPI 3.1 | Validation and serialization schemas for Fastify (serialization drops fields that are not in the schema), standalone modules at build, and the native schema language of OpenAPI |
| Zod 4 Mini schemas | Admin forms, site forms, generated client | Small, tree-shakable client bundles with the same rules as the server |
| TypeScript types | Services, client, tests | End-to-end type safety without hand-written interfaces |
| CASL subjects and field masks | Authorization | Permissions follow the same field names |

- **SCH-01** Custom routes and jobs MAY use any Standard Schema library, Zod 4 by default. Their schemas are converted to JSON Schema for OpenAPI and serialization. Rules that JSON Schema cannot express (custom refinements) run as a second validation step.
- **SCH-02** Changing the ORM, the validator or the client generator changes only the compiler targets, never entity definitions.

* **SCH-03** The DSL defines one meaning for every rule, and both validators are generated to match it. String lengths count Unicode code points, so a Vietnamese or emoji-containing value gets the same answer on server and client. Shared fixtures run through Ajv and Zod Mini in the generated contract tests, and any disagreement fails CI. Ajv and Zod 4 Mini both count code points by default, so only the NFC step (SCH-05) has to run before either of them (ADR 0009).
* **SCH-04** Entity, client and permission types are generated into `.bieberkit/types/` by `bieberkit dev` and `bieberkit build`, instead of being inferred through deep generic types. This keeps type checking and editor feedback fast as projects grow to hundreds of entities. Entity files declare `EntityDef<Name>`, a type with no field generics, and `Row<Name>`, `CreateInput<Name>` and `UpdateInput<Name>` resolve through a generated `EntityRegistry` interface, which also keeps entity files valid under `isolatedDeclarations` (ADR 0009).

- **SCH-05** Every string input is normalized to Unicode NFC at the validation boundary, so Vietnamese typed in decomposed form (NFD, common on macOS and some input methods) gets the same length, uniqueness and slug as composed text.
- **SCH-06** Ajv validators and fast-json-stringify serializers are emitted as standalone modules at build. The web role loads them instead of compiling thousands of schemas at boot, which protects the cold start target. The generated validators `require` Ajv's runtime helpers and `ajv-formats`, so both ship in the web role.
- **SCH-07** `f.custom({ column, jsonSchema, zod, tsType, admin })` is the only way to add a field kind in version 1. `zod` is a schema value. An option that receives a library namespace (`(z) => ...`) is not allowed, because it keeps all of the library in the client bundle (28 KB against 426 KB measured, ADR 0009).
- **SCH-08** Entity files import only `@bieberkit/data`. Hand-written MikroORM entities, the escape hatch, live in separate `*.orm.ts` files and are registered next to generated entities, and `orm: { indexes, properties }` on an entity merges extra metadata into the generated schema. `bieberkit check` reports both uses (ADR 0009).
- **SCH-09** A required text (`f.string`, `f.text`) refuses a value of white space only on a create and an update, with the code `required`. The value is refused and never trimmed, an empty text is for `min` to judge, and an optional text takes what it is given. White space only is no value for `requiredWhen` either.

### 10.7 Workflows

- **WF-01** A workflow is a list of named steps declared with `defineWorkflow`, each with `run` and `compensate`. A module contributes its workflows as `workflows`; a name is `<module>.<workflow>`, and a name declared twice stops the boot. Workflows run in the worker role.
- **WF-02** Workflow state (current step, input, outputs of finished steps) is saved to the database after every step, so a crash resumes from the last finished step instead of starting over. A worker takes a step with a lease before it runs it, so one step runs once at a time; after a crash, or a try that outlives its lease, it runs again.
- **WF-03** Steps are idempotent and retried with backoff. A try takes at most `timeoutMs` of the step (5 minutes unless it says): a longer one fails as a try and its `signal` is aborted. When a step fails for good, the compensations of finished steps run in reverse order, and the workflow ends as `compensated`, or as `failed` for manual review, from where `retry` goes on. Cancelling a running or waiting workflow runs the same compensations, after the step that is running ends, and ends it as `cancelled`.
- **WF-04** A workflow MAY wait for an event or a timer (payment confirmed, three days passed) without holding a worker. An event wakes only the runs of its own tenant, and a run does not see an event that came before its wait began. A timer and the backoff of a retry are served by a sweep every minute.
- **WF-05** Human approvals are entity state transitions (section 10.4). A workflow waits for the transition event, so approval rules never hide inside workflow code.
- **WF-06** Running, waiting and failed workflows are visible in the admin UI with retry and cancel actions.

## 11. Plugin system

A plugin is a module packaged for reuse, with a manifest that the CLI and the kernel can read without running its code. Plugins are npm packages, installed and upgraded like any dependency.

### 11.1 Manifest

```ts
import { definePlugin, env } from '@bieberkit/core'
import { defineExtension, f } from '@bieberkit/data'

const PageSeo = defineExtension({
  table: 'seo_page_ext',
  fields: { seoTitle: f.string({ max: 70 }).optional(), noindex: f.boolean().default(false) },
})

export default definePlugin({
  name: '@bieberkit/plugin-seo',
  version: '1.0.0',
  core: '^1.0.0',
  requires: { '@bieberkit/plugin-pages': '^1.0.0' },
  dialects: ['postgres', 'mysql', 'sqlite'],
  env: { SEO_SITEMAP_CRON: env.string().default('0 3 * * *') },
  entities: [SeoMeta],
  extends: { 'pages.Page': PageSeo },
  permissions: ['seo.read', 'seo.manage'],
  jobs: [generateSitemap],
  schedules: [{ job: generateSitemap, cron: 'SEO_SITEMAP_CRON' }],
  admin: { menu: [{ label: 'SEO', path: '/seo', permission: 'seo.read' }] },
  seed: seedDefaults,
})
```

| Field | Required | Meaning |
| --- | --- | --- |
| `name`, `version` | yes | npm name and version |
| `core` | yes | Supported `@bieberkit/core` range |
| `requires` | no | Other plugins and their version ranges |
| `conflicts` | no | Plugins that cannot be installed together with this one |
| `dialects` | yes | Supported database dialects |
| `env` | no | Environment keys, prefixed with the plugin name |
| `entities`, `extends` | no | Own entities and declared extensions of other plugins' entities |
| `permissions` | no | Permission strings, prefixed with the plugin name |
| `routes`, `jobs`, `schedules`, `events`, `workflows` | no | Runtime contributions |
| `admin` | no | The admin paths, for the check of collisions. The screens are the export `./admin` (UI-34), not a part of this object |
| `seed` | no | Idempotent seed function |

In `package.json` the `bieberkit` field holds `core`, `dialects`, `requires`, `conflicts` and the key lists `env`, `tables`, `routes`, `permissions` and `admin`. `name` and `version` come from `package.json`, and `bieberkit build` writes the field from `definePlugin` (ADR 0011).

### 11.2 Resolution

1. Collect manifests of all plugins listed in `bieberkit.config.ts`.
2. Check `core` ranges, `requires`, `conflicts` and `dialects`.
3. Sort topologically. A cycle is an error.
4. Detect collisions in table names, route paths, permission strings, env keys and admin paths.
5. Boot plugins in dependency order. Shut them down in reverse order.

The same resolver runs in the scaffolder, in `bieberkit add`, and at kernel boot, so a project that boots is a project that resolves.

The resolver is one pure function that reports every problem together, each with a stable code: `PLG_CORE_RANGE`, `PLG_DIALECT`, `PLG_MISSING_REQUIRE`, `PLG_REQUIRE_RANGE`, `PLG_CONFLICT`, `PLG_CYCLE`, `PLG_COLLISION_TABLE`, `PLG_COLLISION_ROUTE`, `PLG_COLLISION_PERMISSION`, `PLG_COLLISION_ENV`, `PLG_COLLISION_ADMIN`, `PLG_PREFIX_ENV` and `PLG_PREFIX_PERMISSION`. Env keys start with the plugin's short name in upper case (`SEO_`) and permissions with the short name and a dot (`seo.`), so env and permission collisions can only come from two plugins with the same short name in different scopes. The boot order is topological with ties broken by name, so it does not depend on input order (ADR 0011). `definePlugin` raises the name, version, range, dialect and prefix codes (`PLG_NAME`, `PLG_BAD_VERSION`, `PLG_BAD_RANGE`, `PLG_DIALECT`, `PLG_PREFIX_ENV`, `PLG_PREFIX_PERMISSION`) when the plugin is built. The manifest check reports `PLG_MANIFEST_NAME`, `PLG_MANIFEST_VERSION`, `PLG_MANIFEST_MISSING` or `PLG_MANIFEST_STALE`. The short name of a plugin drops the scope and a leading `bieberkit-plugin-` or `plugin-`.

### 11.3 Extension points

| Extension point | Mechanism |
| --- | --- |
| Add fields or relations to another plugin's entity | `extends`, stored in an extension table owned by the extending plugin, joined automatically, and exposed in the target's API and admin form |
| React to something that happened | Event subscription, optionally through the outbox |
| Call another plugin's logic | Published service from the container |
| Add admin screens | The admin part of the plugin, its export `./admin`, in the slots of UI-35 |
| Add background work | `jobs`, `schedules` |
| Change HTTP behavior | Fastify plugin scoped to the plugin's own routes |
| Declare a setting that the admin can change | `settings: [defineSetting(...)]`; each key of a plugin starts with its short name and a dot (`PLG_PREFIX_SETTING`, ADR 0030, SET-01) |

### 11.4 Rules

- **PLG-01** A plugin MUST NOT import files from another plugin except through that plugin's public entry point. `bieberkit check` enforces this.
- **PLG-02** A plugin MUST NOT query another plugin's tables directly.
- **PLG-03** `bieberkit remove` lists the data the plugin owns and asks before generating a migration that drops it.
- **PLG-04** Plugins run in-process with full trust. There is no sandbox, so projects SHOULD install only first-party or reviewed plugins. This is documented on the plugin page.
- **PLG-05** First-party plugins are named `@bieberkit/plugin-<name>`. Community plugins SHOULD be named `bieberkit-plugin-<name>`.

* **PLG-07** Each plugin publishes a static manifest in the `bieberkit` field of its `package.json`: `core`, `dialects`, `requires`, `conflicts` and the key lists `env`, `tables`, `routes`, `permissions` and `admin`. The CI check compares canonical text (keys sorted), so only a real difference fails it. It is generated from `definePlugin` at plugin build and checked against it in CI. The scaffolder reads first-party manifests bundled in `create-bieberkit`, so it can resolve the graph before anything is installed. Route collisions are checked again at kernel boot.

- **PLG-06** Fields a plugin adds to another plugin's entity live in the extending plugin's own 1:1 extension table, never as columns in the target table. Ownership stays clear (MOD-01), the target plugin can upgrade its schema freely, and removing the extending plugin drops only its own table. The plugin declares them with `extends: { '<module>.<Entity>': defineExtension({ table, fields, permissions? }) }` (ADR 0033). The table has one row for each row of the target, found by a unique foreign key to it that is deleted with it (composite with `tenant_id` for a tenant target), and its fields are merged into the API, the metadata and the types of the target. They are read in one batched query and written in the transaction of the target, whose `version` covers them. A field that the target or another extension has, an unknown target and a table that is taken are boot errors (`DATA_EXTENSION_FIELD_CLASH`, `DATA_EXTENSION_TARGET_UNKNOWN`, `DATA_EXTENSION_TABLE_CLASH`). Filtering and sorting by an extension field, relation fields, and targets with hand-written routes are not supported yet.

- **PLG-08** The resolver accepts exact versions, `^`, `~`, `>=` and `*`, and rejects pre-release tags, `||`, partial versions and `x` ranges with `PLG_BAD_RANGE`, so it needs no dependency (PKG-04). Plugin authors see the error when they build (ADR 0011).

## 12. Starter templates

A template is a preset of plugins, configuration and seed data. After creation the project owns its configuration, and plugins keep upgrading as dependencies.

| Template | Plugins on top of `blank` | Seeded with |
| --- | --- | --- |
| `blank` | users, roles, settings, audit-log, notifications, media | Administrator account, base roles |
| `cms` | pages (pages and posts), categories, tags, menus, seo, theme, redirects | Home page, sample post, main menu |
| `crm` | contacts, companies, deals, pipelines, activities, tasks, imports | Default pipeline and stages |
| `saas` | tenants, teams, invitations, plans, subscriptions, api-keys, usage | Demo tenant and plans |

- Each `blank` plugin brings its own admin screens (UI-34). There is no `auth-ui` plugin: the account screens are those of `users` (UI-26).
- The `blank` plugins form the shared base that every management app needs, so they are built and hardened first.
- Billing in `saas` ships with a payment driver contract and a manual-invoice driver. Payment providers are separate plugins.
- A template is a file `template.ts` in `templates/<name>/` that lists plugins, config defaults, seeders and the admin menu order. Adding a template needs no change to the scaffolder.

The `cms` template includes the server-rendered public site (section 16.2) by default and selects its portable theme in the generated site. Its pages and posts share the publication lifecycle in ADR 0053. Other templates add the public site with `--site`.

### 12.1 Base-plugin platform (slice S0)

The base plugins use the framework services below. Full users/roles, settings, notifications, media, audit-log and enterprise behavior is delivered in later slices of [the complete base-plugins design](../modules/base-plugins-complete.md).

- **BPL-01** The auth user row MUST carry `disabledAt`, `disabledReason` and `disabledBy`. `disableUser` MUST set that state, revoke the user's database sessions and record `users.user.disabled` in one transaction. `enableUser` clears the state and records `users.user.enabled`. Repeating either state change is a no-op; an unknown user is `USERS_NOT_FOUND` (404). Sign-in session creation and cookie/API-key authentication MUST refuse a resolved disabled user with `AUTH_USER_DISABLED` (403). Authentication MUST check current user status even when secondary storage still holds an enabled-user snapshot. Cookie authentication MUST also verify that its durable session still exists, including on native auth routes when an API key is present. Session issuance MUST serialize its insert with disable/enable. Enabling MUST NOT revive a revoked cached session. A revoked session follows the normal unauthenticated path.
- **BPL-02** The plugin service registry MUST expose typed `mail`, `queue` and `cache` services in every process role and seeders. Web processes MAY dispatch to the database queue without starting a worker. Reset and verification callbacks MUST send through the mail contract; inside a transaction they MUST write a `mail.send` outbox intent and deliver only after commit. Failed initialization MUST release acquired resources and preserve the original error. `createTestApp` MUST register the same contracts backed by memory and a sync queue, expose the sent `mailbox`, and provide `runOutbox()` to dispatch one committed batch explicitly.
- **BPL-03** A plugin MAY publish a named service through its `services` declaration. Other plugins consume it through `ServiceRegistry` declaration merging and `RouteContext.services`. Registering a service name twice MUST fail with `CORE_SERVICE_DUPLICATE`; this uses the existing module/container mechanism.
- **BPL-04** Modules MAY contribute `subscriptions` mapping an outbox event to a registered job, optionally mapping the message to its input. Boot, seed and test-app wiring MUST apply these mappings. An unregistered subscription job MUST fail at registration with `QUEUE_JOB_UNKNOWN` (500). A rolled-back transaction MUST leave no event for the job to consume. Delivery follows Q-01 and MOD-18, including the stable outbox job id; consumers remain idempotent. One event has one job mapping, and a second subscription MUST fail with `QUEUE_SUBSCRIPTION_DUPLICATE` (500) on every driver. Deleting a media object after commit applies this mechanism (MED-03). The sync driver runs a subscribed job after the transaction of the dispatcher that published it, as the other drivers do, so the job may use the database; `queue.settle()` waits for such jobs, and the test app's `runOutbox()` calls it.
- **IDN-01** The auth user row MUST carry `source` (non-null, default `local`) and nullable `externalId`, unique together within a provider. Several users MAY have no external id. These columns and BPL-01 status columns are additive auth migration steps at version 0.5.0 and are declared through Better Auth's non-input `additionalFields`. Provider-managed editing and provisioning are later slices.

BPL-05/BPL-06 and IDN-02/IDN-03 remain proposals in the design for the slices that implement them; S0 does not claim their acceptance tests.

### 12.2 Users and roles (slice S1)

The logic is in `@bieberkit/auth` (`createUserService` and the role service); the `users` and `roles` plugins are thin routes over it. Every mutation below writes its audit entry in the same transaction (BPL-05), with the action `users.user.<verb>` or `auth.role.<verb>`, and every list uses a keyset cursor with a page of at most 100 and `withTotal` (BPL-06).

- **USR-01** `GET /api/v1/users/users` MUST filter by `q` (a prefix of `lower(name)` or of the email, served by an index), `role`, `status` (`active`, `disabled`, `invited`), `emailVerified` and a `createdFrom`/`createdTo` range, and sort by `createdAt`, `name` or `email`, ascending or descending (`-`). Order and range of creation use the UUIDv7 id. The answer has the meta of the entity routes (`pageSize`, `nextCursor`, `total` with `withTotal`). A row carries `status`, `source`, `roles` (id and name), `mfaEnabled` and `lastSignInAt`. The auth user row carries `lastSignInAt`, written when a session is made, and `deletedAt` (auth migration 0.6.0).
- **USR-02** `GET .../users/:id` MUST return the row and `activeSessions`, the number of unexpired sessions.
- **USR-03** `POST .../users` takes a password or `invite: true` (one of the two) and `roles`, given in the same transaction. A password outside 8 to 128 characters is `USERS_CREATE_REFUSED` (400) with that policy (AUTH-04); a taken email is `USERS_EMAIL_TAKEN` (409). In a tenant, `roles` is not empty: `USERS_ROLE_REQUIRED` (422), before anything is written (ADR 0042).
- **USR-04** `PATCH .../users/:id` changes the name and the email only. A changed email MUST become unverified and a verification mail is sent through the outbox.
- **USR-05** `POST .../:id/disable` (with a `reason`) and `.../enable` change the state of BPL-01. `status` is `invited` for an account that has never signed in and has no verified email.
- **USR-06** `DELETE .../users/:id` MUST, in one transaction, anonymize the row (`deleted-<id>@invalid`, empty name, `source` local, no external id, `deletedAt` set) and remove its sessions, accounts, role memberships, second factors, passkeys, API keys and links. Audit rows stay. A deleted user is never listed, found or given a session, and the email is free again.
- **USR-07** Nobody disables, deletes, resets the MFA of, or takes the administrator role (the system role `admin`) from themselves: `USERS_SELF_ACTION` (409). The last active holder of the administrator role in a tenant cannot be disabled, deleted or lose the role, also when the system asks: `USERS_LAST_ADMIN` (409). The check locks the role first, so two changes at the same time leave one administrator. In a tenant, an account is changed only when all of its roles are of that tenant: `USERS_SHARED_ACCOUNT` (403) (ADR 0042).
- **USR-08** `GET .../:id/sessions` lists the unexpired sessions (id, IP, user agent, created, last used) without tokens; `DELETE .../:id/sessions/:sessionId` and `DELETE .../:id/sessions` revoke them. Permission `users.revoke-sessions`.
- **USR-09** `POST .../:id/reset-password` (202) sends a reset link through the outbox. The answer never holds a token. It is limited per target user and per administrator (AUTH-06): `USERS_RATE_LIMITED` (429) with `Retry-After`.
- **USR-10** An invited user has no credential account. The invitation is a link of Better Auth's `/reset-password`, valid for the days of the setting `users.invite.ttl-days`, which starts from `USERS_INVITE_TTL_DAYS` (default 7, SET-05); using it sets the first password and verifies the email. When the admin is installed, the link comes back to `<admin>/reset-password` (the address of `ADMIN_URL`) with `invite=1`; a reset link of USR-09 comes back to the same page without it, and a project without the admin keeps `<origin of APP_URL>/reset-password`. `POST .../:id/resend-invite` (202) replaces the old link and is `USERS_NOT_INVITED` (409) for a user who is not invited. This is the only invitation path.
- **USR-11** `POST .../:id/mfa/reset` (204, permission `users.reset-mfa`) removes the TOTP secret and the passkeys and revokes the sessions; the user is told by mail.
- **USR-12** `GET` and `PATCH /api/v1/users/me` read and rename the signed-in person. `GET` carries `mfaRequired`: true when a role of the person has `requireMfa` or `security.mfa.required-for-all` is on; anything else of one's own account stays on the Better Auth endpoints.
- **ROL-01** `GET /api/v1/roles/roles/:id` returns the role with `memberCount`; `GET .../:id/members` pages its holders.
- **ROL-02** `POST .../roles/:id/assign` and `.../revoke` take 1 to 100 `userIds` and answer a result for each (`assigned`, `revoked`, `unchanged`, `not_found`, `refused` with a code), in one transaction; a refused user does not undo the others.
- **ROL-03** `POST .../roles/:id/duplicate` makes a non-system role with the permissions of the source and the given name.
- **ROL-04** `GET /api/v1/roles/permissions` returns each permission with `module`, `resource` (or null) and `action`, split from its name.
- **ROL-05** `GET /api/v1/users/users/:id/permissions` returns the effective permissions of a user in the tenant, each with the roles that grant it; the service adds the condition of a scoped permission when it is given the scoped permissions.
- **ROL-06** Deleting a role with members MUST be refused with `ROLES_IN_USE` (409) and `memberCount`, unless `reassignTo` names a role of the same tenant that the members move to. System roles stay unchangeable, except `requireMfa`: only a holder of the administrator role changes it (anyone else gets `ROLES_ESCALATION`, 403, audited), and a holder without a second factor cannot turn it on for a system role that they hold (`ROLES_SELF_LOCKOUT`, 409). The system (a seeder, the CLI) is not limited.
- **ROL-07** Giving a role with `requireMfa` to a user without a second factor succeeds with the warning `AUTH_MFA_ENROL_REQUIRED`.
- **ROL-08** A person creates, changes, copies, reassigns into or gives a role only with permissions that they hold in the tenant; a holder of the administrator role, in the tenant or the nil tenant, may grant anything, and a system role is given only by one of its holders. A refusal is `ROLES_ESCALATION` (403) and is audited as `authz.denied`. The system (a seeder, the CLI) is not limited.

In a tenant, the users routes see only the holders of a role in that tenant; without a tenant or in the nil tenant they see every user. A user outside the scope is `USERS_NOT_FOUND`.

### 12.3 Settings (slice S2)

A setting is declared in code with `defineSetting` of `@bieberkit/core` and contributed under `settings` by a plugin or a module (ADR 0030). The `settings` plugin stores values, serves them through its `settings` service and its routes, and owns nothing else.

- **SET-01** A setting MUST be declared before it is used: `key` (dotted, lower case, at most 120 characters, starting with the plugin's short name for a plugin), `type` (`string`, `number`, `boolean`, `enum` with `values`, or `json` with a `parser`), `default` (which MUST pass the setting's own check), `label`, and optionally `env` (a variable of the framework or of a plugin, CFG-01), for a number `min` and `max` (a value is then a whole number within them), and `description`, `group`, `scope` (`global` by default, or `tenant`), `public` and `secret` (never both). A bad declaration is `CORE_SETTING_INVALID`. A key declared twice is `SETTINGS_DUPLICATE_KEY` at boot. Any route or service call with an undeclared key is `SETTINGS_UNKNOWN_KEY` (404).
- **SET-02** There is one way to write a value: `GET /api/v1/settings/settings`, `GET .../settings/:key`, `PUT .../settings/:key` with `{ value }`, validated against the declaration (`SETTINGS_INVALID_VALUE`, 422), and `DELETE .../settings/:key`, which goes back to the default. The entity `settings.Setting` has no generated routes.
- **SET-03** A `secret` value MUST be encrypted at rest (SEC-08). It MUST never be returned: a read shows `"********"` and `hasValue`. It MUST never appear in audit data. Writing one needs `settings.manage`.
- **SET-04** A `tenant` setting has a value for each tenant. A read falls back to the global value, then to the default. A tenant never sees another tenant's value. A `global` setting MUST be changed only outside a tenant (or in the nil tenant): from inside a tenant it is `SETTINGS_SCOPE_REFUSED` (403), so one tenant never changes what all tenants read.
- **SET-05** Services read through `settings.get(def, { tenantId })`, typed by the declaration. Reads are cached under the tag `settings` and invalidated after commit (DATA-13). What holds while nobody has stored a value is the variable that `env` names, when the server was given one that passes the setting's own check, and the default of the declaration otherwise. When the cache fails, a read falls back to the database, and then to that. A read inside a transaction of the caller uses that transaction and not the cache, so that a service which sends inside a write (NTF-01) can read its options there. A package that must work without the settings plugin reads with `readSetting(services, def, { tenantId })` of `@bieberkit/core`, which answers the same way. A service of a plugin that has options declares the framework service `settingReader` in its `deps` and asks it at each use, outside a transaction; `createTestApp({ settingValues })` gives it stored values without the settings plugin. A refusal of the container other than "not registered" is thrown, never taken for "no settings plugin". A `json` setting that is a list can give `values`, what an item may be. A view of a setting says its `env`, whether that variable gives another value than the declaration's own default (`fromServer`: a server reads its variables with their defaults filled in, so one that is set to that default reads the same), and `min` and `max`; its `default` is what a reset goes back to.
- **SET-06** A change or a reset writes `settings.setting.updated` or `settings.setting.reset` with the key, the old value and the new value (the key only, for a secret) in the transaction of the change.
- **SET-07** `GET /api/v1/settings/public` returns the `public` settings without a session, with the cache headers of a public GET (API-09). `GET /api/v1/settings/look` answers, without a session and without a cache, only the stored values that say how the admin looks (UI-33): texts, and the sentence of the sign in as an object by language tag. A picture that is kept in a setting as a `data:` address is answered as `/api/v1/settings/look/<logo|logo-dark|favicon>?v=<version>`, which `GET /api/v1/settings/look/:name` serves without a session as the picture itself, kept for ever by the browser because the version changes with the picture; `GET /api/v1/settings/public` answers the same address for these keys.
- **SET-08** `GET /api/v1/settings/system` and `POST /api/v1/settings/system/test-mail` need `settings.system` and are refused inside a tenant (`SETTINGS_SCOPE_REFUSED`, 403): what they say is of the whole server. The server makes the report in the framework service `system`. A variable that is a secret, by its declaration or by a name such as `*_TOKEN`, `*_KEY`, `*_PASSWORD` or `*_DSN`, says only whether it is set, and the login of an address is left out of every value and every reason (CFG-05, SEC-09). A service that does not answer within five seconds is down. The test mail goes at once, without the queue, to the address of the person who asks and to no other, at most five times in ten minutes (`AUTH_ACTION_LIMITED`, 429); a refusal of the mail server is answered with its reason. Nothing of the report can be changed from it: those values are set where the server is started (CFG-08).

### 12.4 Notifications (slice S3)

- **NTF-01** The `notifier` service sends `{ to, title, body, level, category, link, data, channels, dedupeKey, expiresAt }` in the transaction of the caller when one is open. `to` is a user id, up to 100 user ids, or `{ role }` in the tenant of the request. A role with more than 100 holders writes the outbox event `notifications.expand`, and its job sends in batches of 100 after commit. An unknown role is `NOTIFICATIONS_ROLE_UNKNOWN` (404), a bad input `NOTIFICATIONS_INVALID` (400). Every user id of `to` is a user that exists and is not deleted, and in a tenant it also holds a role there: otherwise `NOTIFICATIONS_RECIPIENT_UNKNOWN` (422), and nothing is written (ADR 0042). A holder of a large role whose account is gone is skipped by the job.
- **NTF-02** A notification has `level` (`info`, `success`, `warning`, `error`), `category` (default `general`), `link`, `data` (JSON), `dedupeKey` (unique for each user) and `expiresAt`. A second send with the same `dedupeKey` to the same user does nothing.
- **NTF-03** The signed-in person has `GET /api/v1/notifications/me` (filters `unread` and `category`, newest first, keyset cursor, page of at most 100, `withTotal`), `GET .../me/unread-count`, `POST .../me/:id/read`, `POST .../me/read-all` and `DELETE .../me/:id`, under `notifications.read-own`, `.update-own` and `.delete-own`. Another person's notification is `NOTIFICATIONS_NOT_FOUND` (404). An expired notification is not shown.
- **NTF-04** `GET` and `PUT /api/v1/notifications/me/preferences` hold, for each category and channel (`in-app`, `mail`), whether it is on. A missing preference is on. The `public` setting `notifications.channels.mail` (on) turns the mail of notifications off for everybody: the bell still gets them, the mail of accounts is not changed, and the window of UI-30 says so instead of offering the mail. A send honours the preference of each channel; mail is a `mail.send` outbox intent, sent after commit (M-01).
- **NTF-05** The job `notifications.prune`, on the schedule `17 3 * * *`, deletes read notifications older than the days of the setting `notifications.retention-days`, which starts from `NOTIFICATIONS_RETENTION_DAYS` (default 90, SET-05), and every expired one. A module contributes schedules as `schedules: [{ job, cron, input? }]`, and the scheduler role runs them under the lock of Q-07.
- **NTF-06** Each created notification emits `notifications.created` with its id, user, level and category, for the realtime layer of M2.4.
- **NTF-07** Support keeps `list`, `get` and `delete` of the entity under `notifications.read` and `notifications.manage`; creating is `POST /api/v1/notifications/send` under `notifications.send` (202, `{ created, queued }`). Each change by a person or a job is audited as `notifications.<noun>.<verb>`. The support list is of the whole system: a request that names a tenant reaches no row of it (ADR 0042).

### 12.5 Media (slice S4)

The logic is in the `media` service of the plugin; the routes under `/api/v1/media` are thin over it, and `media.Media` and `media.Folder` are tenant entities with no generated routes. Every change writes its audit entry `media.file.<verb>` or `media.folder.<verb>` in its transaction (BPL-05), and every list uses a keyset cursor with a page of at most 100 (BPL-06).

- **MED-01** `POST /api/v1/media/media` takes `filename` (one safe path segment with an extension), `contentType`, `size`, `visibility` (`private` by default, or `public`), `alt`, `description` and `folderId`. The visibility is fixed when the record is made and is the key prefix of S-05: the object lives at `<visibility>/<tenant>/media/<id>/<filename>`. Nothing changes it later; another visibility is a new upload.
- **MED-02** `GET .../media/:id/url` answers `{ url, expiresAt }` for a `ready` file: the public URL of a public file, a signed URL of five minutes for a private file, and, on a disk that cannot sign (none of the disks of the framework), the URL of `GET .../media/:id/content`, which streams the file after the permission check with its verified type, `X-Content-Type-Options: nosniff` and `Content-Disposition: attachment`, and answers a `Range` as S-07 says, auditing a download once, at its first byte. A private file never gets a public URL. A file that is not `ready` is `MEDIA_NOT_READY` (409).
- **MED-03** `DELETE .../media/:id` removes the record and writes the outbox event `media.file.deleted` with the path in the same transaction; a subscription (BPL-04) gives it to the job `media.delete-object`, which deletes the object after commit, retries up to 10 times and is left dead on a final failure. The job `media.prune-pending`, on the schedule `41 * * * *`, deletes the records still `pending` after `MEDIA_PENDING_TTL_HOURS` (default 24) in every tenant, with their objects, through the same event (`media.file.expired`).
- **MED-04** Confirm stores the SHA-256 of the bytes (`checksum`, hex), read from the storage before the transaction. `PATCH .../media/:id` changes `alt`, `description` and `folderId` only; any other field is a validation error, and an unknown folder is `MEDIA_FOLDER_NOT_FOUND` (404).
- **MED-05** Folders are `bk_media_folders`: `GET /api/v1/media/folders?parentId=`, `POST` (`name`, `parentId`), `PATCH .../:id` (renames with `name`, moves with `parentId`, `null` for the top, or both) and `DELETE .../:id`. A folder is not moved into itself or into a folder that it holds (`MEDIA_FOLDER_CYCLE`, 422), the eight levels count for the deepest folder that it holds, and two moves at once cannot make a ring. A move is audited as `media.folder.moved`. A name is unique inside its parent (`MEDIA_FOLDER_NAME_TAKEN`, 409), a folder is at most 8 deep (`MEDIA_FOLDER_TOO_DEEP`, 422), and a folder with files or folders is not deleted (`MEDIA_FOLDER_NOT_EMPTY`, 409). Files have the `tags` feature (MOD-13).
- **MED-06** `GET /api/v1/media/media` filters by `q` (a prefix of the filename in any case), `kind` (`image`, `video`, `audio`, `document`, `other`, from the type), `folderId`, `status`, `visibility`, `sizeMin`/`sizeMax` and `createdFrom`/`createdTo` (on the UUIDv7 id), newest first, with `withTotal`. The list is ordered by `sort`: `newest` (default), `oldest`, `name` (without case) or `largest`, with a keyset cursor that belongs to its order (`DATA_CURSOR_INVALID` for another). `unfiled=true` gives the files that are in no folder, and is not given with `folderId`.
- **MED-07** `MEDIA_MAX_SIZE_MB` (default 25), `MEDIA_ALLOWED_TYPES` (MIME types; default the images, PDF, text, CSV and Office types) and an optional `MEDIA_TENANT_QUOTA_MB` are checked when the record is made and again before a signed upload URL is given: `MEDIA_TOO_LARGE` (413), `MEDIA_TYPE_REFUSED` (422), `MEDIA_QUOTA_EXCEEDED` (422). The quota counts the `pending` and `ready` files of the tenant, summed by the database. The check before the URL reads the primary database, so records that were made at the same moment and pass the quota together do not all get a URL. Each of these, with `MEDIA_PENDING_TTL_HOURS`, `MEDIA_IMAGE_WIDTHS`, `MEDIA_IMAGE_FORMAT` and `MEDIA_AUDIT_DOWNLOADS`, is also a `global` setting of the group `media` (`media.upload.max-size-mb`, `media.upload.allowed-types`, `media.quota.tenant-mb` where 0 is no quota, `media.upload.pending-hours`, `media.images.widths`, `media.images.format`, `media.audit.downloads`) that starts from its variable (SET-05): what an administrator stores holds from the next request or job, within the same bounds. `GET /api/v1/media/limits` (`media.upload`) answers `maxBytes`, `allowedTypes`, `quotaBytes` (`null` without a quota) and `usedBytes`, so that a client can say the limits before a file is refused. The check of the content of the storage (S-02) applies on top: `MEDIA_MAX_SIZE_MB` is the size limit of an upload, in the place of the 25 MB default of the storage, and `MEDIA_ALLOWED_TYPES` takes only types that the storage can check, so that another one, such as SVG, stops the boot.
- **MED-08** A file is `pending`, `ready` or `rejected`. Confirm makes it `ready` with the size and the type that the storage verified, and emits `media.file.confirmed` with `{ id, path }` for a scanner (S-02). Bytes that the storage refuses leave the record `rejected` (audited, kept) with no object, and answer `STORAGE_UPLOAD_REJECTED` (422). Confirming a file that is not `pending` is `MEDIA_NOT_PENDING` (409), and a ready file gets no second upload URL (`MEDIA_ALREADY_READY`, 409).

### 12.6 Audit log (slice S5)

The `audit-log` plugin only reads: its four routes are `GET`, and the application role cannot change or delete an audit row (DATA-25). Every list uses a keyset cursor with a page of at most 100 and `withTotal` (BPL-06).

- **AUD-01** `GET /api/v1/audit-log/entries` filters by `from` and `to` (on `at`), `action` (exact, or a prefix when it ends in `*`), `entity`, `recordId`, `actorId` and `requestId`, newest first.
- **AUD-02** `GET .../entries/:id` returns one entry. An entry carries `actor` (`id`, `name`, `email` from the auth tables), or `null` when the system wrote it. An unknown entry, or one of another tenant, is `AUDIT_NOT_FOUND` (404).
- **AUD-03** `GET /api/v1/audit-log/export?format=csv|ndjson` takes the filters of AUD-01 and streams the entries by keyset pages, at most the rows of the setting `audit-log.export.max-rows`, which starts from `AUDIT_LOG_EXPORT_MAX_ROWS` (default 100 000, SET-05). When more match, the answer carries `X-Export-Truncated: true`. A CSV cell that starts with `=`, `+`, `-`, `@`, a tab or a carriage return starts with `'` (IO-04). The export writes `audit-log.entries.exported` with its format and filters before the first byte. Permission `audit-log.export`.
- **AUD-04** `GET .../audit-log/actions` returns the distinct actions in order, cached for 60 seconds.
- **AUD-05** In a tenant, every read sees the entries of that tenant only. Without a tenant, or in the nil tenant, a reader sees every tenant.
- **AUD-06** Retention is `bieberkit audit:prune --before <date>`, on `MIGRATE_DATABASE_URL` only. It prints the count of entries before the date and deletes them only with `--yes`, in one transaction that also writes `audit.pruned` with the date and the count. On SQLite the append-only trigger is lifted and made again inside that transaction. No route and no job of the application deletes audit rows.

### 12.7 Security policies (slice S6, first part)

The policies of sessions, second factors and networks are settings of the group `security`, declared by `@bieberkit/auth` and read on every request through the `PolicyReader` port that the server fills from the settings service (ADR 0031). A change shows within two seconds, because the server keeps the policy for that long, and needs no restart. If the settings cannot be read, the last good policy is used, and with none the request fails (`getStrict` of the settings service). Their keys are kebab-case, as every setting key is. Each default is what a single person gets: nothing is asked of them.

- **POL-01** `security.session.idle-minutes` (0, off), `security.session.absolute-hours` (0, the lifetime of Better Auth) and `security.session.max-concurrent` (0, off). A session older than the absolute limit, or without a request for the idle time, is refused with `AUTH_SESSION_EXPIRED` (401). At sign in the oldest sessions beyond the maximum are revoked and the new one stays. The idle time is the `updatedAt` of the session, which a request writes at most once a minute. Overrides per role are not part of this slice.
- **POL-02** `security.mfa.required-for-all` (off) and `security.mfa.grace-days` (7). A user without a second factor may sign in until the grace ends, counted from the later of the day the rule was turned on (`security.mfa.required-since`, which the settings service writes) and the account. `GET /api/v1/users/me` then carries `mfaEnrolBy`. After the grace the cookie is refused with `AUTH_MFA_ENROL_REQUIRED` (403); the native auth routes still work, so the user can enrol.
- **POL-03** `security.network.admin-allowlist` (empty, no limit) is a list of CIDR ranges, IPv4 or IPv6. A role flagged `ipRestricted` (auth migration 0.7.0, shown and set by the roles routes) can be used only from those ranges. The address is the one resolved through `TRUST_PROXY`. With a list set, an unknown or malformed address is refused: the check fails closed. A refusal is `AUTH_NETWORK_DENIED` (403) and is audited as `auth.network.denied`.
- **POL-04** `security.sign-in.notify-new-device` (on). The first sign in from a device that a user has not used before, when they have used another, sends a mail (`sendNewDevice`). A device is the hash of its user agent, kept in `bk_auth_known_devices` (auth migration 0.7.0). A failure of the notice never refuses the sign in.
- **POL-05** Every policy has a validated range (a lifetime of at most 365 days, a CIDR list). A declaration may carry a `guard`. A change that the guard says would lock out the person who makes it is refused with `SETTINGS_SELF_LOCKOUT` (409): an allowlist without their own address, or the rule for everyone while they have no second factor.

### 12.8 Managed identities and delegated administration (slice S6, second part)

- **IDN-02** A user whose `source` is not `local` is managed by that provider. The users routes refuse to change its name, email and disabled state with `USERS_MANAGED_EXTERNALLY` (409), also for the signed-in person on `PATCH /users/me`, unless the caller holds `users.override-external`. Local roles can still be given. Changes that touch no managed field are not refused.
- **IDN-03** The user service gives provider plugins `upsertExternalUser` and `setExternalDisabled`. A source is `sso:<provider>` or `scim:<provider>` and an external id has 1 to 255 characters (`USERS_EXTERNAL_INVALID`, 400). An identity is found by `(source, externalId)`. A new user is verified, has no password and signs in only through the provider. An email that another user holds is `USERS_EMAIL_TAKEN`, so a provider cannot take over an account. Disabling ends the sessions and keeps the last active administrator (`USERS_LAST_ADMIN`). The audit entries are those of a local change, written by the system, and name the provider in `data.provider`.
- **ROL-08** A role is created, changed or assigned only with permissions that the actor holds (`ROLES_ESCALATION`, 403, audited). The administrator role is exempt, and a system role is not given by anybody else.
- **ROL-09** A role can be given to a user for one group only (`groupId` on `POST .../roles/:id/assign`). The project puts users in groups with `PUT /api/v1/users/users/:id/groups` or `groups` on create, 1 to 50 groups of 1 to 120 characters, and the framework knows no organization model. A caller whose roles with `users.*` permissions are all limited to groups sees and changes the users of those groups only: a user outside them is `USERS_NOT_FOUND` (404), and a new user or a move must stay inside them (`USERS_OUT_OF_SCOPE`, 403). A role given without a group, the administrator role and an API key are not limited. Auth migration 0.7.0 adds `bk_auth_user_roles.scope_group` and `bk_auth_user_groups`. A change of groups is audited as `users.user.groups-changed`.

### 12.9 Audit for an enterprise (slice S6, third part)

- **AUD-07** `AUDIT_LOG_MIRROR=true` (default off) writes every audit entry to the outbox in the transaction that wrote it, and a worker job logs it after commit as one structured line with `audit: true`, so a log shipper delivers it to a SIEM or to storage that the database administrator cannot change. The line goes through the logger, so SEC-09 redaction applies, and the entry already had its personal data masked. The request never waits for it.
- **AUD-08** `GET /api/v1/audit-log/entries` and `GET .../export` take `after=<entry id>` and then read oldest first, each entry once. `meta.nextAfter` is the id to resume from. `after` and `cursor` together, or an `after` that is not an id, are `AUDIT_AFTER_INVALID` (400).
- **AUD-09** `POST /api/v1/audit-log/holds` places a hold on an entity, a record or an actor, with a reason, `GET` lists the active ones (`status=released|all` for others) and `DELETE .../holds/:id` releases one by a mark, so its row stays. Permission `audit-log.hold` to place and release, `audit-log.read` to list. A hold covers the entries that match every field it sets, in its tenant, or every tenant when placed outside one. `audit:prune` never deletes an entry under an active hold and says how many it kept (`kept` in its data and in its text). Placing and releasing are audited (`audit-log.hold.placed`, `audit-log.hold.released`). At most 200 holds are active at once (`AUDIT_HOLD_LIMIT`, 409). The table `bk_audit_holds` is a framework table (data migration step 0.5.0, ADR 0032).

### 12.10 Operations of the base plugins (slice S6, last part)

- **OPS-01** The routes of the six plugins that send mail or remove data honor `Idempotency-Key` (§13.1). A `DELETE` route may declare `idempotent: true` as a `POST` route does, and an answer with no body, such as a 204, is replayed.
- **OPS-02** Sensitive actions are limited per actor as well as per address (AUTH-06): invitations (20 in 15 minutes per administrator, with the limits of reset mail and MFA reset of USR-09 to USR-11) and the audit export (10 in 15 minutes per person). Over the limit the answer is 429 with `Retry-After`, `USERS_RATE_LIMITED` or `AUTH_ACTION_LIMITED`. `audit:prune` runs from the command line on the migrate role and has no actor to count.
- **OPS-03** `GET /api/v1/settings/export` (permission `settings.read`) lists the values stored in the scope of the caller, with `{ key, secret: true }` for a secret and never its value. `POST /api/v1/settings/import` (permission `settings.manage`, `?dryRun=true` to only report) applies such a file. Each entry answers `created`, `updated`, `unchanged`, `skipped` (a secret) or `invalid`; any invalid entry refuses all of them with `SETTINGS_IMPORT_INVALID` (422) and the report.
- **OPS-04** A media object has the key `<visibility>/<tenant>/media/<id>/<name>`, so a tenant's files are reached by prefix. `MEDIA_AUDIT_DOWNLOADS=true` (default off) writes `media.file.downloaded` when a private file is read through its URL or its content route.
- **OPS-05** The lists of users, media and the audit log are tested with 100 000 rows on the three dialects: the plan of the list and of each filter does not read the whole table, the first page answers inside a bound, and no list runs `COUNT(*)` unless `withTotal` is asked for. The audit log has indexes for its filters (action, record, actor, request: data migration step 0.5.0), and the users list for the sort by name and, on PostgreSQL, for the prefix search (auth migration 0.7.0).
- **OPS-06** Each plugin has an operations section in `docs/modules/plugins.md`: what to back up, what each policy does, the audit action names, the retention knobs and how to run `audit:prune`.

## 13. HTTP API

The API is REST over JSON on Fastify 5, described by an OpenAPI 3.1 document generated at build time. Entity routes are generated from `api` settings, and custom routes use the same validation and permission helpers.

### 13.1 Conventions

| Concern | Convention |
| --- | --- |
| Base path | `/api/v1/<module>/<resource>`, for example `/api/v1/crm/customers` |
| Versioning | Major version in the path. Breaking changes need a new major path, old one kept for one framework major |
| List | `GET` with `page` and `pageSize` (default 25, max 100), or `cursor` for large tables |
| Sorting | `sort=-createdAt,name` |
| Filtering | `filter[tier][eq]=gold`, `filter[createdAt][gte]=2026-01-01`. Operators: `eq`, `ne`, `in`, `lt`, `lte`, `gt`, `gte`, `null`. Only fields declared `filterable()` or `sortable()` are accepted, and both imply an index (DATA-07). A value that no column can hold, such as a day that does not exist, is refused with 400 (SEC-04). Text search uses `q=` and the search contract (section 15.7) |
| Relations and fields | `include=owner`, `fields=code,name` |
| Success body | `{ "data": ..., "meta": { "page", "pageSize" } }`, plus `total` only when `withTotal=true` (DATA-11) and `nextCursor` for cursor lists |
| Errors | RFC 9457 `application/problem+json` with `type`, `title`, `status`, `detail`, a stable `code` and `traceId` |
| Validation errors | Problem with `errors: [{ path, code, message }]` |
| Idempotency | `Idempotency-Key` header honored on `POST` and `DELETE` for routes that declare `idempotent: true` |
| Dates | ISO 8601 in UTC |
| Naming | camelCase in JSON, snake\_case in the database |

### 13.2 Requirements

- **API-01** Every route declares input schemas (params, query, body) and a response schema. Responses are serialized through the schema, so fields not in it never leak.
- **API-02** Every route declares a permission or is explicitly marked `public: true`. `bieberkit check` fails on routes with neither.
- **API-03** Request body limit defaults to 1 MB. Uploads go directly to storage through signed URLs (section 15).
- **API-04** Every response carries `x-request-id`. Incoming trace context headers are honored.
- **API-05** Server timeouts: a request has 30 s to arrive, body included (`HTTP_REQUEST_TIMEOUT`, 408), and what its handler takes is not counted; a mount that takes files has its own time, 10 minutes by default; keep-alive timeout above the load balancer idle timeout.
- **API-06** `openapi.json` is served in development. In production it is served only when `API_DOCS_PUBLIC=true` or to users with the `system.api-docs` permission.
- **API-07** The project client package is regenerated from `openapi.json` on every `bieberkit build`, and CI fails when the committed client is out of date.

### 13.3 HTTP caching and composition

- **API-08** `GET` responses carry an `ETag`. Conditional requests with `If-None-Match` return 304 without a body. The tag of a record is `W/"<version>-<digest of the answer>"`, so that a caller whose fields changed gets the record again, and `If-Match` reads the version in it (API-13).
- **API-09** Endpoints marked `public: true` and `cacheable` send `Cache-Control` with `s-maxage` and `stale-while-revalidate`, and cache tags for purging.
- **API-10** Site composition endpoints (`/api/v1/site/pages/:slug`, `/api/v1/site/layout`) return everything one page needs in a single call: content, menus, SEO fields, related items. They are cached by tag and purged on publish, so a server-rendered page normally costs one cached API call. They serve public content only. Anything personal to a signed-in visitor comes from separate endpoints that are never cached publicly.
- **API-11** HTTP/2 or HTTP/3 and compression are terminated at the load balancer, not in Node.js.

* **API-12** Calls from the site server carry a service token (`SITE_SERVICE_TOKEN`) and forward the visitor's IP address and session cookie. The API rate-limits by the forwarded IP, and relaxes the Fetch Metadata CSRF check only for requests with a valid service token arriving from the internal network.

- **API-13** Optimistic concurrency: every entity has a `version` column. Updates and transitions MUST send `If-Match` with the ETag or `version` they read, and a stale write returns 412 with the current record, so two editors never silently overwrite each other. The current record is a read: it has the fields that the caller may read, and only `id` and `version` for a caller who may not read it (AUTHZ-03).
- **API-14** Bulk endpoints (`POST /<resource>/bulk` for update, delete and transitions) accept up to 500 ids, check permissions and conditions per row, run in one transaction for 100 rows or fewer and as a queued job above that, and report per-row results. A call above 100 rows is answered `202` with the id of the job and its `Location`; the job runs as the same principal, asks the authorizer again, and its owner reads the per-row results at `GET /api/v1/_jobs/:id` (Q-10, Q-15).
- **API-15** An aggregate endpoint (`GET /<resource>/aggregate?groupBy=&sum=&count=`) serves dashboards. It applies the same tenant filter, permission conditions and field masks as lists, and only allows fields declared `aggregatable()`.
- **API-16** Deprecated endpoints and fields send `Deprecation` and `Sunset` headers and are listed in the OpenAPI document.

* **API-17** Bulk payloads carry the `version` of each row (API-13), and rows with a stale version are reported as conflicts. Imports declare their conflict policy explicitly: skip, overwrite or fail.

### 13.4 Request pipeline

Every request passes the same stages in the same order. Core implements them as Fastify hooks, so no route can skip a security step.

1. Request id, trace context and request timeout start.
2. Client IP resolution through `TRUST_PROXY`, or from the site service token (API-12), followed by a coarse per-IP rate limit generous enough for many users behind one carrier-grade NAT address.
3. Authentication by session cookie or API key.
4. Per-user and per-API-key rate limits. Login endpoints apply their per-account limit right after body parsing.
5. Tenant resolution (DATA-19).
6. CSRF check for cookie-authenticated unsafe methods (SEC-03).
7. Body parsing within the size limit, then schema validation by Ajv.
8. Authorization: the route permission first, then the CASL ability for the subject and its conditions.
9. The handler calls a service inside a request-scoped unit of work (MOD-16). Data, audit entries and outbox rows are written in one transaction, which commits before the response is built.
10. Response serialization through the schema, with field masks applied (API-01, AUTHZ-03).
11. ETag and cache headers (API-08, API-09).
12. Logs and metrics are emitted when the response finishes. Side effects run later from the outbox (section 7.5).

- **REQ-01** Plugins add hooks only at named stages (`afterAuth`, `beforeHandler`, `afterHandler`, `onResponse`). They cannot reorder or remove core stages.
- **REQ-02** A failure at any stage stops the pipeline and returns an RFC 9457 problem. No later stage runs.

### 13.5 Site composition

- **COMP-01** Plugins contribute composition fragments (`fragments` of a module, made with `defineFragment({ name, on, tags, load })`): menus from `menus`, SEO fields from `seo`, page content from `pages`.
- **COMP-02** A composition endpoint (API-10) runs only the fragments a route asks for, in parallel, each with its own cache tags.
- **COMP-03** Fragments return public data only and declare their tags, so a publish event purges exactly the pages that used the changed data.

## 14. Authentication and authorization

Better Auth handles identity and sessions. CASL evaluates permissions per request. Roles are data, permissions are code.

### 14.1 Authentication

- **AUTH-01** Browser sessions are server-side, referenced by a `__Host-` cookie that is `HttpOnly`, `Secure` and `SameSite=Lax`. Tokens are never stored in `localStorage`. The cookie is named `__Host-bk_session`, with `Path=/` and no `Domain`, set through `advanced.cookies.session_token`. `useSecureCookies` stays off, because it prefixes `__Secure-` and breaks the `__Host-` name (ADR 0012).
- **AUTH-02** Session storage uses the database by default and Valkey when `REDIS_URL` is set, so every web replica sees every session. The database always holds the session (`storeSessionInDatabase`), so a Valkey that loses its data signs nobody out, and the Valkey of sessions is the one with `noeviction`.
- **AUTH-03** Supported methods: email and password, magic link, OAuth and OIDC providers, TOTP, passkeys. A server always turns TOTP on, under the name of `admin.brand.name` or of the project, so a person can set it up with no configuration. Magic link MUST NOT be turned on while a session that it makes can pass `requireMfa` without a code: Better Auth asks for the second factor after a password sign in only. Organizations and teams through the Better Auth organization plugin in the `saas` template.
- **AUTH-04** Passwords: minimum 8 characters, 15 or more recommended in the UI, no composition rules, optional breached-password check. This follows OWASP ASVS 5.0.
- **AUTH-05** A second factor is required only where it is asked for: of the holders of a role flagged `requireMfa`, or of everyone with `security.mfa.required-for-all` (POL-02). No role has the flag by default, the administrator role included. Turning the second factor on MUST end every other session of the account, because the factor is a mark of the account and not of a session.
- **AUTH-06** Login, OTP, magic-link and password-reset endpoints are rate limited per IP and per account. A password that is set through a link MUST end every session of the account. A reset or invitation link is stored under the hash of its token (`reset-password:h:<SHA-256 in base64url>`), so a copy of the database or of Valkey holds no live link; a link made before the hash was kept is accepted until it ends.
- **AUTH-07** Machine clients use API keys from the `api-keys` plugin. Keys are shown once, stored hashed, scoped to permissions, and expire.
- **AUTH-08** Better Auth is pinned to 1.7.16 or later, and its security advisories are watched by a dedicated Renovate rule that skips the release-age delay.

* **AUTH-09** Better Auth connects through a BieberKit adapter on top of MikroORM that joins the request's transaction, so signup writes its user, audit and outbox rows atomically (section 7.5). Its tables are part of the BieberKit schema and migrated as versioned steps of `@bieberkit/auth` (DATA-24), so auth and application data share one migration history. The mechanism is Better Auth's own Kysely adapter over `em.getKysely()` of the current request, reached through a request-scoped proxy (`AsyncLocalStorage`) where a nested `db.transaction()` joins the outer transaction. The Phase 0 spike confirmed it on PostgreSQL, MySQL and SQLite (ADR 0012).

- **AUTH-10** Better Auth is configured to fit the pipeline: client IP comes from the `TRUST_PROXY` resolution (never a raw `X-Forwarded-For`), rate-limit counters live in Valkey or the database (never per-process memory), tables and columns map to snake\_case, and user ids use the DSL's UUID type so foreign keys from `created_by` match. A CI job compares Better Auth's expected schema with the BieberKit entities on every Better Auth upgrade and fails on drift. The organization plugin of Better Auth is not loaded: tenants and members are ours (ADR 0021), the tenant is resolved for each request (DATA-19) and is never persisted in the session, which has no column for it. The pipeline sets the trusted header `x-bk-client-ip` after removing any incoming one, and Better Auth reads only that header. No column is named `<entity>_id` on the table of that entity, because MikroORM reads it as the primary key (Better Auth's `account.accountId` is stored as `external_account_ref`). The id generator stays set, and the UUID type throws on a string that is not a UUID. The drift job compares property presence, nullability and uniqueness (ADR 0012).

- **AUTH-11** Better Auth is pinned to an exact version (1.7.27 was tested, the minimum is 1.7.16), and its telemetry stays off (ADR 0012).

### 14.2 Authorization model

| Concept | Defined in | Example |
| --- | --- | --- |
| Permission | Code (entity, module, plugin) | `crm.customer.update` |
| Role | Database, edited in the admin UI | `Sales manager` with a set of permissions |
| Condition | Code, attached to a permission | Only rows where `ownerId = currentUser.id` |
| Field mask | Entity `permissions.fields` | `email` readable only with `crm.customer.read-pii` |
| Tenant scope | Global data filter | Rows of the current tenant only |

- **AUTHZ-01** A CASL ability is built per request from the user's roles and cached for the request only.
- **AUTHZ-02** CASL conditions are translated into MikroORM query conditions, so list endpoints return only permitted rows instead of filtering after loading. BieberKit owns this translator. It reads CASL's condition tree (`rulesToAST`) and supports the operators `eq` (also `null`), `ne`, `in`, `nin`, `gt`, `gte`, `lt` and `lte` on entity properties, with the `and`, `or` and `not` nodes that CASL builds from several rules. Anything else throws `AUTHZ_UNSUPPORTED_CONDITION` before a query runs, so a list answers 403 and never widens. The tenant filter is AND-ed outside the translated condition (ADR 0013).
- **AUTHZ-03** Field masks apply to both reads (fields removed from responses) and writes (fields rejected in input). This holds for every entity that a call reaches, not only for the entity of its address: through `include`, a caller needs the read permission of the target (403 without it, also when no row is answered), gets `null` for a target outside its rows, and gets no masked field that it may not read; through inline lines, see MOD-09 (ADR 0047).
- **AUTHZ-04** Default deny: a route without a matching permission returns 403.
- **AUTHZ-05** Role and permission changes, impersonation, `asSystem()` calls and failed authorization attempts are written to the audit log. Unsupported conditions are written too.

- **AUTHZ-06** A condition uses one operator per field from the AUTHZ-02 set and no `$or`, `$and` or `$not` inside it: "or" is several rules and "not" is an inverted rule. `bieberkit check` rejects other operators, dotted paths and unknown fields in declared conditions at build time (ADR 0013).

## 15. Queue, cache and storage services

Application code depends only on contracts. `.env` picks the driver, so switching from local development to production changes configuration, never code.

| Contract | Drivers | Library underneath | Production default |
| --- | --- | --- | --- |
| Queue | `sync`, `database`, `redis` | BullMQ for `redis`, BieberKit for `database` | `redis` |
| Cache | `memory`, `file`, `database`, `redis` | BentoCache | `redis` |
| Storage | `local`, `s3` (also R2, MinIO, GCS) | FlyDrive | `s3` |
| Mail | `log`, `smtp` | Nodemailer-compatible transport | `smtp` |

### 15.1 Queue

```ts
export const sendInvoice = defineJob({
  name: 'billing.send-invoice',
  queue: 'default',
  input: z.object({ invoiceId: z.uuid() }),
  retries: 5,
  backoff: { type: 'exponential', delayMs: 2000 },
  timeoutMs: 60_000,
  handle: async ({ input, ctx }) => { /* ... */ },
})

await queue.dispatch(sendInvoice, { invoiceId })
```

- **Q-01** Delivery is at least once. Handlers MUST be idempotent, and the framework passes a stable `jobId` to help. BullMQ keeps completed jobs for at least 1 hour and never uses `removeOnComplete: true`, so a redelivered outbox row cannot run twice. The attempt number is informational and is not a delivery count (ADR 0010).
- **Q-02** Job input is validated on dispatch and again on execution.
- **Q-03** Named queues `critical`, `default` and `reports` exist by default, so long jobs never block urgent ones. Workers choose queues with `--queues`.
- **Q-04** Failed jobs land in a dead-letter list visible in the admin UI, with retry and discard actions. The scheduler deletes one that died longer ago than the days of the setting `queue.dead-retention-days`, 30 by default, which starts from `QUEUE_DEAD_RETENTION_DAYS`.
- **Q-05** The `database` driver claims jobs with `SELECT ... FOR UPDATE SKIP LOCKED` on PostgreSQL, MySQL 8.4 and MariaDB. On SQLite it claims inside a `BEGIN IMMEDIATE` transaction, provided by the driver override of ADR 0008, which is safe because SQLite has a single writer.
- **Q-06** Jobs dispatched inside a database transaction are enqueued only after commit (outbox), so a rollback never leaves an orphan job. An outbox event may have several jobs, and a subscription to `*` is every event; the same job twice for one event is `QUEUE_SUBSCRIPTION_DUPLICATE`.
- **Q-07** Schedules run only in the `scheduler` role and take a distributed lock per tick, so a second scheduler cannot run the same tick twice. With every queue driver (`sync`, `database` and `redis`) the lock is a row in `bk_locks` of the database of the project, taken by an `UPDATE ... WHERE until < now` followed by a read of the owner, so the migrate role makes that table for each driver. A tick that fails is reported to the log and the next minute is ticked again (ADR 0010 named a Valkey lock for the `redis` driver; this replaces it).
- **Q-08** Valkey or Redis used for queues MUST run with `maxmemory-policy noeviction`. `bieberkit doctor` checks it. Cache data lives on a separate instance (CACHE\_REDIS\_URL) with an eviction policy and a TTL on every key, because Valkey applies one memory policy per instance and a full cache must never block jobs, sessions or rate limits.

* **Q-10** Every job carries the `tenantId` and the acting user or system actor of the code that dispatched it. Workers restore that context before running, so tenant filters, permission checks and audit entries behave exactly as in the original request.

- **Q-11** Every queue driver passes the shared contract suite: context restored (Q-10), `jobId` deduplication, retries with backoff, dead letters, delay, queue isolation, redelivery after a crash, exactly one run per job with two workers, throughput (ADR 0010), the result of a job (Q-15) and its timeout (Q-16).
- **Q-13** A worker on PostgreSQL MAY be woken by a notification that is sent in the transaction of the insert and delivered at the commit, so a job that another process adds starts at once. The poll stays as the fallback, and a source that cannot connect never stops the worker (ADR 0019).
- **Q-14** The `redis` driver is BullMQ on Valkey, imported only in `@bieberkit/queue/redis`. It passes the same contract suite as the other drivers, keeps the job ids that callers choose (Q-01), and gives a job of a worker that died to another worker. Its instance needs `maxmemory-policy noeviction` (Q-08).
- **Q-15** A handler may return JSON, which the queue keeps with the job (at most 1 MiB, for 7 days), and `queue.status(jobId)` answers where a job is, its result and its error, with the tenant and the user that dispatched it.
- **Q-16** At its `timeoutMs` a delivery fails and the `signal` of its handler is aborted. The next delivery waits until the handler has ended, for as long as the timeout and at most 10 seconds, and what a handler returns after its timeout is not kept (ADR 0071).

### 15.2 Cache

- API: `get`, `set`, `remember(key, ttl, fn)`, `forget`, `tags([...]).flush()`, `lock(key, ttl)`.
- **C-01** Keys are namespaced by `CACHE_PREFIX` and by tenant for tenant-scoped data.
- **C-02** `file` is per node and starts empty, because the generations of tags are in memory and a restart must not make a flushed value readable again. `memory` is per process. It is allowed in production only as a short-lived first level in front of `redis`, or as the only cache when APP\_SINGLE\_NODE=true (CFG-07).
- **C-03** `remember` prevents stampedes with a lock, so one caller computes while others wait.
- **C-04** The memory level in front of `redis` is a separate first level with a TTL of 5 seconds (DATA-13), never the BentoCache L1. Locks, tag generations and the claims of `Idempotency-Key` use `atomic` keys that skip it and go to the shared store (ADR 0016).

### 15.3 Storage

- API: `put`, `get`, `stream`, `exists`, `delete`, `copy`, `move`, `url`, `signedUrl`, `signedUploadUrl`.
- **S-01** Browsers upload through signed upload URLs: to the bucket, or on the local disk to the web role, which answers the URLs that the disk signs (ADR 0044). The API then confirms the upload and records it in the `media` plugin.
- **S-02** Uploads are checked for size, MIME type by content sniffing, and an allowed extension list. A virus-scan hook MAY run as a job.
- **S-03** Files are private by default. Public access is granted per file through `visibility: 'public'` or short-lived signed URLs.
- **S-04** `local` is allowed in production only with `APP_SINGLE_NODE=true`. It is its own bucket: signed URLs and the addresses of public files are paths below `/api/v1/_storage`. The signature covers the method, the file, the expiry, the content type, the size and the download name; an upload writes once; `public/` alone is read without a signature, and a file is served so that a browser never runs it (ADR 0044).
- **S-05** Visibility is a key prefix, `private/` or `public/`, on every disk, so it works on a local folder, S3 and R2 with no ACL. A file has one copy, and a public file is served by a bucket policy, a CDN or a static folder that allows `public/` only (ADR 0017).
- **S-06** A signed upload fixes the size and the content type of the file, and `confirmUpload` reads the first bytes and deletes the object when they are not what the extension says. The content type of a client is never kept for a ready file: a pending record holds it only to sign the upload, and confirm replaces it with the verified type.
- **S-07** The handler of the local disk answers `Accept-Ranges: bytes`, and a `Range` of one range of bytes with `206` and `Content-Range`, so a player can seek in a video: `bytes=a-b`, `bytes=a-` and `bytes=-n`. A range that starts past the end of the file is `416` with `Content-Range: bytes */size`. A header that it cannot read, another unit, several ranges and a request with `If-Range` get the whole file with `200`. The headers and the signature that guard a whole answer hold for a part. An S3 disk leaves this to the bucket. `byteRangeOf` of `@bieberkit/storage` reads the header, for the handler of the local disk and for the content route of `media`.

### 15.4 Mail

- **M-01** Mail is sent through the queue by default, so a slow SMTP server never delays a request.
- **M-02** Templates are React Email components with vi, en and zh variants, rendered by `@bieberkit/mail/react-email`. A language that a template lacks falls back to en and is reported. Block content renders into emails through the HTML serializer (CNT-05), given to the template as HTML (ADR 0060).
- **M-03** A message is checked when it is sent: addresses, names and the subject cannot hold a line break (no header injection), there are at most 50 recipients and 1 MiB for each part. A server that refuses a message for good is logged and reported and the job is not retried, and every other failure is retried with a backoff (ADR 0018).
- **M-04** The `log` driver writes no address and no body in production. In production a plain `smtp://` URL to a host that is not the loopback address is refused at boot unless it asks for TLS.

### 15.5 CPU-heavy work

- **Q-09** PDF rendering, spreadsheet import and export, and image transforms run in a `worker_threads` pool inside the worker role, so one heavy job never blocks the event loop of others.
- **Q-12** A pool task is a module that is named by a URL or an absolute path of the project, never by a user. A task that runs over its time, ends its thread or passes its memory limit costs that thread and no more: the others run, and the call fails with a stable code.

### 15.6 Realtime

- **RT-01** The web role offers Server-Sent Events at `/api/v1/events`, filtered by the user's permissions and tenant. The stream carries signals, never data: that an entity or a record changed (a record signal, sent to the people who may read that entity in that tenant, with the right checked again for each signal) or that something is for one person (a person signal, from `emitEvent(..., { realtime: { toUser } })`). The person reads the data through the API, which checks its own rights. An event with neither a record nor a target reaches no browser (ADR 0059).
- **RT-02** Events fan out across replicas through Valkey pub/sub, sent by the outbox dispatcher of the worker role after the queue took the row. The fan-out is best effort: it never fails or slows the dispatcher, a signal that is lost is not replayed, and the client reads again after a connect or a `reset`. Without Valkey, realtime is off (`404 REALTIME_OFF`, `realtime: false` in `/api/v1/_meta`) and the admin UI falls back to polling.
- **RT-03** The admin UI uses these signals to refresh lists, show notifications and invalidate TanStack Query caches.

* **RT-04** Event streams disable proxy buffering and send a heartbeat every 25 s so load balancers keep them open. HTTP/2 at the load balancer (API-11) avoids the browser limit of six HTTP/1.1 connections per origin.
* **RT-05** On shutdown, open streams are closed with a retry hint right after step 1 of section 19.4, so clients reconnect to another replica instead of holding the old one until the timeout.

### 15.7 Search

- **SR-01** Search is a contract (`SearchEngine`: `index`, `remove`, `query`) with a `database` driver by default (per-word prefix matching on a normalized copy of each searchable field: NFC, lowercase, Vietnamese diacritics removed, đ mapped to d. "nguyen lan" therefore finds "Nguyễn Thị Lan". A word is letters and digits, at most 64 characters; a record keeps at most 200 words and a query uses its first 8. Words are kept in the table `bk_search_tokens` with a plain index, which works on every dialect. A query reads the rows of the tenant and of the entities that have no tenant, only the entities that the caller names, and answers the newest records first: the data of a hit is read through the read path of its entity. A run of Chinese, Japanese or Thai text is one word. An optional pg\_trgm driver adds fuzzy matching on PostgreSQL). The filter `q` of a list is another feature (UI-11): the start of the whole text of one field (ADR 0061).
- **SR-02** Dedicated engines are plugins with their own drivers, which give the same `SearchEngine`. Fields marked `searchable()` (a string, an email or a text that is not encrypted) are indexed by the job `search.index` on every `created`, `updated` and `deleted` event of their entity. The job reads the record as it is now, so a job that runs again or out of order ends in the same words, and a record that is gone or soft-deleted loses its words. `reindex(entity)` indexes the rows that exist (ADR 0061).

### 15.8 Webhooks and integrations

- **WH-01** The `webhooks` plugin delivers selected events to external URLs, signed with HMAC-SHA256 and a timestamp, retried through the queue with exponential backoff, and logged per delivery. An endpoint belongs to a tenant and lists patterns (`*`, a name, or `x.*`); the list of endpoints is read page by page with a cursor; the call is a POST of JSON with `X-BieberKit-Event`, `X-BieberKit-Delivery` (the same on every attempt) and `X-BieberKit-Signature: t=<unix seconds>,v1=<hex>` over `<t>.<body>`. There are 8 attempts, waiting 10 s and doubling to an hour, a row of the log for each, and the eighth failure is dead. The secret is encrypted, shown once and never read back.
- **WH-02** Outbound webhook calls use the SSRF-guarded `http.fetch` helper (SEC-06).
- **WH-03** Inbound integrations (ERP, payment, e-invoice providers) are plugins that verify signatures and enqueue work instead of processing inside the request. `@bieberkit/plugin-webhooks` exports `verifySignature` for them: a time outside the tolerance, a wrong secret or a changed body is refused, in constant time.

* **WH-04** `http.fetch` applies default timeouts (5 s to connect, 30 s in total), retries only idempotent requests, and opens a circuit breaker per host after repeated failures.
* **WH-05** The job `webhooks.prune`, on the schedule `23 4 * * *`, deletes in every tenant the rows of the log of deliveries that are older than the days of the setting `webhooks.retention-days`, 30 by default, which starts from `WEBHOOKS_RETENTION_DAYS`.

### 15.9 Import and export

- **IO-01** Any entity with `api.list` can be exported to CSV or XLSX, and any entity with `api.create` can be imported, with the same field masks and permissions as the API.
- **IO-02** Imports run as queued jobs: upload through a signed link, a job that reads the headers and suggests a mapping, a dry run of every row, then the real run of the rows that passed. No file is read in a web request. The dry run is the write of each row, rolled back, so it refuses what the run would and leaves nothing behind. Each row of a run has its own transaction, which also moves the checkpoint, so a job that is delivered again, two workers at once and a cancel write nothing twice. Failed rows come back as a file of the format that was sent, with why. Why a row failed is said in the language of the admin that checked the file (`en`, `vi`, `zh`), with the columns named in it; a kind of data brings the sentences of its own refusals. Progress is asked for until realtime is built (RT-01).
- **IO-03** Imports match existing records by a declared natural key (`importKey`, for example `code`) to update instead of duplicate. The person chooses what happens to a record that exists: skip, overwrite or fail (API-17). Overwrite changes only the mapped columns that have a value, needs the right to change records, and reaches only the rows of that right, at the version that was read (API-13). Two rows of one file with the same key fail the second. A caller who may not read and write a masked key cannot match by it.
- **IO-04** Exported spreadsheet cells that start with `=`, `+`, `-` or `@` are escaped to prevent formula injection.
- **IO-05** An export runs in the worker as the person who asked, in their tenant. Their account, the permission, the rows and the fields are checked again then, so a right that was taken away while it waited ends it. A transfer is read only by that person in that tenant; for anyone else it does not exist. A link to its file is signed, lives 5 minutes, and is given only while the caller may still read every column and row of it; a caller with an API key gets only a file that a key with no more permissions made. Files are private and are removed with the record after `TRANSFER_RETENTION_HOURS`. The audit log says who exported which kind of data, how many rows and by which filters, and holds no value of a row or of a filter. At most `TRANSFER_MAX_ROWS` rows leave in one export. An export is CSV or XLSX, with headers in the language that is asked for; XLSX is written and read on a thread with its own memory (Q-09), and a file that someone sends is unpacked within a budget and only as far as its zip says. The query of an export is that of the list, checked when it is asked for (`docs/modules/transfer.md`). An import is held to the same rules, and its owner's rights are asked again as it runs, after every 100 rows at least. The file that was checked is the file that runs: it is moved away from the name that the upload link writes to, and its SHA-256 is compared. A file of an import is at most `TRANSFER_MAX_FILE_MB`, and a person has at most 5 imports that are not done. The limits are also the `global` settings `transfer.max-rows`, `transfer.max-file-mb` and `transfer.retention-hours` of the group `transfer`, declared by `@bieberkit/transfer` and registered by the server beside those of security: each starts from its variable and keeps its bounds (SET-05), and what is stored holds from the next import or export.
- **IO-06** The people of the `users` plugin are imported by name, email (the key), roles by their names and groups. There is no column of a password. Nobody gives more than they have (ROL-08), a manager of some groups reaches and makes people of those only (ROL-09), an email of somebody outside the reach of the caller fails its row, and an overwrite changes the name and adds roles and groups without taking any away. A new person waits for their invitation: the job `users.send-invitations` sends at most `USERS_IMPORT_INVITES_PER_MINUTE` (30) a minute for the whole deployment, and drops one whose person no longer waits or whose importer has no open account with `users.manage` in that tenant. These do not count in the limit of invitations of one administrator (OPS-02). How many of them are sent each minute is the setting `users.import.invites-per-minute`, which starts from `USERS_IMPORT_INVITES_PER_MINUTE` (SET-05).

### 15.10 Documents

- **DOC-01** A document is declared with `defineDocument` and contributed as `documents` by a module. A name is `<module>.<what>`, a label has at least English, and a template is a `file:` URL of a `.ts`, `.js` or `.mjs` module (a `.tsx` is refused: a thread cannot load it). A name declared twice, an entity that no module declares or an entity with no `api.get` stops the boot with `DOCUMENT_DEF_INVALID`. The permission of a document is added to the permissions of the app, so that the roles can hold it.
- **DOC-02** A request needs the permission of the document and a right to read the record, in the tenant of the request. A record that the caller does not reach does not exist for them (404, as in an entity route). A caller without the permission gets 403.
- **DOC-03** A render is a row of the table `bk_document_renders` (owner, tenant, document, record id, language, state, error code, file, expiry). It is made in the transaction of the request, and the job is queued after the commit through the outbox (MOD-16, never inside it).
- **DOC-04** The job runs on the queue `reports` as the person who asked: their account must still be open, and the permission, the record and the fields are asked again, so a right taken away while it waited ends it as `DOCUMENT_FORBIDDEN` (IO-05). The record is read with only the fields that they may read.
- **DOC-05** The PDF is rendered on a Q-09 thread, never on the event loop of the web or the worker role. It times out after 60 seconds; a template that throws, or a text with a character that no registered font holds, ends the render as `failed` with a stable code (`DOCUMENT_RENDER_FAILED`, `DOCUMENT_GLYPH_MISSING`). The stack goes to the log and never to the caller.
- **DOC-06** The file is `documents/<id>.pdf`, private, in the folder of the tenant. A render is read only by its owner in that tenant. The link is signed, lives 5 minutes, and is given only while the owner still holds the permission and reaches the record. A person has at most 5 renders that are not done; a PDF is at most 20 MB.
- **DOC-07** A render and its file are removed after `documents.retention-hours` (default 24, a `global` setting of the group `documents`, SET-05), by an hourly job. The file is removed first.
- **DOC-08** The audit log says who printed which document of which record, in which tenant, and holds no value of the record.

### 15.11 Custom fields

- **CF-01** An entity opts in with `customFields({ entity })` under `extends`. A name that is not `<module>.<Entity>` or a table over 40 characters is `DATA_EXTENSION_INVALID`; an entity that no module declares and a second opt-in of the same entity stop the boot. A record with no value reads `customFields` as `null`. A definition for an entity that did not opt in is `CUSTOM_FIELD_ENTITY_UNKNOWN` (422).
- **CF-02** A definition has a `key` (camelCase, 1 to 40 characters, not a field of the entity), a `label` by language (English needed), a `type` (`text`, `number`, `date`, `boolean`, `select`), `options` (1 to 50 values, `select` only), `required` and `position`. The pair entity and key is unique in a tenant, and a tenant sees only its definitions.
- **CF-03** A write of `customFields` through a record route, a bulk call or an import is checked against the active definitions of the tenant: an unknown key, a value of the wrong type and a `required` key with no value are refused with 400 and an issue at `body.customFields.<key>`. The check runs on a field that is sent.
- **CF-04** The rights are those of the record. The `read` and `update` permissions that `customFields` takes close the field in the answer, in a write and in the filter route. Without `read`, whoever reads the record reads the values, so `bieberkit check custom-fields` warns (`BK_CF_NO_FIELD_PERMISSION`) for each entity that opts in with no `read`.
- **CF-05** The filter is equality on one key of an active definition, through `GET /api/v1/custom-fields/:entity/records`, and answers the rows of the entity list with its rights. A match of more than 1000 records is `CUSTOM_FIELD_FILTER_TOO_WIDE`; any other operator, key or value is `CUSTOM_FIELD_FILTER_UNSUPPORTED`.
- **CF-06** Removing a definition archives it: the stored values stay and a value that is sent for the key must still fit its type. A purge removes the key from the values of the tenant in batches of 200, each in its own transaction, then deletes the definition, and is one audit entry with the entity, the key and the count, and no value.
- **CF-07** The admin has a definitions screen and the control of the widget `custom-fields`, with texts in en, vi and zh.

## 16. Admin UI and public site

Projects have two user interfaces. The admin UI is a single-page app for signed-in staff. The public site is rendered on the server, so search engines and social previews receive complete HTML.

### 16.1 Admin UI

The admin UI is a React single-page app that renders most screens from entity metadata, so a new entity gets list, form and detail screens without frontend code. It calls the API like any other client, which keeps authentication and authorization in one place.

- **UI-01** Stack: React 19.2 (19.2.4 or later), Vite 8, TanStack Router and Query. No React Server Components. Visual components come through a UI adapter (UI-10), Ant Design 6 by default.
- **UI-02** The shell loads `/api/v1/_meta`, which returns the entities, fields and permissions the current user may see. The shell draws its menu from these entities and from the admin parts of the build that the person may open (UI-35).
- **UI-03** Generic screens: list (filters, sorting, saved views, bulk actions, export), form (validation from the same schemas as the API), detail (tabs for related records, activity, audit history; the history tab comes from the `audit-log` plugin, UI-34). They use the page frame of UI-40: a delete names the record, a change of a form is saved or discarded from a bar, and the detail leads back to its list, to the page and the filters that it was opened from. The address of a list holds its search, filters, sort and page; its pages reach the first 10,000 rows, as far as the API reads by page number, and beyond them the list says to filter. A form starts from the record as it is now, not from one that the browser kept. A bulk change that runs in the background (API-14) says how it ended. A field, a choice and a move are said by name, which a plugin writes as `<plugin>.codes.field.<entity>.<key>` and `<plugin>.codes.value.<value>`, else as the words of the key; a date, a time, money and yes or no are written as the person reads them (UI-39). The page of a record that has no route that changes it, or that the person may not change, shows its values as text under its own name, with no field to fill in.
- **UI-04** Escape hatches: a field can use a custom widget, a generic screen can be replaced by a custom page, and plugins add pages and dashboard widgets. A plugin does it in its admin part (UI-34), in the slots of UI-35; the pages and widgets of a project are in `apps/admin/src` (section 16.6).
- **UI-05** Languages en, vi and zh are bundled. Dates, numbers and currency follow the user's locale. Vietnamese and Chinese labels come from the entity `label` and plugin translation files. The language is the one that the person chose in the header (kept in the browser), then the one that the admin is set to by the look of a part (UI-35), then the first language of the browser that is bundled, then English; the three dictionaries have the same keys and the same placeholders, which a test enforces. Money is formatted from the text that the API sends, so its digits are never rounded by a number. A refusal of the API that a person meets (`HTTP_CONFLICT`, `HTTP_FORBIDDEN`, `AUTHZ_DENIED`, `HTTP_VALIDATION_FAILED`, `DATA_VERSION_STALE`, `HTTP_INTERNAL`) has a text in each language, and another code shows the text of the server. Every field and every choice of an entity of a base plugin that the generic screens show has a written name in each language. A language says one thing one way: Vietnamese puts the tone mark of an open `oa`, `oe` or `uy` on the first vowel, and a test holds this and the names that were once written two ways. The name that a screen reader says for a control contains the text that is seen, in every language, so the admin does not let its component library put a space between two Chinese characters of a button. A test opens each base screen in Vietnamese and in Chinese: no key of a text is shown, the names agree, and nothing scrolls sideways at 360 px.
- **UI-06** Theme tokens (colors, radius, spacing, fonts, dark mode) are set in the `theme` key of `bieberkit.config.ts`, and every one of them is optional. The key is validated at build and at boot with every problem reported together (a color is a hex of 3 or 6 digits, the radius is 0 to 24 px, the spacing 2 to 8 px, `darkMode` is `auto`, `light` or `dark`). The server writes the resolved theme into the page of the admin as data and as CSS variables, so a change is a restart and not a build (UI-14). `darkMode` is the default of the project, `light` when it is not set. In the admin a person chooses Light, Dark or System; the choice wins over the default and is kept in the browser. The CSS variables carry both palettes under `data-theme`. The default font stack covers Latin, Vietnamese and Chinese scripts.
- **UI-07** Accessibility target: WCAG 2.2 level AA for all generic screens.
- **UI-08** Built assets are static files with content hashes, served from a CDN or from the web role.
- **UI-09** Reusable blocks (dashboards, approval forms, import wizards) are installed from the registry as editable source.

Admin architecture, forms and performance:

- **UI-10** The admin is split in two packages. `@bieberkit/admin-core` holds no visual components: metadata loading, routing, permissions, the logic of lists, filters, saved views, moves of a state field, forms and their checks (as functions that need no library), data hooks, realtime. `@bieberkit/admin-antd` is the default adapter that renders it with Ant Design 6. The adapter contract is public, so other adapters (shadcn/ui, MUI) can be built without forking the core. Only the Ant Design adapter is maintained by the project. Neither package names a first-party plugin (UI-34). The screens of a plugin are written for one adapter, so a plugin keeps its logic free of UI libraries.
- **UI-11** Form metadata supports repeatable groups and inline child tables, fields shown or required by condition (`visibleWhen`, `requiredWhen`, written with `.admin()` on the field as data that the server enforces and the form follows), computed read-only fields, file and image fields with direct upload (`f.file()` and `f.image()` hold the id of a media record, ADR 0036; the control comes from the `media` plugin, UI-34), relation pickers with server search, and the block content editor (section 16.5).
- **UI-12** Every route and every screen of a plugin is a lazy chunk. Translations load per language and per module. A table over 200 rows draws only the rows in view (ADR 0035).
- **UI-13** Data hooks prefetch on link hover, update optimistically for state transitions and inline edits, and invalidate caches from realtime events (RT-03).
- **UI-14** The admin is served at the address of `ADMIN_URL` (`/admin` of the application by default) on the same origin as the API, as static files from the web role or a CDN, with its own strict Content-Security-Policy. Its address is not in the build: the server writes it in the page, so one build runs at `/admin`, at any other path, or at the root of a host of its own such as `admin.example.com`. A host of its own is the same server answering for another name (a proxy routes both names to the web role), so the session cookie, which belongs to one host, is the one of the admin and the API calls need no CORS, and the origin of the admin is trusted by the sign in.
- **UI-15** Generic screens never fetch more than the listed fields (`fields=` from metadata), so wide entities stay fast in lists.

* **UI-16** Generic list, detail and form screens work down to a 360 px wide screen, so staff can use the admin on phones and tablets in the field. Wide tables switch to a card layout on small screens.
* **UI-17** Forms warn before leaving with unsaved changes, keep a local draft of long forms, and support keyboard shortcuts for save, new and search.
* **UI-18** On a 412 conflict (API-13) the form shows who changed the record and what changed, and lets the user reload or re-apply their edits. It names the person when a plugin gives the name (UI-35) and shows no id, and the time is in the zone of the browser. Lines of a record are merged by their `id` (MOD-09), and what both sides changed is told.
* **UI-19** Every route has an error boundary with a retry action. Network errors retry with backoff and show an offline banner instead of a blank screen.
* **UI-20** Supported browsers: the last two versions of Chrome, Edge, Firefox and Safari, including Safari on iOS. The same policy applies to the site.
* **UI-21** Client errors and Core Web Vitals from real users are sent to the error-reporter contract (OBS-06), sampled and without personal data. The admin sends them to the public route `POST /api/v1/_client-reports`, which takes a closed shape, hands an error to the reporter as a warning of the source `client`, and counts a vital in the metrics `bk_admin_web_vitals_total`, `bk_admin_web_vital_seconds` and `bk_admin_layout_shift`.

- **UI-22** Hashed admin assets from the previous release stay available (CDN or a retained folder) for at least 24 hours after a deploy, and the admin reloads itself on a chunk-load error, so open tabs survive rolling deploys. The web role keeps them: at start it copies the hashed files of its build into `ADMIN_ASSETS_DIR`, marks the ones that the release before used and this one does not, serves a hashed file that its build lacks from there, and removes a file 24 hours after the release that replaced it. A CDN that keeps the files of past releases does the same without it.

Identity and the screens of the base plugins:

- **UI-23** The default theme of the admin has an identity of its own: the dark frame whose chosen entry joins the page, the folder tabs, the palette with the colors `frame` and `accent`, the font Be Vietnam Pro that the adapter bundles (ADR 0039), the sign in and the empty, loading and error states, in light and dark. The identity is the default value of the theme tokens, so the `theme` key (UI-06) still changes it. A theme that sets `primary` and no `frame` gets a frame that is a dark tone of its `primary`. The texts on the frame are derived from the frame, so that they read at level AA on any frame. The admin loads no font or file from another origin (UI-14), its fonts cover the languages of UI-05, and it keeps UI-07, UI-16 and the size budget of the admin (section 18.1).
- **UI-24** The frame of the admin has a navigation with groups and icons, a breadcrumb, a box that goes to a page of the menu (Ctrl or Cmd and K, found without accents) and a menu of the account. The menu of the account holds the choice of the appearance (UI-06) and of the language. On a screen under 768 px the header is one row: the button of the menu, where the person is, the box, the buttons of plugins and the account. What a plugin adds to the frame goes in the slots of UI-35. It shows only what the person may use. The order and the groups are those of `admin.menu` of the config, which a template writes (section 12). Without it they are those of the base plugins of `blank`: what the project adds first, then people, content and system. An entry that `admin.menu` does not name stays in the menu, after the named groups. The home page greets the person, offers to add what they may add, and shows the blocks of plugins, such as the people of `users`, the last changes of `audit-log` and the space that `media` uses; it is not a second copy of the menu.
- **UI-25** A project of the `blank` template has the screens of UI-26 to UI-32 for its base plugins, each screen shipped by the plugin that it serves (UI-34), with no further install or configuration. Each screen is a lazy chunk (UI-12), is in the languages of UI-05, covers every task of its plugin that the API gives to a person, and shows an entry or an action only to a person with the permission for it. The server stays the only authority: a refusal is shown with its text and its fix.
- **UI-26** Account screens, of the `users` plugin (the shell has no sign in of its own, so the admin needs this plugin): sign in with the second factor, forgotten and reset password, acceptance of an invitation (USR-10), enrolment of a second factor (AUTH-05, ROL-07), and one's own profile, password, second factors and sessions (USR-12). A sign in method of AUTH-03 is shown when the project turns it on. Where the API answers `AUTH_MFA_REQUIRED` or `AUTH_MFA_ENROL_REQUIRED`, the screen that sets up the second factor stands in place of the admin, and in the days of grace of POL-02 the frame says by when. The token of a password link is held in memory and taken out of the address. The rules of a new password say, as it is typed, whether each is met; what is wrong with one field is said at that field; and "My account" is in sections (UI-40).
- **UI-27** Users screens, of the `users` plugin: the list and its filters, the detail, create and invite, change, disable and enable, delete, password reset, reset of the second factor, sessions, effective permissions and groups (USR-01 to USR-11, ROL-05, ROL-09). An identity of a provider shows what cannot be changed (IDN-02). A row of the list and the head of a person offer the actions of the account that the person may take. The list is filtered by state, role, verified email and when added, and chosen people are disabled, enabled, invited again, given a role or deleted together, with the answer for each. The permissions of a person are read by area, in words (UI-39).
- **UI-28** Roles screens, of the `roles` plugin: the roles and their members, the permissions by module, create, change, duplicate and delete with reassignment, and giving and taking a role for several people, with the answer for each (ROL-01 to ROL-09). The list says which areas each role opens and how many hold it. Permissions are shown by their names, by area, found by a search and chosen one by one or a whole area at once. A built-in role, and a role that the person may not change, reads as text (UI-39, UI-40).
- **UI-29** Settings screens, of the `settings` plugin. The settings are one group at a time, chosen from a list of the groups at the side (a choice on a narrow screen), with a search over the names, help and keys of every group; a link `?tab=<group>` opens one. The groups that the screen knows come in a fixed order, those of others after them, and in a group what a person looks for first comes first. What is typed stays while another group is open, the group says that it waits, and changing the group asks nothing. Everything is saved together: what is refused stays in the form with its reason and the rest is saved. A control for each type (the bounds of a number written under it, a list that says what it may hold as a choice, the main color with a swatch, other lists one entry to a line), the scope of a value, where the value comes from (set by an administrator, the variable of the server, or the default) with a way back only where one was stored, secrets that are written and never shown, the keys in technical details, export and import, and the security policies with the refusal of their guard (SET-01 to SET-06, OPS-03, POL-01 to POL-05). A second page, **System status** (`settings.system`), only reads: the application and its version, whether the database, the cache, the storage and the mail answer (the queue is named and not asked), the plugins with their versions and permissions, and every variable of the framework and of the plugins with its description (SET-08). A button sends a test mail to the person who asks.
- **UI-30** Notification screens, of the `notifications` plugin: the inbox of the signed-in person, with the level of each, a mark of what is new and when it came, and an unread count in the frame whose button shows the last ones. Marking as read, and delete after a question. The preferences as a table of switches. For those with the permission, the list for support, and sending in a window that a button of that list opens (a person who may send and not read the list has the button in the inbox), with a preview of what the people get and the category and the link under more. Sending has no page and no entry of the menu (NTF-01 to NTF-07, UI-40).
- **UI-31** Media screens, of the `media` plugin. At the side the folders as a tree, whose branches open where they are, with every file, the files in no folder and what the tenant holds; on a narrow screen the tree is in a drawer. Above the files the way to the folder that is open, one line with the search, the filters in a box, the order and the choice of grid or list, and the folders of the place. A folder is made, renamed, moved and deleted from its menu, and files and folders are also moved by dragging them onto a folder; a folder is offered no place inside itself, and whatever is dragged can be moved without dragging. Upload is a button of the page, whose window asks who may read the new files and says the limits; files of the computer are also dropped anywhere on the library, as private ones. The uploads are listed at a corner of the window, each with its progress and, when it fails, why. Several files are chosen to be moved or deleted, one call each, with the answer for each. The thumbnails of a page are asked for in one call (`GET /api/v1/media/media/thumbnails`, at most 100 ids, `media.read`), which gives the smallest copy of each ready picture or the picture itself, and records a private one as a download when downloads are audited (OPS-04). A file has a large preview, buttons to download it, to copy its link, to move and to delete it, its alternative text first, its facts in words, and its checksum, type and id in technical details; the limits and what the tenant holds are said in words (MED-01 to MED-08, UI-39, UI-40).
- **UI-32** Audit log screens, of the `audit-log` plugin: each entry reads as a sentence of who did what, with the name of the record where its data holds it, under the day that it happened. It is asked about by person, kind of action, kind of record and period, with the ids under more filters; a person who may not read people gives the id of an actor. The detail shows what changed, as before and after where the entry holds both, with codes, ids and raw data in technical details. One export with a choice of format, and holds in words (AUD-01 to AUD-05, AUD-09, UI-39). The history tab of a record reads the same way. Every action that the framework and the base plugins record has a written name in each language. Retention stays a command of the CLI (AUD-06).
- **UI-33** A project gives the admin its own name, logo and sentence of the sign in with `admin.brand` of the config: a name of 1 to 60 characters, a logo that is a `data:` URI of a PNG, JPEG, WebP or SVG image of at most 100,000 characters (the policy of the admin lets it show, UI-14), and a sentence of at most 120 characters, as one text or by language. Each is optional. Without them the admin shows the logo and the sentence of BieberKit. The key is validated at boot with every problem reported together, and a change is a restart and not a build. While the server runs, an administrator sets over it the name, the logo, a logo for the dark palette, the favicon, the sentence of the sign in by language, the main color, the language and light or dark with the settings `settings.site.name`, `.logo`, `.logo-dark`, `.favicon`, `.tagline`, `.color`, `.locale` and `.appearance` of the `settings` plugin, which gives only the stored ones, without a session, at `GET /api/v1/settings/look` (not cached) and to the admin by the slot `look`. A picture there (`.logo`, `.logo-dark`, `.favicon`) is an empty text, a path of the server, an `https:` address or a `data:` PNG, JPEG, WebP or SVG picture of at most 60,000 characters, which the screen of the settings fills from a file of the computer (about 43 KB; the look gives its address and not its bytes); the admin shows it when it is a path of the server or a `data:` picture, as the policy loads no other, and the logo for the dark palette only while that palette is drawn. A sentence is at most 120 characters, by language tag, and a language without one takes the sentence of the config, then that of BieberKit; the main color is `#rrggbb` with a contrast of at least 4.5 with white (UI-07), and the dark palette takes a lighter tone of it that reads on its background. They show as soon as they are saved.
- **UI-39** A screen of the base plugins MUST NOT show a code as the name of a thing: a permission, a setting key, an action of the audit log, the name of an entity, an identifier or a checksum is in a closed "Technical details" part or a tooltip. A plugin writes the names of its codes in its messages as `<plugin>.codes.<kind>.<code>`, in each language; without one the admin makes a name from the label of the entity and the verb, or from the words of the code. Each permission of a base plugin has a written name (`docs/modules/admin-ux.md`).
- **UI-40** A page has one heading of the first level, with its main action at the right and, for a detail, a way back and the state beside the title. A list has a loading, an empty, an error (with retry) and a closed state, and is searched and filtered as the person types, with a way to clear. The table of a base screen is sorted by the headers that the API can sort by, lets a person show, hide and move columns and choose its density and the rows of a page (kept in the browser for each person), keeps views of filters and sort under a name, keeps the name and the actions of a row in view when it scrolls, lets rows be chosen across pages for an action that answers for each row, and exports the matching or the chosen rows to Excel or CSV by the export of the server (IO-01, IO-05), and imports a file in four steps (the file, the columns, the dry run, the run) for who may (IO-02, IO-03). The generic list uses the same table and the same bar, without the choice of columns: its fields that offer a choice stand in the bar, and every field that the API filters by is under "More filters". An action that cannot be taken back asks first and names what it acts on. A form with changes shows a bar that saves or discards them.

Admin parts of plugins (ADR 0040, `docs/modules/plugin-admin.md`):

- **UI-34** A plugin MUST ship its own admin UI: its screens, texts and calls of the API are in its package, as the export `./admin`. One line of `plugins` in the config attaches the backend and the admin part, and removing it removes both; the data stays (PLG-03). `@bieberkit/admin-core` and `@bieberkit/admin-antd` hold only what is shared and MUST NOT name a first-party plugin. An admin part imports no server code (FE-01) and no file of another plugin (PLG-01).
- **UI-35** An admin part attaches only to these slots: a menu entry; a page after sign in; a button in the header; a notice over the frame; a tab of the detail of a record; the control of a field; a block of the home page; an entry in the menu of the account and a tab of "My account"; a page without a session; a screen that stands in place of the admin; a button at the top of the generic list of an entity, or of every list; and the look, which says what an administrator set about how the admin looks (the name, logo, main color, language and light or dark), is asked before the first screen, also without a session, and again when a screen asks for it (`useRefreshLook`). What it answers is checked as the config is, and one that fails or takes more than three seconds is left aside. It may also replace a generic list or form (UI-04). A new slot is a change of this specification. The slot of the control of a field also takes `names`: a function that is asked once for the values of the fields of a page, whose widget the entity declares, and answers what a person reads in place of each. Lists and the page of a record show that name, or a dash for a value that has none for this person. A contribution gives a control, names or both. The `users` plugin names the widget `person` (ADR 0040).
- **UI-36** An admin part declares and does not patch: it MUST NOT change the shell, replace the layout or write a global style. The shell owns routes, the menu, permissions, lazy loading, languages and an error boundary around each contribution. A screen uses the shared components and tokens, keeps UI-07 and UI-16, and brings its texts for each language of the project. A repeated address, an unknown slot or a missing text stops the build with every problem and a stable code. A first-party plugin uses no API that another plugin cannot use.
- **UI-37** A project builds its admin from the plugins of its config. `apps/admin` (section 16.6) gets a generated list of the admin parts; `bieberkit dev` serves it with hot reload and `bieberkit build` writes `apps/admin/dist` (DEP-06). React and Ant Design are one copy each. The build keeps the policy of UI-14 and the budget of section 18.1.
- **UI-38** In a project made by `create`, which has only the published packages, `make:plugin` MUST make a plugin with a backend and an admin part that is wired into the project: it works in `bieberkit dev` with no manual build, passes `bieberkit build`, and can be published as it is. A test that installs packed tarballs in a new project outside the framework repository proves it.

### 16.2 Public site (server-side rendering)

Public pages are rendered on the server by a separate app, `apps/site`, built on TanStack Start. It shares React, TanStack Router, TanStack Query and the generated client with the admin UI, so components and data hooks are reused.

- **SITE-01** SSR is on for every public route by default. A route MAY switch to client rendering. Build-time prerendering is not used, because HTML baked into an image cannot be purged on publish.
- **SITE-02** The site reads data only through the BieberKit API with the generated client. It holds no database, Valkey or storage credentials. Server-side calls use the internal API address in `SITE_API_URL`.
- **SITE-03** Same origin: the load balancer sends `/api/*` to the web role, /admin/\* to the admin static files, and everything else to the site. The `__Host-` session cookie then works for signed-in visitors without cross-domain cookies.
- **SITE-04** React Server Components are not used. Server functions are limited to forms that forward to the API, with CSRF protection.
- **SITE-05** Drafts are visible only in preview mode, opened from the admin UI with a short-lived signed token. Preview responses are marked `noindex` and never cached.
- **SITE-06** TanStack Start is pinned and its advisories are watched with the same fast path as Better Auth (AUTH-08). Version 1.0 shipped on 2026-10-13 and has already needed a security update.
- **SITE-07** Other renderers (Astro, Nuxt, Next.js) can be used as headless clients of the same public API, preview tokens and revalidation webhooks. They are supported but not scaffolded.
- **SITE-08** The site does not load Ant Design or the admin bundle. It uses Tailwind CSS 4 and shadcn/ui components on Base UI, installed from the registry as editable source, so every project can own its look.
- **SITE-09** `bieberkit dev` starts the site dev server next to the API and the admin UI. New env keys: `SITE_URL`, `SITE_API_URL`, `SITE_SERVICE_TOKEN`, `SITE_REVALIDATE_SECRET` (secrets).

Site performance:

- **SITE-10** A page loads its data from one composition endpoint (API-10), so a typical server render makes a single, usually cached, API call over keep-alive connections.
- **SITE-11** HTML streams to the browser as soon as the shell is ready. Slow sections (related items, comments) render behind Suspense boundaries without delaying the first byte.
- **SITE-12** Pages that change rarely (home, landing pages, policies) are rendered on first request and kept at the CDN until a publish event purges them.
- **SITE-13** Interactive parts load only where used. Content pages ship no client JavaScript beyond hydration of the interactive components on them.
- **SITE-14** Site themes are packages or registry items that provide layouts and block renderers. Switching theme never touches content.

* **SITE-15** Public forms (contact, newsletter, lead capture) post through the API, use a honeypot field and rate limits by default, and MAY add a CAPTCHA driver.
* **SITE-16** Analytics and marketing scripts load only after consent from a built-in consent banner, and consent is stored by the `privacy` plugin (PDP-02).
* **SITE-17** Custom 404 and 500 pages and a maintenance mode switch, all editable in the admin UI and returning the correct status codes (503 with `Retry-After` for maintenance).

- **SITE-18** A response rendered with a visitor's session, and any response that sets a cookie, is sent with `Cache-Control: private, no-store`. Shared caches store only pages rendered without reading the session, and the CDN cache key ignores cookies. Personal parts of a public page (greeting, member price, cart) load on the client from `/api/*`, which is never publicly cacheable. A generated test fails when a cacheable route reads the session during SSR.

Alternatives considered:

| Option | Why it is not the default |
| --- | --- |
| Astro 6 | Strong for content sites, but adds a second component model beside React. Usable as a headless client. |
| Next.js 16 | Heavy security advisory load in 2026 and the React Server Components remote code execution of December 2025. |
| `@fastify/react` inside the web role | Puts page rendering in the API process and its scaling. Smaller community. |
| Admin-style SPA with prerendering | Fails for dynamic pages and fresh content. |

### 16.3 SEO

- **SEO-01** Every public route sets its head: title, meta description, canonical URL, Open Graph and Twitter card tags, robots. A `seoHead()` helper builds them from the `seo` plugin fields and falls back to the entity title and excerpt.
- **SEO-02** Locales use a URL prefix (`/vi/`, `/en/`, `/zh/`) or one domain per locale. Every localized page links its alternates with `hreflang`, plus `x-default`.
- **SEO-03** Slugs are generated per locale with Vietnamese diacritics transliterated (`khach-hang`), kept unique, and old slugs turn into 301 redirects automatically.
- **SEO-04** JSON-LD helpers for Organization, WebSite, Article, Product, BreadcrumbList and FAQPage.
- **SEO-05** `sitemap.xml` (an index plus one file per entity type, with `lastmod`) is regenerated by a job on publish and served by the site. `robots.txt` is set per environment, and non-production environments always send `noindex`.
- **SEO-06** Redirects managed in the admin UI (`redirects` plugin) apply before rendering. Missing pages return 404 or 410, never 200.
- **SEO-07** Public HTML is cached with `Cache-Control: s-maxage` and `stale-while-revalidate`, tagged by entity. This cache lives at the CDN or reverse proxy, never inside site replicas, so all replicas see one state. A publish event purges it through a purge driver (generic webhook or Cloudflare).
- **SEO-08** Images go through the `media` plugin, which generates the variants declared in config (widths, WebP or AVIF) in the worker role after upload. The transform endpoint serves only declared variants, so arbitrary sizes cannot be requested to exhaust CPU. Pages use them with responsive `srcset`, explicit width and height, and lazy loading below the fold. The widths are `MEDIA_IMAGE_WIDTHS` and the format `MEDIA_IMAGE_FORMAT`; none are made by default. `?width=` of the URL and content routes gives one made variant, and any other is `MEDIA_VARIANT_NOT_FOUND` (404). The copies are made by `sharp`, which a project that wants them installs (ADR 0043). They do not count in the quota of MED-07.
- **SEO-09** Core Web Vitals budgets at the 75th percentile: LCP under 2.5 s, INP under 200 ms, CLS under 0.1. Lighthouse CI checks the `cms` home and article pages on every release candidate.

### 16.4 Design tokens

- **TOK-01** Brand tokens (colors, fonts, radius, spacing, dark mode) are declared once in `bieberkit.config.ts`.
- **TOK-02** `@bieberkit/tokens` compiles them into an Ant Design theme for the admin (`compileAntdTheme`) and CSS variables (`cssVariables`, `--bk-*`, with the dark palette under `data-theme="dark"` and the system setting) plus a Tailwind theme that points at those variables (`tailwindTheme`) for the site, so both stay on brand without double configuration. The package does not import core, because the admin imports it into the browser. The brand colors of the dark palette are those of the theme unless `dark.colors` says otherwise.
- **TOK-03** The default font stack covers Latin, Vietnamese and Chinese.

### 16.5 Block content editor

- **CNT-01** Rich content is stored as versioned block JSON, never as raw HTML: `{ version: 1, blocks }`, a flat list of blocks in which only lists nest (ADR 0038). Blocks include heading, paragraph, list, quote, image, gallery, video embed, table, call to action, and custom blocks declared by plugins. Plugins declare their block types through `definePlugin` and expose the portable definitions used by the admin and site (ADR 0056).
- **CNT-02** `@bieberkit/content` defines the block schema and one set of React renderers used by both the admin preview and the site, so preview matches production.
- **CNT-03** Rendered output is sanitized: links get safe `rel` values, embeds come only from an allowlist, and there is no raw HTML block.
- **CNT-04** The editor engine is Tiptap 3 (MIT, ADR 0004). Before the editor ships in M2.3, a manual Vietnamese input test (Telex and VNI) MUST pass. If it fails where Lexical passes, a new ADR supersedes ADR 0004. The editor loads as a lazy chunk.

* **CNT-05** `@bieberkit/content` also ships a framework-free HTML serializer, used for emails, RSS feeds and headless renderers (SITE-07).

### 16.6 App structure

```text
apps/admin/src/
├── main.tsx       boots admin-core with the UI adapter and plugin admin entries
├── pages/         custom pages that replace or extend generated screens
├── widgets/       custom field widgets and dashboard widgets
├── blocks/        registry blocks installed as source
└── i18n/          project translation overrides

apps/site/src/
├── routes/        TanStack Start file routes ($locale, preview, sitemap)
├── layouts/       header, footer, page shells
├── blocks/        content block renderers that override the theme's
├── components/    shadcn/ui components installed from the registry
├── theme.css      Tailwind theme generated from tokens (TOK-02)
└── server/        composition calls through the generated client only
```

- **FE-01** Neither app imports server code. They share only `packages/client`, the `@bieberkit/content` renderers and the design tokens.
- **FE-02** Generated screens are configured through entity metadata first. A custom page is the escape hatch, not the starting point.

### 16.7 Metadata contract

`/api/v1/_meta` is the contract between the server and every admin UI adapter. Adapters learn about entities from this document and nothing else.

- **META-01** The response carries a `schemaVersion`. A breaking change to its shape bumps the version, and admin-core supports the current and the previous version.
- **META-02** It describes entities (fields with type, label per locale, validation, widget hints, visibility rules), actions and transitions, list and form layouts, dashboards, enabled features, and the permissions of the current user. Menu entries of plugins are not in it: they are in their admin parts, which the build of the project holds (UI-35).
- **META-03** It is computed per tenant, role set and deployment version, cached with an ETag, and invalidated when roles, plugins or the deployment change.
- **META-04** It never contains data rows, secrets or fields the user cannot read. This covers inline lines: a collection and a line field that the user cannot read are left out, and one that the user cannot write is read-only. A relation to an entity that the user cannot read says `target.readable: false`, so that a screen does not ask to include it.
- **META-05** Its JSON Schema is published with every release, so third-party adapters and tools can validate against it.

### 16.8 Registry

The registry holds code that a project copies in and owns: blocks of the admin (UI-09), the shadcn/ui components of the site (SITE-08) and recipes of modules. Decision: ADR 0067. Design: `docs/modules/registry.md`.

- **REG-01** `registry/` mirrors the app that a block installs into (`admin`, `site` or `server`, that is `apps/<app>/`), so a file has the same relative imports in the repository and in a project. A block is described by `registry/blocks/<app>/<name>.json`, and the blocks are type-checked and tested with the framework.
- **REG-02** The registry is bundled in the `bieberkit` package and read from disk. `bieberkit add` makes no network call to find or fetch a block.
- **REG-03** `bieberkit add <app>/<name>` installs a block. A plugin name has no `/` unless it begins with `@`, so one command installs both and no name is ambiguous. `bieberkit add --list` prints the blocks.
- **REG-04** The files are copied byte for byte, so the BieberKit header stays (section 23.7). A file that exists with the same content is skipped. A file that exists with other content stops the command with `BK_ADD_FILE_EXISTS`, and nothing is written, until `--overwrite` is given.
- **REG-05** The dependencies of a block are exact versions that are installed with `pnpm add` in the app. The supply-chain settings are never relaxed (SEC-11). When pnpm fails, the files that the run wrote are removed.
- **REG-06** A block that needs a plugin the config does not list is `BK_ADD_REQUIRES_PLUGIN`, and one for an app that the project does not have is `BK_ADD_APP_MISSING`. Both stop before anything is written.
- **REG-07** The blocks that depend on others install them first. The install says what it wrote and what the person does by hand (for example the line of `part.ts`).
- **REG-08** A person who changes an installed file adds a `@modified-by` line below its header. The framework never overwrites an installed file by itself, and `bieberkit upgrade` does not touch it.

## 17. Security requirements

BieberKit targets OWASP ASVS 5.0 Level 2 for generated projects and covers the OWASP Top 10:2025, including the new categories for software supply chain failures and mishandled exceptional conditions. Each requirement below is tested in CI or checked by `bieberkit check`.

### 17.1 Application

- **SEC-01** Security headers on by default: strict Content-Security-Policy (hash-based with strict-dynamic on cacheable site pages, per-response nonces only on uncached personal pages, script-src 'self' with hashes for the static admin), HSTS, `frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, a restrictive Permissions-Policy.
- **SEC-02** CORS uses an explicit origin allowlist. Wildcards and the `null` origin are rejected.
- **SEC-03** CSRF protection for cookie sessions: Fetch Metadata (`Sec-Fetch-Site`) as the primary check and a signed double-submit token bound to the session. State never changes through `GET`.
- **SEC-04** All input is validated by schema. Unknown fields are rejected on write.
- **SEC-05** Queries are built only through the ORM or parameterized SQL. String-built SQL is reported by `bieberkit check`.
- **SEC-06** A built-in `http.fetch` helper for outbound calls blocks private, loopback and metadata IP ranges unless an allowlist permits them (SSRF). `bieberkit check` reports a raw `fetch`, `node:http` client or HTTP client library in the server of a project (rule `outbound`, `BK_OUTBOUND_RAW`).
- **SEC-07** Errors return RFC 9457 problems without stack traces in production. Unexpected exceptions are logged with a trace id and never crash other requests.
- **SEC-08** Sensitive fields declared `encrypted: true` are encrypted at rest with keys derived from `APP_KEY`, with rotation through `APP_KEY_PREVIOUS`.
- **SEC-09** Logs redact secrets, tokens, passwords and fields marked `pii: true`.
- **SEC-10** Rate limits are stored in Valkey or the database so they hold across replicas, and use the client IP resolved through `TRUST_PROXY`. Every request of a generated project is limited per address (1200 a minute) and per person or API key (600 a minute), whether or not the project has a site; the service principal of the site is not limited as a person, because the visitors are limited by their own address (API-12), and what the server serves besides its API, such as the page of the admin, counts for the address only. A file of the admin with a hash in its name, which a browser keeps for a year, counts for neither, because one screen asks for dozens; a name that is not a file counts. The key of a limit is a hash, never the address. In production `bieberkit doctor` warns when `TRUST_PROXY` is off, because behind a load balancer every visitor would then share one address.

- **SEC-23** Files that people upload are handled as hostile. The type of a file is checked against an allow list when the record is made, again before the upload URL is signed, and the content against the extension (MED-07, S-02). The size and the quota of a tenant have limits. The name of a file is limited to letters, digits, `_`, `.`, `-` and single spaces, and ends with an extension, so it cannot carry a path, a quote or a line break. A file is served as a download (`attachment`) with `X-Content-Type-Options: nosniff`, and the local disk adds `Content-Security-Policy: sandbox; default-src 'none'`. The name in `Content-Disposition` is written by `attachmentOf` of `@bieberkit/storage`, which keeps any other name inside one value, so a caller that passes a name of its own cannot end the quotes or add a parameter.

### 17.2 Supply chain

- **SEC-11** pnpm settings in the framework and in generated projects: dependency build scripts blocked unless allowlisted, exotic sub-dependencies blocked, `minimumReleaseAge` of 10080 minutes (7 days) with no blanket exclusion, not even for `@bieberkit/*`. A security fast path (AUTH-08, SITE-06) adds a temporary exclusion for the exact fixed version and removes it after 7 days, and `trustPolicy: no-downgrade`.
- **SEC-12** CI installs with `--frozen-lockfile` and never runs lifecycle scripts of unreviewed packages.
- **SEC-13** Third-party GitHub Actions are pinned by commit SHA, with the tag in a comment. Renovate keeps the SHAs current and respects `minimumReleaseAge`.
- **SEC-14** Agent configuration (`AGENTS.md`, `CLAUDE.md`, `.claude/`, `.agents/`, skill folders) is treated as code: changes need maintainer review and are listed in CODEOWNERS.

### 17.3 Releases

- **SEC-15** Packages are published only by npm trusted publishing (OIDC) from a dedicated release workflow, which adds provenance automatically. No long-lived npm token exists. The release workflow has three jobs, `verify`, `build` and `publish`. It starts only from a tag `v<major>.<minor>.<patch>`, and a repository ruleset on `refs/tags/v*` limits creation to the maintainer and blocks updates and deletion (ADR 0014).
- **SEC-16** The release workflow runs only on protected tags, never on `pull_request_target`, shares no cache with pull request workflows, grants `id-token: write` to the publish job only, and waits for manual approval in a protected environment. The publish job runs in the environment `release`, whose required reviewer is the maintainer and which accepts only `v*` tags, and its `setup-node` step has no `registry-url` (that would set `NODE_AUTH_TOKEN` and override the OIDC exchange).
- **SEC-17** These rules come from the May 2026 TanStack incident, where a poisoned Actions cache let an attacker publish through a legitimate trusted publisher without stealing a long-lived token: attacker code ran in the release workflow through a poisoned Actions cache and extracted the short-lived OIDC token from runner memory.

- **SEC-21** No job that holds `id-token: write` runs dependency installs, builds or tests. The publish job only downloads artifacts that earlier jobs built and checksummed (npm adds provenance when it publishes), and the only actions it may use are `actions/download-artifact` and `actions/setup-node`. `actionlint`, `zizmor` and `tools/check-workflows.ts` run in `pnpm check` and enforce SEC-12 (the flag of `pnpm install`, in the checker), SEC-13, SEC-15, SEC-16 and SEC-21 (ADR 0014). The publish job checks the hash of the list of checksums against the one that the build job hands over as an output, so that a changed tarball with a changed list is refused. A tag suffix of `latest` is refused by the verify job.
- **SEC-22** `pnpm check` runs `tools/check-dependencies.ts`: each runtime dependency of a published package has a license that Apache-2.0 takes and a line in an ADR that names it (P9). The audit of 2026-12-22 is in `docs/audits/`.

### 17.4 Containers

- **SEC-18** Runtime images use Docker Hardened Images, run as a non-root user with a read-only root filesystem, pin the base image by digest, and ship an SBOM and provenance attestation.
- **SEC-19** CI scans images with Trivy and fails on fixable critical or high vulnerabilities.

### 17.5 Disclosure

- **SEC-20** `SECURITY.md` describes private vulnerability reporting through GitHub, a response within 7 days, and coordinated disclosure within 90 days.

### 17.6 Personal data

Vietnam's Personal Data Protection Law (No. 91/2025/QH15) and Decree 356/2025/ND-CP took effect on 2026-01-01 and give people the right to know, consent, access, correct and request deletion of their data. BieberKit gives projects the technical building blocks. Legal compliance stays the responsibility of each project owner.

- **PDP-01** Fields holding personal data are marked `pii: true`. `bieberkit check` produces a data inventory of every such field, the entity holding it and its retention rule: one line for each field, and `data.reports.privacy` in the JSON output.
- **PDP-02** The `privacy` plugin records consent per purpose with time and source, and supports withdrawal.
- **PDP-03** Data subject requests (access, correction, deletion) are tracked as records with due dates, and move only open, in progress, completed or rejected. Access produces a machine-readable export (a JSON file of the rows of the person, with the fields that the officer may read) from every entity that names a `subjectField`, and lists the entities that it left out. Deletion anonymizes `pii` fields, in the transaction that completes the request, spares a record under a legal hold and keeps the audit trail.
- **PDP-04** Entities MAY declare `retention: { after, from, action }` (for example `'24 months'` after `updatedAt`, `anonymize`). A scheduled job anonymizes or deletes expired records in every tenant, in batches, spares a record under a legal hold, and a second run changes nothing.
- **PDP-05** Access to `pii` fields is audit-logged (one `<entity>.pii.read` entry for each request and entity that returns such a value, with the fields, the count and the ids and never a value), and the audit log can be exported to support breach investigation and notification.

- **PDP-06** Audit diffs never keep personal data in clear text. Values of `pii` fields are replaced by `[redacted]` before an entry is written, so a deletion request needs no edit of old audit rows and the rest of each entry stays intact. A per-person key (crypto-shredding) was considered and not chosen: a breach investigation sees which fields changed and who changed them, not the old values (ADR 0064).

## 18. Performance and scalability requirements

BieberKit scales by adding stateless replicas of each process role. The targets below are initial and will be validated with benchmarks in Phase 1 before they become release gates.

### 18.1 Initial targets

Reference setup: one web replica with 1 vCPU and 1 GB of memory, PostgreSQL on a separate host, 25-row list with one relation.

| Measure | Target |
| --- | --- |
| p95 latency, entity list endpoint | under 50 ms |
| p95 latency, entity get endpoint | under 20 ms |
| Framework overhead over raw Fastify on a hello route | under 15% throughput loss |
| Cold start of the web role | under 2 s |
| Idle memory of the web role | under 150 MB |
| Admin initial JavaScript, compressed | under 400 KB |
| p95 time to first byte, cached public page | under 100 ms |
| p95 time to first byte, uncached public page | under 400 ms |
| Client JavaScript on a content page, compressed | under 100 KB |

### 18.2 Requirements

- **PERF-01** No process keeps state that another replica needs: sessions, rate limits, locks, cache and files live in shared stores (P6).
- **PERF-02** One Node.js process per container. Scale with replicas, not with the cluster module or PM2 inside the container.
- **PERF-03** `--max-old-space-size` is set to about 75% of the container memory limit through NODE\_OPTIONS in the generated compose files and Helm values.
- **PERF-04** Generated list endpoints load relations in batches. Tests fail when a list endpoint issues one query per row.
- **PERF-05** Exports, imports, PDF generation and bulk updates run in the worker role, never inside a web request.
- **PERF-06** Response serialization uses compiled schemas.
- **PERF-07** Static admin assets and public CMS pages are cacheable at a CDN with explicit cache headers.
- **PERF-08** A k6 load test of the reference endpoints runs in CI on every release candidate and fails when a target regresses by more than 10%.

## 19. Deployment

A project ships as one server image that runs as web, worker, scheduler or migrate, plus a small site image when the public site is enabled. Moving from one VPS to Kubernetes changes configuration only, never application code.

The server image scales by role and the site image serves public pages.

- Load balancer (TLS, compression, routing): `/api/*` goes to the server image, all other paths go to the site image.
- Server image, four roles: `web` x N (scaled by latency), `worker` x M (scaled by queue depth), `scheduler` x 1 (exactly one), `migrate` job (before rollout).
- Site image: `site` x K, server-side rendering through the API.
- Shared stores: PostgreSQL or MySQL through PgBouncer or ProxySQL, Valkey or Redis (section 15), S3, R2 or MinIO (user files, signed URLs).

The load balancer sends API calls to the web role and page requests to the site. Only the server roles touch the database, Valkey and object storage, and each role scales on its own signal.

### 19.1 Image

```dockerfile
# syntax=docker/dockerfile:1
FROM ghcr.io/pnpm/pnpm:12 AS build
RUN pnpm runtime set node 26 -g
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm fetch
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --offline --frozen-lockfile
RUN pnpm exec bieberkit build
RUN pnpm deploy --filter=@app/server --prod /out
RUN cp -r apps/admin/dist /out/public/admin

FROM dhi.io/node:26 AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /out .
EXPOSE 3000
ENTRYPOINT ["node", "dist/main.js"]
CMD ["web"]
```

- **DEP-01** `pnpm fetch` runs before the source copy, so dependency layers stay cached until the lockfile changes.
- **DEP-02** `pnpm deploy --prod` produces a self-contained folder without devDependencies or TypeScript sources. The server package lists dist in its files field, so a gitignored build output is still included.
- **DEP-03** The entrypoint calls `node` directly, never `pnpm start` or `npm start`, so SIGTERM reaches the application.
- **DEP-04** Build caches are shared only between trusted builds (SEC-16). Base images are pinned by digest (SEC-18). The generated Dockerfile builds on `node:26-slim` and runs on `dhi.io/node:26`, both by digest, as user 1000. The runtime image has no shell, so its stage has no `RUN`: the folders of the volumes are made in the build stage and copied with their owner (ADR 0058). The layout of the image is `/app/apps/server` (the deployed server app) with `bieberkit.config.ts` and `migrations/` beside it (ADR 0026).
- **DEP-05** The role is the container command: `web`, `worker --queues=critical,default`, `scheduler`, `migrate`.

* **DEP-06** The admin build output (`apps/admin/dist`) is copied into the server image under `public/admin`, so the web role can serve it when no CDN is used.

### 19.2 Generated deployment files

| File | Purpose |
| --- | --- |
| `Dockerfile`, `.dockerignore` | Image above |
| `.env.production.example`, `deploy/` | What production reads, the Caddyfile, the backup and the upload scripts (DEP-07) |
| `compose.yaml` | Local services for development |
| `compose.prod.yaml` | Single-server production: proxy, web, worker, scheduler, migrate, database, Valkey |
| Helm chart (`bieberkit deploy:helm`) | Kubernetes deployments with probes, preStop hook, migrate job, autoscaling |
| apps/site/Dockerfile | Public site image (Nitro Node server on dhi.io/node:26), generated when the site is enabled |

### 19.3 Health endpoints

| Endpoint | Checks | Used for |
| --- | --- | --- |
| `/health/live` | Event loop responds. No external dependencies | Restart a stuck process |
| `/health/ready` | Process booted and not shutting down. Dependency health goes to metrics and bieberkit doctor, so a short database blip does not pull every pod out at once | Send or stop traffic |
| `/health/startup` | Boot sequence finished | Delay the other probes during slow starts |

### 19.4 Graceful shutdown

1. On SIGTERM, `/health/ready` starts returning 503.
2. Wait a short drain delay (default 5 s) so the load balancer stops routing new requests.
3. Stop accepting new connections. Since Node.js 19, `server.close()` also closes idle keep-alive connections, so no custom code is needed.
4. Wait for in-flight requests up to a timeout (default 20 s).
5. Workers stop taking jobs and let running jobs finish within the same budget. Unfinished jobs return to the queue.
6. Run plugin `onShutdown` hooks in reverse boot order, then close database and Valkey pools.
7. Exit with code 0, or 1 if the timeout was hit.

The orchestrator's grace period (for example `terminationGracePeriodSeconds`) MUST be longer than the drain delay plus the shutdown timeout.

### 19.5 Rollout order

1. Build and scan the image, then push it to the registry.
2. Run the `migrate` role once and wait for success. Migrations are backward compatible (DATA-08).
3. Roll out `web` and `worker` gradually.
4. Replace `scheduler` with a stop-then-start strategy, so two schedulers never overlap.

### 19.6 Deployment targets

| Scale | Runs on | Provided by BieberKit |
| --- | --- | --- |
| Small | One VPS with Docker Compose and Caddy | `compose.prod.yaml` |
| Medium | Several VPS with Kamal or Docker Swarm | Image, env template, deploy notes |
| Large | Kubernetes, web scaled on CPU, workers scaled on queue depth | Helm chart |

### 19.7 Public site

- The site ships as its own image and runs as a stateless service that scales on CPU and latency, like the web role.
- The load balancer routes `/api/*` to web, /admin/\* to the admin static files, and all other paths to the site (SITE-03).
- The site exposes `/health` and follows the same graceful shutdown rules as the server roles.
- Rollout order: migrate, then web and worker, then the site, so the site never calls an API version older than it expects.

### 19.8 Backups and recovery

- **DEP-07** `compose.prod.yaml` includes a backup service that dumps the database daily, encrypts the dump and uploads it to a separate bucket. Retention defaults to 7 daily, 4 weekly and 6 monthly copies.
- **DEP-08** Object storage buckets SHOULD have versioning enabled. The docs explain how for S3, R2 and MinIO.
- **DEP-09** `bieberkit backup:verify` restores the latest dump into a throwaway container and runs migrations and health checks against it. The docs recommend running it weekly.
- **DEP-10** The deployment guide states target recovery figures for the reference setup: at most 24 hours of data loss with daily dumps, less with point-in-time recovery on managed databases.

## 20. Observability

Every process writes JSON logs to stdout, exports OpenTelemetry traces when an endpoint is configured, and exposes Prometheus metrics on a separate port.

- **OBS-01** Logs use pino, bound as in ADR 0003: `@bieberkit/core` owns the `Logger` port, a dependency-free default logger and the request context, and only `@bieberkit/log/pino` imports pino. Each line carries `time`, `level`, `msg`, `role`, `requestId`, `traceId`, `spanId`, and `tenantId` and `userId` when known.
- **OBS-02** Traces cover HTTP requests, database queries, cache calls, queue dispatch and job execution, with trace context carried from the request into the jobs it creates. Core writes them (OTLP over HTTP, no SDK, ADR 0023), and a span holds ids, names and counts, never a statement, a URL query, a header, a body or an error message.
- **OBS-03** Metrics: HTTP duration histogram by route and status, event loop lag, heap usage, database pool usage, queue depth and job duration by queue, cache hit ratio.
- **OBS-04** The metrics port is never exposed through the public load balancer. The server answers `GET /metrics` only, and refuses a request that carries a `Forwarded` or `X-Forwarded-*` header.
- **OBS-05** The audit log is a database table separate from application logs, append-only for the application role, and viewable in the admin UI.
- **OBS-06** Unhandled errors are reported with the request or job context through an error-reporter contract. A Sentry-compatible driver is optional. The reporter never throws and never waits, reports carry ids and the place of the error and never a body, a header or a query string, and a Sentry-compatible server is reached through `ERROR_REPORTER_DSN` with no SDK.

## 21. Testing strategy

Tests run against real databases in containers, and a large share of tests is generated from entity definitions so that security rules are checked for every entity automatically.

| Layer | Tool | Scope | Runs on |
| --- | --- | --- | --- |
| Unit | Vitest 4 | Pure functions, services with fakes | Every push |
| Module integration | Vitest 4, Testcontainers | One module booted alone against PostgreSQL, MySQL and SQLite | Every push |
| Generated contract | `@bieberkit/testing` | Each entity: permissions, field masks, tenant isolation, validation, pagination limits, generated from the `permissions` block. The generator is mutation-tested against six known faults (ADR 0013) | Every push |
| End to end | Playwright | Login, CRUD in the admin UI, uploads, one flow per template | Pull requests to main |
| Upgrade | `examples/` apps | `bieberkit upgrade` and codemods on sample apps from the previous minor and major | Release candidates |
| Load | k6 | Reference endpoints in section 18 | Release candidates |
| Headers and rules | `bieberkit check` | File headers, boundaries, env access, destructive migrations | Every push and pre-commit |
| Component | Vitest 4 Browser Mode | admin-core hooks, UI adapter components, block renderers, site components | Every push |
| Accessibility and SEO | Playwright with axe, Lighthouse CI | Generic admin screens against WCAG 2.2 AA (UI-07), cms site pages against SEO-09 | Pull requests to main |

- **TST-01** Coverage targets: 90% lines for `@bieberkit/core`, `data`, `http` and `auth`. 80% for other packages and first-party plugins.
- **TST-02** `@bieberkit/testing` provides `createTestApp({ modules })`, entity factories, `actingAs(user, roles)`, `actingWith(user, permissions)` and `withTenant(tenant)`. Its platform services use memory and a sync queue; `mailbox` exposes sent messages, and `runOutbox()` delivers one committed batch and returns the number of rows claimed (BPL-02).
- **TST-03** A test that needs a network call outside the test containers fails, so tests stay deterministic.
- **TST-04** `BK_TEST_DIALECT=postgres|mysql` runs every test app of the suite on that dialect, and `pnpm test:matrix` runs the whole suite on SQLite, PostgreSQL and MySQL 8.4 in turn, failing when a server is missing. `describeEntityPermissions` registers the permission and tenant matrix of `@bieberkit/auth/testing` for each entity that has a generated API, so each first-party plugin with such an entity runs it on every dialect.

## 22. AI-assisted development

BieberKit is built with AI coding agents and is meant to be used with them. The main lever is design (P1, P3, P10), not prompt files: one pattern per task, types that reject wrong code, and fast checks the agent can run itself.

### 22.1 Shipped to every project

| Item | Content |
| --- | --- |
| `AGENTS.md` | Hand-written and short: commands, folder rules, things never to do, where the docs are. No architecture essay. |
| `CLAUDE.md` | One line that points to `AGENTS.md` |
| Agent Skills | `bieberkit-start-here`, `bieberkit-add-entity`, `bieberkit-add-module`, `bieberkit-add-workflow`, `bieberkit-add-job`, `bieberkit-permissions`, `bieberkit-services-and-events`, `bieberkit-migrations`, `bieberkit-api-and-client`, `bieberkit-plugins`, `bieberkit-settings-and-config`, `bieberkit-write-tests`, `bieberkit-debug`, `bieberkit-upgrade`, in the open Agent Skills format: a `SKILL.md` and a `references/` folder each, written to `.agents/skills/` and mirrored to `.claude/skills/` (AI-07) |
| Bundled docs | `node_modules/@bieberkit/core/docs/*.md` and an `llms.txt` index, matching the installed version |
| Docs site | `docs-site/`: Starlight over `docs/`, with search and its own `llms.txt` (ADR 0006), built by `pnpm docs:site` |
| `bieberkit mcp` | Development-only MCP server: list modules, entities, fields, permissions, routes and workflows, read recent errors and logs, validate an entity definition, run `bieberkit check` |

### 22.2 Rules

- **AI-01** `AGENTS.md` stays short and is written by a human. A 2026 ETH Zurich study found that LLM-generated context files slightly lowered agent success and raised cost by over 20%, while human-written ones helped only marginally.
- **AI-02** Every CLI error and check violation has a stable code, the fix in one line and a docs link, so an agent can repair its own mistake.
- **AI-03** Every CLI command supports `--json`.
- **AI-04** The MCP server is off in production builds and binds only to localhost.
- **AI-05** Each published package carries its docs in `docs/`, made at build time from `docs/` of the repository and stamped with the version of the package, and `@bieberkit/core` carries `docs/llms.txt`, an index of the docs of every package by the path that they have in `node_modules` (`pnpm docs:bundle`, `tools/bundle-docs.ts`).
- **MCP-01** `@bieberkit/mcp` speaks MCP (JSON-RPC 2.0) with `initialize`, `ping`, `tools/list` and `tools/call`, over stdio and over HTTP at `POST /mcp`. It has no SDK dependency.
- **MCP-02** `bieberkit mcp [--port <n>]` serves stdio, or HTTP when a port is given. HTTP listens on the machine itself only and refuses a request whose `Host` or `Origin` is another host (AI-04).
- **MCP-03** `bieberkit mcp` stops with `BK_MCP_PRODUCTION` when `APP_ENV` is `production` or is not a mode.
- **MCP-04** The tools are `list_modules`, `list_entities`, `describe_entity`, `list_permissions`, `list_routes`, `list_workflows`, `recent_logs`, `validate_entity` and `run_check`. Their arguments are checked against a schema, and none of them writes a file or a row.
- **MCP-05** An answer of a tool is cut at 100 000 characters, and says so.
- **AI-06** The documentation site is built from `docs/` by `tools/docs-site.ts` and Starlight, and every link between its pages leads to a page. The pages that it makes are not committed (`docs-site/README.md`).
- **AI-07** Each skill that ships into a project is a folder with a `SKILL.md` of under 80 lines and `references/*.md`, and a `## References` section that links every reference and names the docs of `node_modules/@bieberkit/<package>/docs/`. `bieberkit-start-here` names every other skill. Every `bieberkit <command>` in a skill exists, every link and doc path leads to a file, and the ```` ```ts title="..." ```` examples compile against the packages and the tests among them pass (`tools/shipped-skills.test.ts`, `tools/shipped-skills-examples.test.ts`). `create-bieberkit` writes each file to `.agents/skills/` and mirrors it to `.claude/skills/`.

### 22.3 Building BieberKit itself with AI

1. Write an ADR and a short module spec before code. Split the work into small tasks.
2. The maintainer designs and reviews the sensitive core by hand: public API of `defineEntity` and `definePlugin`, authentication, authorization, tenant isolation, release pipeline.
3. Agents write tests from the spec first. The maintainer reviews the tests, then agents implement.
4. An API report of each package's public surface is committed. Any change to it shows in the diff and needs a changeset. After a version commit has used the changesets, the changed `CHANGELOG.md` of the package stands for them.
5. A second, independent AI review runs on each pull request. The maintainer makes the final call and merges nothing they cannot explain.
6. A real pilot project is built in parallel with the framework from Phase 1.

## 23. Licensing and mandatory file headers

BieberKit is licensed under the Apache License 2.0. Every file in the framework repository that can hold a comment MUST start with a header that names the file, describes it, and states the author Bieber Kieu (kieutrongthien@gmail.com), the copyright and the license.

### 23.1 License files and metadata

- `LICENSE` holds the full Apache License 2.0 text, at the repository root and inside every published package.
- `NOTICE` at the root reads:

```text
BieberKit
Copyright 2026 Bieber Kieu <kieutrongthien@gmail.com>

This product includes software developed by Bieber Kieu.
```

- Every `package.json` sets `"license": "Apache-2.0"` and `"author": "Bieber Kieu <kieutrongthien@gmail.com>"`.
- Contributions are accepted under the same license (Apache 2.0, section 5) with a Developer Certificate of Origin `Signed-off-by` line on each commit.

### 23.2 Header for TypeScript, JavaScript and CSS

```ts
/**
 * BieberKit
 *
 * @file        packages/core/src/kernel.ts
 * @description Boots modules and plugins and manages the application lifecycle.
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @copyright   Copyright (c) 2026 Bieber Kieu
 * @license     Apache-2.0
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */
```

### 23.3 Header for hash-comment files

Used for YAML, Dockerfile, shell scripts, `.env.example`, `.gitignore`, `.git-blame-ignore-revs`, `.npmrc` and TOML. The license paragraph is the same as above, prefixed with ` #  `.

```yaml
# BieberKit
#
# @file        templates/blank/compose.yaml
# @description Local development services: database and Valkey.
# @author      Bieber Kieu <kieutrongthien@gmail.com>
# @copyright   Copyright (c) 2026 Bieber Kieu
# @license     Apache-2.0
#
# Licensed under the Apache License, Version 2.0 (the "License");
# ... (same license paragraph as 23.2)
#
# SPDX-License-Identifier: Apache-2.0
```

Other comment styles: Markdown and HTML use one `<!-- ... -->` block, SQL uses `--` lines.

### 23.4 Rules

- **HDR-01** The header is the first content of the file. Exceptions that must stay first: a shebang (`#!/usr/bin/env node`) and a Dockerfile `# syntax=` directive. The header follows directly after them. In Markdown with frontmatter, the header follows the frontmatter, and blank lines between them are allowed.
- **HDR-02** `@file` is the path relative to the repository root. `@description` is one sentence about what the file does, never empty.
- **HDR-03** The copyright year is the year the file was created and is not bumped every year.
- **HDR-04** The `@author` line for Bieber Kieu always comes first. Maintainers MAY add further `@author` lines for substantial contributions.
- **HDR-05** Generated files that allow comments (for example the typed client) carry the header plus a `@generated` tag and the command that generated them.
- **HDR-06** Code samples in the documentation and in this specification omit headers for brevity. Files created from those samples still need them.

### 23.5 Exempt files

| File type | Reason | Where authorship is stated instead |
| --- | --- | --- |
| JSON (`package.json`, `tsconfig.json`, `turbo.json`) | No comment syntax | `author` and `license` fields where the format allows |
| Lockfiles | Generated by pnpm | Not applicable |
| `.changeset/*.md` except its `README.md` | Written by the changesets CLI, and the text becomes the changelog | The commit that adds them |
| `LICENSE`, `NOTICE` | Legal text | The files themselves |
| Images, fonts, other binaries | No comment syntax | `NOTICE` and asset credits in `docs/` |
| Vendored third-party files | Must keep their original notice | Their own header, plus an entry in `NOTICE` |

### 23.6 Enforcement

- `bieberkit check headers` (in the repository: `pnpm check:headers`) verifies presence, field order, path, non-empty description and SPDX line.
- It runs in the pre-commit hook and in CI. CI fails on any violation.
- `--fix` inserts a header with the correct path. It leaves the description for the author to write, and CI fails until it is filled.

### 23.7 Headers in generated projects

- Files the scaffolder creates in a user's project carry the same header layout, with the project name, the project author from `--author` or git config, and the project's license from `bieberkit.config.ts` (default `UNLICENSED`, set with `--license`). For a known SPDX identifier the scaffolder also writes the matching `LICENSE` file, and for `UNLICENSED` it writes none.
- Files copied in from the BieberKit registry keep the BieberKit header, because Apache 2.0 section 4 requires keeping copyright notices. A user who changes such a file adds a `@modified-by` line.

## 24. Open source governance, releases and support

BieberKit has one maintainer, Bieber Kieu, who makes final decisions. Process exists to keep that sustainable: small scope, automated releases, and a contribution policy that protects review time.

### 24.1 Contributions

- **GOV-01** Issue first. A pull request needs a linked issue that a maintainer has accepted, except for typo and documentation fixes.
- **GOV-02** AI use is allowed and must be disclosed in the pull request. The author must be able to explain every change. Pull requests without an accepted issue, or that the author cannot explain, are closed.
- **GOV-03** Every commit carries a DCO `Signed-off-by` line.
- **GOV-04** The Contributor Covenant is the code of conduct.
- **GOV-05** Pull requests from outside collaborators may be limited in repository settings when review load requires it.

### 24.2 Versioning and releases

- All `@bieberkit/*` packages share one version and are released together (release train), so `bieberkit upgrade` moves one number.
- Tarballs are packed once in the build job, checked by checksum in the publish job and published in layer order. A rerun skips versions that already exist, so a partly published release is finished by running the job again (ADR 0014).
- Semantic Versioning. Changes are recorded with changesets, and changelogs are generated from them.
- A public API is deprecated in a minor release before it is removed in the next major. Deprecations log a warning with the replacement.
- Every breaking change ships a codemod run by `bieberkit upgrade`, tested against `examples/`.
- **UPG-01** `bieberkit upgrade` sets every pinned `bieberkit` and `@bieberkit/*` dependency of the root, `apps/*` and `packages/*` manifests to one version: the one of the installed framework, or `--to <version>`. It leaves what is not a version (`workspace:`, `catalog:`, `link:`, `file:`, a range) and the community plugins, refuses to go back to an earlier version (`BK_UPGRADE_DOWNGRADE`), and runs `pnpm install` unless `--no-install` is given. `--dry-run` says what would change and writes nothing.
- **UPG-02** A codemod is `{ id, version, describe, run(root) }`. It runs when the project is on an earlier version than `version` and the target is that version or a later one, in the order of the versions, after the manifests are written. When a codemod or `pnpm install` fails, the manifests are put back and the error says so (`BK_UPGRADE_CODEMOD`, `BK_PNPM_FAILED`).
- **UPG-03** `bieberkit upgrade` does not open the database: the plugin steps of DATA-24 run with `bieberkit migrate`, after a backup (section 19).
- **UPG-04** `examples/` has one sample app for each template of `create-bieberkit`, on the release before the current one and outside the workspace. `tools/upgrade-examples.test.ts` upgrades a copy of each, and fails for a template that has none, for a sample app that is not on an earlier release, and for a package that the upgraded sample app uses and a new project of the template does not, unless a codemod explains it.
- Releases follow SEC-15 to SEC-17.

### 24.3 Support policy

| Line | Support |
| --- | --- |
| Current major | Features, fixes, security fixes |
| Previous major | Security fixes for 6 months after the next major ships |
| Node.js | Active and maintenance LTS lines only. Node.js 24 until its end of life on 2028-04-30 |
| Databases | Versions in section 9.1 that are still supported upstream |

### 24.4 Repository files

`README.md`, `LICENSE`, `NOTICE`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `AGENTS.md`, `CLAUDE.md`, `CODEOWNERS`, issue and pull request templates. All carry headers where the format allows (section 23).

## 25. Roadmap

BieberKit reaches 1.0 in four phases. A phase ends only when its gate is met. The maintainer has chosen to implement Phase 2 and prepare a verified pre-1.0 npm release before M1.10 Pilot. Phase 2 work may proceed while the Phase 1 production gate remains open; neither publication nor template tests complete that gate. The core is proven on a real pilot project before 1.0 is declared production ready.

| Phase | Duration | Scope | Gate |
| --- | --- | --- | --- |
| 0. Foundations | 2 to 3 weeks | Spikes and ADRs, repository, CI, headers, release pipeline | ADRs accepted |
| 1. Core MVP | 2 to 3 months | Kernel, data, HTTP, auth, CLI, blank template, pilot project | Pilot live in production |
| 2. Plugins and templates | 2 to 3 months | cms, crm, saas, admin renderer, public site, registry | All three dialects green |
| 3. Hardening and 1.0 | Before 1.0 | Security review, docs, MCP, Helm, load tests | 1.0 released |

Durations are rough estimates for one maintainer working with AI agents. Phase 3 has no estimate until Phase 2 ends. The independent review judged the full scope at about three times what one maintainer can harden for 1.0. The scope is kept on purpose, so these estimates are optimistic and the phase gates are what protect quality.

Gate criteria:

- **ADRs accepted.** Decisions recorded for ORM, plugin manifest, `defineEntity` API, auth, queue drivers and release pipeline. Header checker and trusted publishing work end to end.
- **Pilot live in production.** One real project runs on the `blank` template with web, worker and scheduler roles behind a load balancer.
- **All three dialects green.** The full test suite, including generated permission and tenant tests, passes on PostgreSQL, MySQL and SQLite for every first-party plugin.
- **1.0 released.** Security review against section 17 done, performance targets in section 18 met, documentation and upgrade codemods published.

## 26. Risks and open questions

The largest risk is scope: a framework with many plugins and three dialects can outgrow one maintainer. The mitigations below keep the core small and push work to automation.

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Scope grows faster than one maintainer can review | Stalled releases, burnout | Small core (P4), issue-first policy, plugins outside core, release train |
| Three dialects triple test and bug surface | Slower releases | Tier 2 for SQLite, dialect-free core (DATA-01), CI matrix from day one |
| CASL to MikroORM condition translator: @ucast/sql has a MikroORM module but may not support version 7 | Wrong rows returned if buggy | Decided in ADR 0013: an own translator limited to a small operator set that fails closed, with generated permission tests for every entity, which are mutation-tested |
| Better Auth ships many security advisories | Auth vulnerabilities in projects | Pinned minimum version, Renovate fast path, advisory watch |
| npm supply-chain attacks | Compromised builds or releases | SEC-11 to SEC-17 |
| Over-abstraction in `defineEntity` | Hard to express unusual cases | Escape hatches to raw MikroORM entities and custom routes, tested in examples |
| Upstream breaking changes (MikroORM, Fastify, Ant Design) | Forced majors | Drivers behind contracts (P12), ORM-independent field DSL (10.6), foundation libraries pinned and covered by upgrade tests |
| Bus factor of one | Project stops if the maintainer stops | Docs and ADRs in the repository, automated release, Apache 2.0 allows forks |
| TanStack Start is young (1.0 in October 2026) | Breaking changes or vulnerabilities in public sites | Site isolated from data stores (SITE-02), pinned versions, headless contract allows another renderer |
| Admin UI adapter contract designed too narrowly around Ant Design | Other adapters impossible without core changes | Build a small second adapter as a test fixture in Phase 2 to prove the contract |
| Several core libraries rely on one main maintainer (MikroORM, CASL, BentoCache, tsdown) | Slow fixes or abandonment upstream | Drivers are replaceable through contracts. Foundation libraries are pinned, sponsored, and forked for critical fixes if needed |
| Full v1 scope (three dialects, SSR site, workflows, admin adapters) is about three times what one maintainer can harden (independent review) | Later 1.0, or a 1.0 with weak spots | Strict phase gates, MySQL and site hardened after the PostgreSQL core is stable, AI agents for tests and docs, no release before its gate is met |

Open questions:

- [ ] Reserve the `@bieberkit` npm scope, the `bieberkit` and `create-bieberkit` package names, and the GitHub organization.
- [ ] Confirm with the employer that BieberKit is a personal project and can be published, if any part is built during work time or for company projects.
- [x] Verify that Ant Design 6 ships a complete `vi_VN` locale, or plan to contribute one. Checked 2026-11-22 against antd 6.7.1: `vi_VN` lacks 2 of the 207 `en_US` keys (`global.clear`, `Input.otpCell`). The admin adapter overrides those two keys in its `vi` locale and offers them upstream.
- [x] Decide whether MariaDB is officially supported or best effort. Best effort (ADR 0005).
- [x] Choose the docs site generator and hosting. Starlight on Cloudflare Pages (ADR 0006).
- [x] Decide the default license for generated projects. `UNLICENSED`, changeable with `--license` (ADR 0007).
- [ ] Validate the performance targets in section 18 with Phase 1 benchmarks.

## Document history

| Version | Date | Changes |
| --- | --- | --- |
| 0.8.95 | 2026-12-22 | SEC-23: the handling of uploaded files, and `attachmentOf` for the name in Content-Disposition; `bieberkit check` rules `outbound` (SEC-06) and `tenant-sql` (DATA-09) (review findings A3, A4, B8) |
| 0.8.96 | 2026-12-22 | Section 6, step 12: the next steps of `create` include `pnpm exec bieberkit generate` when create did not generate the client, so that a project made with `--no-install` passes `bieberkit check` (GEN-01). |
| 0.8.97 | 2026-12-22 | Section 5.3: colour on a terminal that has it, a help that groups the commands and wraps, and the same words without colour. |
| 0.8.98 | 2026-12-22 | SEC-10: the limit per person counts the routes of the API only, not the files of the admin, which a browser test of the CMS ran past (600 a minute) |
| 0.8.99 | 2026-12-22 | CMS-UX-03, CMS-UX-04: the editor of a publication saves a valid change on its own, and an image block chooses a public picture from the media library (module spec `docs/modules/cms-ux.md`) |
| 0.8.100 | 2026-12-22 | Q-07: the lock of a scheduler tick is a row of `bk_locks` with every queue driver, and the migrate role makes the table for each; before, only the `database` driver had it, so the scheduler of a project with the `sync` or `redis` driver failed every tick without a word. A failed tick goes to the log. |
| 0.8.101 | 2026-12-22 | UI-33 and SET-07: an administrator also sets a logo for the dark palette, the favicon and the sentence of the sign in by language, and chooses a picture from the computer; the value of a setting may be 65,535 characters |
| 0.8.102 | 2026-12-22 | UI-33 and SET-07: a picture of the look is served by its own route under a version, so the look and the list of public settings carry an address and not 60 KB of base64 |
| 0.8.103 | 2026-12-22 | WF-02 and WF-03: a worker takes a step with a lease before it runs it, a try has a timeout (`timeoutMs`, `ctx.signal`), and the admin does not show the lease as a next try |
| 0.8.104 | 2026-12-22 | CF-04: `bieberkit check custom-fields` warns when an entity opts in to custom fields with no `read` permission |
| 0.8.105 | 2026-12-22 | AUTH-06: a reset or invitation link is stored under the hash of its token, in the database and in Valkey |
| 0.8.106 | 2026-12-22 | C-02: the file cache starts empty at each start, so a value that a tag flush had made unreadable is not served again after a restart |
| 0.8.107 | 2026-12-22 | 22.3: the check of changesets accepts a changed `CHANGELOG.md` of the package of each changed API report, because a version commit has used the changesets |
| 0.8.108 | 2026-12-23 | AI-07: the 14 skills that ship into a project, each with a `references/` folder, bundled-docs paths and examples that compile (ADR 0070) |
| 0.8.109 | 2026-12-23 | S-07: the local disk answers a `Range` with `206`, and `416` past the end of the file |
| 0.8.110 | 2026-12-23 | S-07 and MED-02: the content route of `media` answers a `Range` too, and `@bieberkit/storage` exports `byteRangeOf` |
| 0.8.111 | 2026-12-25 | API-08 and API-13: the tag of a record has a digest of the answer after the version, and the current record of a 412 is masked as a read (AUTHZ-03) |
| 0.8.112 | 2026-12-25 | §13.1: an `Idempotency-Key` belongs to a tenant too (DATA-19) |
| 0.8.113 | 2026-12-25 | SEC-10: a file of the admin with a hash in its name does not count for the limit of an address, because an opened screen asks for some 40 and people share an address |
| 0.8.121 | 2026-12-25 | SEC-04: a filter with a value that no column can hold is a 400 |
| 0.8.120 | 2026-12-25 | MOD-18: after a deadlock the outbox starts the whole batch again (ADR 0010, amended) |
| 0.8.119 | 2026-12-25 | MED-07: the quota is summed by the database, and the check before an upload URL reads the primary database |
| 0.8.118 | 2026-12-25 | WH-01: the list of webhook endpoints has pages |
| 0.8.117 | 2026-12-25 | New SCH-09: a required text refuses white space only |
| 0.8.116 | 2026-12-25 | New Q-16: a job over its timeout is told to stop, and its next delivery waits for it (ADR 0071) |
| 0.8.115 | 2026-12-25 | Q-04 and WH-05: dead jobs and the log of webhook deliveries are kept for 30 days, a setting each |
| 0.8.114 | 2026-12-25 | UI-03, UI-05, UI-18 and UI-40: the place of a list in its address, one bar and one table for every list, refusals in the language of the person, and a conflict that shows no id |
| 0.8.94 | 2026-12-22 | SEC-12 is enforced by `tools/check-workflows.ts`; the release workflow refuses the tag suffix `latest` and checks the hash of `SHA256SUMS` through a job output (review findings A5, C1, C2) |
| 0.8.93 | 2026-12-22 | SEC-10: the per-address and per-person limits of section 13.4 are on in every project, and `bieberkit doctor` warns about `TRUST_PROXY` in production (M3.1 review finding) |
| 0.8.92 | 2026-12-22 | SEC-22: `check:dependencies` and the supply-chain audit (M3.1) |
| 0.8.91 | 2026-12-22 | AI-06: the documentation site on Starlight, made from docs/ (M3.3; ADR 0006) |
| 0.8.90 | 2026-12-22 | MCP-01 to MCP-05: `@bieberkit/mcp` and `bieberkit mcp` (M3.3) |
| 0.8.89 | 2026-12-22 | AI-05: each package carries its docs and core carries `llms.txt`; the five skills of section 22.1 ship into a new project (M3.3) |
| 0.8.88 | 2026-12-21 | UPG-01 to UPG-04: `bieberkit upgrade` moves every `@bieberkit/*` pin to one version and runs the codemods in between, and `examples/` holds one sample app for each template that the upgrade is tested on (M2.7); DATA-24 says that `bieberkit migrate` runs the plugin steps |
| 0.8.87 | 2026-12-21 | TST-04: `BK_TEST_DIALECT` and `pnpm test:matrix` run the suite on each dialect, `describeEntityPermissions` generates the permission matrix per entity, and `actingWith` calls with exact permissions (M2.7) |
| 0.8.86 | 2026-12-21 | REG-01 to REG-08 and section 16.8: the registry is bundled with the CLI and `bieberkit add <app>/<name>` installs a block as owned source (UI-09, SITE-08, section 23.7; ADR 0067) |
| 0.8.85 | 2026-12-18 | MOD-10 and CF-01 to CF-07: the plugin `@bieberkit/plugin-custom-fields` adds runtime custom fields that are checked against definitions of the tenant (section 15.11; ADR 0066) |
| 0.8.84 | 2026-12-18 | MOD-14 and DOC-01 to DOC-08: the package `@bieberkit/documents` renders PDF documents in the worker as the person who asked, with `DOCUMENTS_RETENTION_HOURS` (sections 4.1, 9, 10.5, 15.10; ADR 0065) |
| 0.8.83 | 2026-12-17 | SEC-18, SEC-19, DEP-04: the server image runs on `dhi.io/node:26` by digest as user 1000, its SBOM and provenance come from BuildKit, and the job `image` of the CI scans it with Trivy (ADR 0058) |
| 0.8.82 | 2026-12-17 | DATA-21: the rule `shadow-writes` of `bieberkit check` reports a native write that sets a compared field and leaves its shadow column out; the list of rules names `layout` and `shadow-writes` |
| 0.8.81 | 2026-11-29 | SET-08 and UI-29: the system page, and the settings one group at a time with a search and where each value comes from |
| 0.8.80 | 2026-11-29 | UI-05, UI-33, UI-35 and SET-07: the name, logo, color, language and appearance that an administrator sets, through the slot `look` |
| 0.8.79 | 2026-11-29 | IO-05: the limits of imports and exports are settings |
| 0.8.78 | 2026-11-29 | USR-10, IO-06, AUD-03, NTF-04 and NTF-05: the options of users, the audit log and notifications are settings |
| 0.8.77 | 2026-11-29 | MED-07 and SET-05: the options of the media library are settings, read through the framework service `settingReader` |
| 0.8.76 | 2026-11-29 | SET-01 and SET-05: a setting can name a variable of the server, which holds until somebody stores a value, and a number has bounds |
| 0.8.75 | 2026-11-29 | UI-31: the media library laid out again, with a tree of folders, moves by dragging and an upload window (section 18) |
| 0.8.74 | 2026-11-29 | MED-05 and MED-06: moving a folder, the orders of the list and the files in no folder |
| 0.8.73 | 2026-11-29 | UI-30 and UI-35: sending in a window from the list of what was sent, and the slot of the buttons of a list (section 18) |
| 0.8.72 | 2026-11-29 | UI-03 and UI-35: the page of a record that cannot change, and the names of the values of a field (section 18) |
| 0.8.71 | 2026-11-29 | DATA-26: `f.hasOne()` and the unique relation that points back (section 10) |
| 0.8.70 | 2026-11-29 | DATA-20: conditions on a relation of a tenant entity (ADR 0048, which waits for review) |
| 0.8.69 | 2026-11-29 | AUTHZ-03, MOD-09 and META-04: access through `include` and inline lines (ADR 0047, which waits for review) |
| 0.8.68 | 2026-11-29 | UI-05: names of what the generic screens show, one spelling in a language, and the names that a screen reader says (section 18) |
| 0.8.67 | 2026-11-29 | UI-03, UI-24 and UI-26: the generic screens, the home page and My account as rebuilt (section 18) |
| 0.8.66 | 2026-11-29 | UI-31: the media library as rebuilt, and the call for the thumbnails of a page (section 18) |
| 0.8.65 | 2026-11-29 | UI-30: the notification screens as rebuilt (section 18) |
| 0.8.64 | 2026-11-29 | UI-32: the audit log screens as rebuilt (section 18) |
| 0.8.63 | 2026-11-29 | UI-28 and UI-29: the screens of roles and settings as rebuilt (section 18) |
| 0.8.62 | 2026-11-29 | DATA-16: what happens to the records that point at one that is marked as deleted |
| 0.8.61 | 2026-11-29 | IO-02: why a row of an import failed is said in the language of the admin (section 15.9) |
| 0.8.60 | 2026-11-29 | DATA-20: the delete rule of an optional relation between tenant entities (ADR 0046, which waits for review) |
| 0.8.59 | 2026-11-29 | UI-40: the window of an import (section 16) |
| 0.8.58 | 2026-11-29 | IO-06: the import of people, with their invitations at a rate (section 15.9) |
| 0.8.57 | 2026-11-29 | IO-02, IO-03 and IO-05: the imports of `@bieberkit/transfer`, with `TRANSFER_MAX_FILE_MB` (sections 9, 15.9) |
| 0.8.56 | 2026-11-29 | IO-03: `importKey` of `defineEntity` (section 10.1) |
| 0.8.55 | 2026-11-28 | UI-40 and IO-05: the admin exports through the server, in the language of the admin (section 15.9) |
| 0.8.54 | 2026-11-28 | IO-05: exports in XLSX, written on a thread with its own memory (section 15.9) |
| 0.8.53 | 2026-11-28 | IO-05 and ADR 0045: the exports of `@bieberkit/transfer`, with `TRANSFER_MAX_ROWS` and `TRANSFER_RETENTION_HOURS` (sections 4.1, 9, 15.9) |
| 0.8.52 | 2026-11-28 | UI-06, UI-24, UI-27, new UI-39 and UI-40: light by default with the choice of a person, the frame, the Users screens and the advanced table (`docs/modules/admin-ux.md`) |
| 0.8.51 | 2026-11-28 | 8: `APP_HOST`; `bieberkit dev` answers this machine alone |
| 0.8.50 | 2026-11-28 | API-05: the time to receive a request is kept for each one, so that a mount of files has more than a call of the API |
| 0.8.49 | 2026-11-28 | MED-07: `MEDIA_MAX_SIZE_MB` is the limit of an upload; an allowed type that the storage cannot check stops the boot |
| 0.8.48 | 2026-11-28 | S-01, S-04, MED-02 and ADR 0044 (Proposed): the local disk signs its URLs and takes uploads |
| 0.8.47 | 2026-11-28 | SEO-08 and ADR 0043: image variants with `sharp` installed by the project; section 3 on optional peers |
| 0.8.46 | 2026-11-28 | COMP-01, SEO-07: fragments are a contribution of a module; the CDN purge keys (`docs/modules/composition.md`) |
| 0.8.45 | 2026-11-28 | DATA-19, USR-03, USR-07, NTF-01, NTF-07 and ADR 0042 (accepted the same day): what a request of a tenant reaches |
| 0.8.44 | 2026-11-28 | CFG-11 and ADR 0041 (accepted the same day): a `single` project keeps the tenant columns and has one default tenant |
| 0.8.43 | 2026-11-28 | MED-07: `GET /api/v1/media/limits` for the media screen (UI-31) |
| 0.8.42 | 2026-11-28 | MOD-19 and 7.4: where each file of a module, a plugin and an admin part goes, with `bieberkit check layout`; `settings/` added, `i18n/` and `tests/` left out, for the texts are in `admin/messages/` and a test lies next to what it tests |
| 0.8.41 | 2026-11-28 | `schemaVersion` 2 of `_meta`: the pages, widgets, screens and menu entries of plugins left it (UI-02, META-02), and the loader of ADR 0037 is gone; admin-core still reads version 1. The code follows ADR 0040 from here |
| 0.8.40 | 2026-11-28 | ADR 0040 (accepted the same day by delegation) and `docs/modules/plugin-admin.md`: a plugin ships its own admin UI in fixed slots and a project builds its admin from its plugins (UI-34 to UI-38); no `auth-ui` plugin, the account screens are of `users` (12, UI-26); UI-03, UI-04, UI-10, UI-11, UI-24 to UI-32, the CLI table, 11.1 and 11.3 follow. The code still follows ADR 0025 and 0037 until the items of M2.2 land |
| 0.8.39 | 2026-11-28 | UI-26 and `docs/modules/admin-account.md`: a second factor is optional unless it is asked for (AUTH-05), TOTP is always on (AUTH-03), a password set by a link ends the sessions (AUTH-06), the links lead to the admin (USR-10), `mfaRequired` (USR-12) and `requireMfa` of a system role (ROL-06) |
| 0.8.38 | 2026-11-27 | ADR 0039 and `docs/modules/admin-identity.md`: the colors `frame` and `accent` and the bundled font (UI-23), the order of the menu and the box that goes to a page (UI-24), and `admin.brand` (UI-33) |
| 0.8.37 | 2026-11-27 | ADR 0038: content is `{ version: 1, blocks }`, the HTML serializer and the React renderer draw one checked element tree, and there is no raw HTML block (CNT-01, CNT-03) |
| 0.8.36 | 2026-11-27 | M2.2: the identity of the admin, its frame, and the screens of the base plugins in a `blank` project (UI-23 to UI-32) |
| 0.8.35 | 2026-11-27 | ADR 0037: the `admin` key of a plugin, its modules served under the admin, the host that a module gets, and `extensions` in `_meta` (UI-04) |
| 0.8.34 | 2026-11-27 | ADR 0036: `f.file()` and `f.image()`, the check of a file on a write, the upload of the admin to the storage with a signed URL, and the origin of the bucket in the policy of the admin (UI-11, SEC-01) |
| 0.8.33 | 2026-11-27 | MOD-09: inline collections are in the body and the answer of a record, are saved in its transaction with the permissions of the line entity, and the form edits them as a table (UI-11) |
| 0.8.32 | 2026-11-27 | UI-11: the search of a list with `q` over the fields that are `searchable()` (folded, a prefix of the text), relation pickers with server search, the name of a related row in a list, and `include` with `fields` |
| 0.8.31 | 2026-11-27 | UI-11: `.admin({ visibleWhen, requiredWhen })` on a field, conditions as data that the server enforces on create, update and bulk update and that `_meta` carries to the form |
| 0.8.30 | 2026-11-27 | ADR 0035: the admin draws tables, forms and long lists with Ant Design and keeps their logic in pure functions of `admin-core`, so UI-01, UI-10 and UI-12 no longer name TanStack Table, Form and Virtual; axe is a dev dependency of the browser tests |
| 0.8.29 | 2026-11-27 | M2.2: the list (filters, views, bulk changes, moves of a state field, CSV, phone cards, `n` and `/`), the input of a transition in `_meta`, the check of a form, lazy languages, and the hashed files of the release before kept for a day, with `ADMIN_ASSETS_DIR` (UI-03, UI-12, UI-13, UI-16, UI-17, UI-22) |
| 0.8.28 | 2026-11-27 | M2.2 resilience: retry and backoff, the offline state, route error boundaries, lazy screens and the 400 kB budget check, the reload on a missing chunk, the unsaved-change guard, local drafts, Ctrl+S, the 412 view with a three-way merge, and the reports of UI-21 (UI-12, UI-17 to UI-19, UI-21, UI-22; parts) |
| 0.8.27 | 2026-11-27 | M2.2 languages: the dictionaries of en, vi and zh, the translator, the choice of a language, the formats of numbers, dates and money, and the language switch of the admin (UI-05) |
| 0.8.26 | 2026-11-27 | M2.2 tokens: the `theme` key of the config, `@bieberkit/tokens` with the defaults, the validation, the Ant Design, CSS variable and Tailwind compilers, and the theme in the page of the admin (UI-06, TOK-01 to TOK-03) |
| 0.8.25 | 2026-11-27 | M2.1 H2 (ADR 0033, ADR 0034): entity extensions, `extends` with `defineExtension` and a table of the extending plugin with one row for each row of the target (PLG-06); the example of 11.1 and the text of 11.3 |
| 0.8.24 | 2026-11-27 | M2.1 H3: `bieberkit plugins` shows the graph with its edges and what each plugin owns, `make:plugin`, and `remove` that changes nothing when pnpm fails or the question is cancelled (PLG-03) |
| 0.8.23 | 2026-11-27 | M2.1 H4: `check boundaries` for relative and `node_modules` paths into a plugin and for exports patterns (PLG-01), and the rule `plugin-tables` (PLG-02) |
| 0.8.22 | 2026-11-27 | M2.1 H5: `DEPLOY_ID` names a deploy for DATA-08, `bieberkit migrate --deploy-id`, `BK_MIGRATE_REFUSED` names the waiting steps, and `BK_STEP_CONTRACT_NO_AFTER` |
| 0.8.21 | 2026-11-27 | Base plugins S6, operations: section 12.10, OPS-01 to OPS-06; `Idempotency-Key` on `DELETE`, per-actor limits, settings export and import, download audit of media, indexes and the tests at 100 000 rows |
| 0.8.20 | 2026-11-27 | Base plugins S6, audit: section 12.9, AUD-07 to AUD-09; the audit mirror, `after=` for a SIEM, legal holds and `kept` in `audit:prune` (ADR 0032) |
| 0.8.19 | 2026-11-27 | Base plugins S6, managed identities: section 12.8, IDN-02, IDN-03, ROL-08 and ROL-09; `USERS_MANAGED_EXTERNALLY`, `upsertExternalUser`, `setExternalDisabled`, groups and roles limited to a group |
| 0.8.18 | 2026-11-27 | Base plugins S6, policies: section 12.7, POL-01 to POL-05; the `PolicyReader` port (ADR 0031), the `security.*` settings, `ipRestricted` roles, known devices and the `guard` of a setting declaration |
| 0.8.17 | 2026-11-27 | Base plugins S5: section 12.6, AUD-01 to AUD-06; audit-log filters, one entry with its actor, the export, the actions, tenant reads, and `bieberkit audit:prune` in section 5.2 |
| 0.8.16 | 2026-11-27 | Base plugins S4: section 12.5, MED-01 to MED-08; media files of a tenant with fixed visibility, read URLs, deletion after commit, folders, filters and limits; S-06 names the type that a ready file keeps |
| 0.8.15 | 2026-11-26 | Base plugins S3: section 12.4, NTF-01 to NTF-07; the notifier, preferences, retention and module schedules; the sync queue runs an outbox job after the transaction of the dispatcher (BPL-04) |
| 0.8.14 | 2026-11-26 | Base plugins S2: section 12.3, SET-01 to SET-07; settings are declared with `defineSetting` and contributed under `settings` (ADR 0030) |
| 0.8.13 | 2026-11-26 | Base plugins S1: section 12.2, USR-01 to USR-12 and ROL-01 to ROL-08; the user service, auth migration 0.6.0 (`lastSignInAt`, `deletedAt`, the `lower(name)` index), invitations, deletion by anonymizing, the self and last-administrator guards and the escalation guard |
| 0.8.12 | 2026-11-25 | Base-plugin platform S0: BPL-01 to BPL-04 and IDN-01; disabled users, identity columns, typed mail/queue/cache services, authentication mail, outbox subscriptions and test-app mailbox/outbox helpers. Other base-plugin slices remain open |
| 0.8.11 | 2026-11-24 | UI-14: the address of the admin is `ADMIN_URL`, a path or a host of its own, and the build does not know it |
| 0.8.10 | 2026-11-24 | DATA-28: every table of the framework and of first-party plugins starts with `bk_` (ADR 0027) |
| 0.8.9 | 2026-11-24 | M1.9: the base image of the generated Dockerfile is `node:26-slim` by digest until the hardened image can be pulled (ADR 0026), the files of section 19.2 (`.dockerignore`, `.env.production.example`, `deploy/`), and the first k6 results against section 18.1 |
| 0.8.8 | 2026-11-24 | M1.8: the lock of the migrate role (DATA-25), `migrate --allow-destructive` in section 5.2, the base plugins and their services, the first admin slice without TanStack Table, Form and Virtual (ADR 0025), and the policy of the admin (UI-14) |
| 0.8.7 | 2026-11-24 | M1.6 and M1.7 (the defaults of `--yes` and the missing flags in section 5.1): traces and metrics without an SDK (OBS-02 to OBS-04, ADR 0023), the log package (ADR 0022), and in section 5.2 the command `bieberkit generate`, the names of the rules of `bieberkit check` and the ignore directive |
| 0.8.6 | 2026-11-22 | Section 11.2: the codes raised by `definePlugin` and by the manifest check (`PLG_NAME`, `PLG_MANIFEST_NAME`, and the existing ones), and how the short name of a plugin is derived. Found while implementing M1.1 |
| 0.8.5 | 2026-11-22 | Section 23.5: changeset files are exempt from the header, because their text becomes the changelog. Found while adding the first changeset of M1.1 |
| 0.8.4 | 2026-11-22 | ADRs 0010 to 0014: queue drivers and outbox rules (Q-01, Q-05, Q-07, Q-11, MOD-18), plugin manifest, resolver and migration steps (PLG-07, PLG-08, DATA-08, DATA-24, DATA-27), Better Auth on MikroORM's Kysely (AUTH-01, AUTH-09 to AUTH-11), own authorization translator (AUTHZ-02, AUTHZ-05, AUTHZ-06), release pipeline (SEC-13, SEC-15, SEC-16, SEC-21, section 24.2) |
| 0.8.3 | 2026-11-22 | ADR 0009: `EntityDef<Name>` with a generated `EntityRegistry`, descriptors compiled by pure functions, `f.custom` takes schema values, ORM-free entity files, bulk write helpers for shadow columns, serializer wording, SCH-07, SCH-08, DATA-26 |
| 0.8.2 | 2026-11-22 | ADR 0008: MikroORM 7.2 pinned, tenant foreign keys on `UNIQUE (tenant_id, id)`, shadow columns only for `ci` and `ci_ai` (`đ` folds to `d`), safe integer limit for money, `BEGIN IMMEDIATE` through a driver override |
| 0.8.1 | 2026-11-22 | Phase 0 decisions from ADR 0002 to 0007: Oxfmt kept with a header rule for frontmatter, `@bieberkit/log` package, Tiptap, MariaDB best effort, Starlight on Cloudflare Pages, `--license` flag, three open questions closed |
| 0.8 | 2026-11-22 | Independent review fixes: private caching for session-rendered pages, versioned plugin migrations, per-request tenant and cross-tenant reference checks, separate cache Valkey, Better Auth integration rules, unordered outbox with versions, honest cache guarantees, static plugin manifests, collation semantics, integer money, Vietnamese search, crypto-shredded audit, supply-chain fixes, P12 narrowed, MySQL 8.4, 15 minor fixes. Scope kept as is |
| 0.7 | 2026-11-21 | Structure, part 2: write path and outbox flow, durable workflows, metadata contract, site composition, generated files. Fixes: commit before response, synchronous cache purge after commit, extension tables for plugin fields |
| 0.6 | 2026-11-21 | Structure: package layers, project configuration, request pipeline, app structure, tenant resolution, job context, standard columns, validator conformance, generated types, outbox ordering |
| 0.5 | 2026-11-21 | Foundation review: ports and adapters principle, schema pipeline with Ajv and Zod Mini, module structure and error model, BentoCache, Oxlint and Oxfmt, tsdown, Node.js 26 by default with 24.12 minimum |
| 0.4 | 2026-11-21 | Review fixes: concurrency control, bulk and aggregate APIs, money and sequences, import and export, personal data, backups, mobile admin, conflict handling, site forms and consent |
| 0.3 | 2026-11-21 | Headless admin core with UI adapters, design tokens, block content, read path performance, actions and state machines, realtime, search, webhooks |
| 0.2 | 2026-11-21 | Public site with server-side rendering and SEO |
| 0.1 | 2026-11-21 | First complete draft |

## References

Versions and dates in this specification were checked on 2026-11-21 and should be re-checked before each phase.

- [MikroORM: defining entities with defineEntity](https://mikro-orm.io/docs/define-entity)
- [Drizzle ORM: schema declaration per dialect](https://orm.drizzle.team/docs/sql-schema-declaration)
- [pnpm: working with Docker](https://pnpm.io/docker)
- [pnpm: deploy command](https://pnpm.io/cli/deploy)
- [Docker: free Docker Hardened Images](https://www.docker.com/blog/docker-hardened-images-for-every-developer/)
- [npm: trusted publishers](https://docs.npmjs.com/trusted-publishers)
- [TanStack advisory GHSA-g7cv-rxg3-hmpx (May 2026 compromise)](https://github.com/TanStack/router/security/advisories/GHSA-g7cv-rxg3-hmpx)
- [Anthropic: donating Agent Skills to the Agentic AI Foundation](https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation)
- [Gloaguen et al., Evaluating AGENTS.md (arXiv 2602.11988)](https://arxiv.org/abs/2602.11988)
- [unstorage drivers](https://unstorage.unjs.io/drivers)
- [AdonisJS Drive on FlyDrive](https://docs.adonisjs.com/guides/digging-deeper/drive)
- [Apache License 2.0](http://www.apache.org/licenses/LICENSE-2.0)

* [TanStack Start 1.0 is stable](https://tanstack.com/blog/tanstack-start-1-0)
* [TanStack Start: SEO guide](https://tanstack.com/start/latest/docs/framework/react/guide/seo)
* [Astro 6 release](https://astro.build/blog/astro-6)

- [Vietnam Personal Data Protection Law 91/2025/QH15](https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Luat-Bao-ve-du-lieu-ca-nhan-2025-91-2025-QH15-625628.aspx)
- [PwC: Decree 356/2025/ND-CP on personal data protection](https://www.pwc.com/vn/vn/publications/2026/20260128-new-rules-personal-data-protection.pdf)

* [Oxlint: type-aware linting stable](https://oxc.rs/blog/2026-07-22-type-aware-linting-stable)
* [BentoCache](https://www.npmjs.com/package/bentocache)
* [tsdown](https://socket.dev/npm/package/tsdown/overview/0.22.0)
* [CASL releases](https://github.com/stalniy/casl/releases)
