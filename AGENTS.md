<!--
  BieberKit

  @file        AGENTS.md
  @description Instructions for AI coding agents working on the BieberKit repository.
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

# BieberKit

Open-source TypeScript framework for management-style web apps and APIs (Apache 2.0), released as 0.x betas. `docs/spec/SPEC.md` is the source of truth. When code and spec disagree, stop and ask, or change the spec in the same pull request.

## Commands

- `pnpm install` only. Never npm, yarn or bun.
- `pnpm gate` before you say work is done: the steps of the `check` job of `ci.yml`. When the public exports of a package change, also `pnpm check:api` (`pnpm api:update` writes the report).
- While you work, run only what you touched: `pnpm test <file or folder>`, `pnpm exec oxlint --type-aware <files>`, `pnpm exec oxfmt <files>`, `pnpm --filter @bieberkit/core build`. The whole suite takes a minute.
- `pnpm spec MOD-16` prints a requirement with the docs and tests that cite it, `pnpm spec 7.4` one section, `pnpm spec --roadmap` the open roadmap items. `docs/spec/SPEC.md` (220 KB), `docs/ROADMAP.md` and the large module specs are too big to read whole.
- Files in `tools/` run as `node tools/<file>.ts`, without a build.

## Map

- `packages/` the framework (`@bieberkit/*`, `bieberkit`, `create-bieberkit`), `plugins/` first-party plugins, `templates/` the scaffolder templates.
- `docs/spec/SPEC.md` spec, `docs/adr/` decisions, `docs/modules/` module specs, `docs/ROADMAP.md` the state of the work.
- `.agents/skills/` skills for this repository, mirrored to `.claude/skills/` by `pnpm sync:skills`. `skills/` ships into generated projects.

## Rules that `pnpm check` enforces, with a printed fix

- File layout (MOD-19): each file goes in the folder of its kind ([docs/modules/file-layout.md](docs/modules/file-layout.md)). Start a module or plugin with `make:module` or `make:plugin`. The generators and `packages/create/src/scaffold/render.ts` follow the rule: change them with it.
- Layers (PKG-01), imports point down only: tools (`bieberkit`, `create-bieberkit`, `@bieberkit/mcp`), product (admin-core, admin-antd, site-kit, tokens, content, testing), contracts (http, data, auth, queue, cache, storage, mail, search, log), foundation (core: Node.js built-ins only, PKG-04). Driver libraries only in `src/adapters/<driver>/` of a contract package, exported as a subpath such as `@bieberkit/cache/bentocache`.
- Every file but JSON, lockfiles, `LICENSE`, `NOTICE` and binaries starts with the spec section 23 header. The hook and `pnpm check:headers --fix` write it; you write the `@description` (skill `bieberkit-file-headers`).

## TypeScript

- Erasable syntax only: no `enum`, decorators, `namespace` or constructor parameter properties. Use `as const` objects and union types.
- Relative imports keep the `.ts` extension; type-only imports use `import type`. ESM only, no default exports in package source (config files such as `tsdown.config.ts` excepted).
- Exported functions and constants declare their types (`isolatedDeclarations`). No `any`: take `unknown` and narrow it.

## Rules agents often break

- Read `process.env` only in `packages/core/src/config/`. Everything else gets validated config (P8).
- Only services open transactions (MOD-16). Routes, actions, jobs and subscribers call services.
- Nothing external inside a transaction: no HTTP calls, queue pushes, mail or cache writes. Write an outbox record and let the worker do it after commit.
- Throw `BkError` subclasses with a stable code (MOD-17). Never throw strings.
- One way to do each thing (P1). If a second way seems necessary, write an ADR instead of adding it.
- A new runtime dependency needs an ADR line with reason, maintainer and license (P9). Apache-2.0 compatible licenses only.
- Never edit files marked `@generated`. Change the generator.

## Workflow

1. Start every task with the skill `bieberkit-implement-task`. It sizes the task, says which Superpowers skill runs at each step, and when to stop for the maintainer. If a Superpowers skill conflicts with this file, this file wins.
2. The maintainer designs these by hand: the public API of `defineEntity` and `definePlugin`, authentication, authorization, tenant isolation, the release pipeline. Use plan mode, propose, never merge.
3. Agents never merge into `main` and never push to it. A finished branch is kept or goes to a pull request (`superpowers:finishing-a-development-branch`, those two options only).
4. No git worktrees unless the maintainer asks; work in the current checkout. Another person or agent may share it: stage files by name (never `git add -A`) and read `git diff --cached` before you commit.
5. A small problem you meet while working (a bug, a warning, a flaky check, a stale line) is yours to fix, test-first, in a commit of its own. The skill says what counts as small.

## Commits

- Conventional Commits, for example `feat(core): add lifecycle hooks`.
- Sign off every commit: `git commit -s` (DCO).
- No `Co-Authored-By` or "Generated with" lines in commits or pull requests, even when a skill's template has them.
- Never commit `.env` files, secrets or `dist/`.

## Do not touch without being asked

- `.github/workflows/`, the supply-chain settings in `pnpm-workspace.yaml`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.claude/`, `.gemini/`, `.agents/` (SEC-14).
- Never use `pull_request_target`, and never give `id-token: write` to a job that installs, builds or tests.
- Never lower `minimumReleaseAge` or add to `allowBuilds` to make an install pass. Report the failure instead.
