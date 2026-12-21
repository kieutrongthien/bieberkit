<!--
  BieberKit

  @file        docs/audits/2026-12-22-supply-chain.md
  @description The supply-chain audit of M3.1: the runtime dependencies, their licenses, their ADR lines, the advisories and the findings.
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

# Supply-chain audit, 2026-12-22

- Roadmap item: M3.1, "Supply-chain audit of dependency list, licenses and ADR lines for each runtime dependency (P9)"
- Requirements: P9, SEC-11, SEC-12, SEC-13, PKG-04
- Done by: the implementing agent, on the lockfile of `feat/v-0.6` (0.6.1). The maintainer reads it and decides on the findings. This is not the independent review of M3.1, which a person who is not the author does.

## Method

1. The direct runtime dependencies (`dependencies` and `optionalDependencies`, not `workspace:`) of every published package and plugin: `node tools/check-dependencies.ts --list`.
2. For each, the license that the installed package declares, checked against the list that Apache-2.0 takes, and a line in an ADR that names it (P9). `pnpm check` runs this now (`check:dependencies`, `tools/dependency-audit.test.ts`), so a new dependency without both fails the gate.
3. The licenses of the whole production tree, with its transitive packages: `pnpm --filter "./packages/*" --filter "./plugins/*" licenses list --prod --json`.
4. The advisories of the registry: `pnpm audit --prod`.
5. The settings of the supply chain (SEC-11) by what happened: `pnpm install` ran with `minimumReleaseAge` of 7 days, `strictDepBuilds` and the allow list of builds unchanged, and installed the new `docs-site` workspace with no exception.

## Result

- **42 direct runtime dependencies, each with an allowed license and a line in an ADR.** `@bieberkit/core` has none (PKG-04), and a test keeps it so.
- **409 packages in the production tree of the published packages:** MIT 349, Apache-2.0 36, BSD-3-Clause 7, ISC 6, BSD-2-Clause 4, MPL-2.0 2, and one each of OFL-1.1, Unlicense, BlueOak-1.0.0, MIT-0 and 0BSD. None is GPL, AGPL, LGPL or unlicensed.
- **Advisories of the published packages: none.** `pnpm audit --prod` finds three moderate advisories, all of `css-what` below 8.1.0, and all under `docs-site` (Astro, through `svgo`), which is a tool of the build of the documentation site and ships to no one.

## The direct dependencies

| Package                         | Version  | License    | Used by                                         |
| ------------------------------- | -------- | ---------- | ----------------------------------------------- |
| `@aws-sdk/client-s3`            | 3.1169.0 | Apache-2.0 | @bieberkit/storage                              |
| `@aws-sdk/s3-request-presigner` | 3.1169.0 | Apache-2.0 | @bieberkit/storage                              |
| `@better-auth/api-key`          | 1.7.25   | MIT        | @bieberkit/auth                                 |
| `@better-auth/kysely-adapter`   | 1.7.25   | MIT        | @bieberkit/auth                                 |
| `@better-auth/passkey`          | 1.7.25   | MIT        | @bieberkit/auth                                 |
| `@casl/ability`                 | 7.1.3    | MIT        | @bieberkit/auth                                 |
| `@fontsource/be-vietnam-pro`    | 5.3.0    | OFL-1.1    | @bieberkit/admin-antd                           |
| `@mikro-orm/core`               | 7.2.13   | MIT        | @bieberkit/auth, @bieberkit/data and 4 more     |
| `@mikro-orm/migrations`         | 7.2.13   | MIT        | @bieberkit/data                                 |
| `@mikro-orm/mysql`              | 7.2.13   | MIT        | @bieberkit/data                                 |
| `@mikro-orm/postgresql`         | 7.2.13   | MIT        | @bieberkit/data                                 |
| `@mikro-orm/sql`                | 7.2.13   | MIT        | @bieberkit/data, @bieberkit/plugin-audit-log    |
| `@mikro-orm/sqlite`             | 7.2.13   | MIT        | @bieberkit/data                                 |
| `@react-email/render`           | 2.3.2    | MIT        | @bieberkit/server                               |
| `@tanstack/react-query`         | 5.108.0  | MIT        | @bieberkit/admin-antd                           |
| `@tanstack/react-router`        | 1.170.46 | MIT        | @bieberkit/admin-antd                           |
| `@tiptap/core`                  | 3.35.0   | MIT        | @bieberkit/admin-antd                           |
| `@tiptap/extension-table`       | 3.35.0   | MIT        | @bieberkit/admin-antd                           |
| `@tiptap/pm`                    | 3.35.0   | MIT        | @bieberkit/admin-antd                           |
| `@tiptap/react`                 | 3.35.0   | MIT        | @bieberkit/admin-antd                           |
| `@tiptap/starter-kit`           | 3.35.0   | MIT        | @bieberkit/admin-antd                           |
| `ajv`                           | 8.20.0   | MIT        | @bieberkit/data                                 |
| `ajv-formats`                   | 3.0.1    | MIT        | @bieberkit/data                                 |
| `antd`                          | 6.7.1    | MIT        | @bieberkit/admin-antd                           |
| `bentocache`                    | 1.6.1    | MIT        | @bieberkit/cache                                |
| `better-auth`                   | 1.7.25   | MIT        | @bieberkit/auth                                 |
| `better-sqlite3`                | 13.2.0   | MIT        | @bieberkit/data                                 |
| `bullmq`                        | 6.7.6    | MIT        | @bieberkit/queue                                |
| `fast-json-stringify`           | 7.3.6    | MIT        | @bieberkit/data                                 |
| `fastify`                       | 5.12.8   | MIT        | @bieberkit/http                                 |
| `fflate`                        | 0.8.3    | MIT        | @bieberkit/transfer                             |
| `file-type`                     | 22.3.0   | MIT        | @bieberkit/storage                              |
| `flydrive`                      | 2.2.0    | MIT        | @bieberkit/storage                              |
| `ioredis`                       | 5.11.1   | MIT        | @bieberkit/cache, @bieberkit/queue              |
| `kysely`                        | 0.29.9   | MIT        | @bieberkit/auth, @bieberkit/data and 5 more     |
| `nodemailer`                    | 10.6.0   | MIT-0      | @bieberkit/mail                                 |
| `pg`                            | 8.23.1   | MIT        | @bieberkit/queue                                |
| `pino`                          | 10.4.0   | MIT        | @bieberkit/log                                  |
| `react`                         | 19.3.1   | MIT        | @bieberkit/admin-antd, @bieberkit/server        |
| `react-dom`                     | 19.3.1   | MIT        | @bieberkit/admin-antd, @bieberkit/server        |
| `write-excel-file`              | 4.1.1    | MIT        | @bieberkit/transfer                             |
| `zod`                           | 4.6.7    | MIT        | @bieberkit/content, @bieberkit/data and 15 more |

## Findings

| #   | Finding                                                                                                                                                                                                                  | Proposed action                                                                                                                                                                                                                              | State                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 1   | `@fontsource/be-vietnam-pro` is in `dependencies` of `@bieberkit/admin-antd`, and ADR 0039 says it is a development dependency that nothing needs at run time. Its license is OFL-1.1, which covers a font and not code. | Decide which is true. If the font is only bundled by the build of the admin, move it to `devDependencies`. If a project that builds its own admin needs it installed, change the ADR line. The audit takes OFL-1.1 for `@fontsource/*` only. | Open: the maintainer decides, because it changes what a project installs |
| 2   | `lightningcss` (MPL-2.0) is in the tree of `@bieberkit/testing` through `vitest` and `vite`.                                                                                                                             | None. MPL-2.0 is file-level copyleft and compatible with Apache-2.0, and we do not change or ship its files. The audit lists MPL-2.0 as allowed for that reason.                                                                             | Closed                                                                   |
| 3   | `nodemailer` is MIT-0, `isbot` is Unlicense, `lru-cache` is BlueOak-1.0.0.                                                                                                                                               | None. All are permissive. `nodemailer` is named in ADR 0018.                                                                                                                                                                                 | Closed                                                                   |
| 4   | Three moderate advisories of `css-what` in `docs-site`.                                                                                                                                                                  | Update when Astro takes `svgo` with `css-what` 8.1.0 or later. The site builds our own Markdown, not selectors from outside. An override in `pnpm-workspace.yaml` is the maintainer's, because it is a supply-chain setting.                 | Open, build time only                                                    |
| 5   | The dependencies of the blocks of the registry and of the template pins of a new project are not in this list.                                                                                                           | The blocks are argued in ADR 0067 and checked by REG-05. Extend `check:dependencies` to `registry/blocks/*.json` when ADR 0067 is accepted.                                                                                                  | Open                                                                     |

## Not covered

- Maintainers of each package (P9 asks for an active maintainer): the ADR lines hold the names, and a test cannot say if a maintainer is still active. A person looks at `npm view <package> time.modified` at each release.
- Whether each dependency is the last version that `minimumReleaseAge` lets in: Renovate does this (SEC-13).
- The GitHub Actions and the release workflow: `tools/check-workflows.ts` checks SEC-13, SEC-15, SEC-16 and SEC-21, and the independent review of M3.1 covers them.
