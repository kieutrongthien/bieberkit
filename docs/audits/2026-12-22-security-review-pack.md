<!--
  BieberKit

  @file        docs/audits/2026-12-22-security-review-pack.md
  @description The evidence map for the review of M3.1 against section 17 and OWASP ASVS 5.0 Level 2: for each requirement the code and the tests that cite it, what the author could not show, and the questions for the two independent reviews.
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

# Security review pack (M3.1)

**This is not the review.** The two roadmap items tagged **[M]** ask for a person who did not write the code. This file is the author's side: where the evidence is, so that the reviewer starts from the claims and tries to break them. It claims nothing about ASVS compliance. Nobody has checked the ASVS requirements one by one, and the table of chapters below says which requirement of ours the author thinks is the nearest, not that it satisfies the chapter.

Written 2026-12-22 on `feat/v-0.6`. Find the tests of a requirement with `pnpm spec <ID>`.

## 1. The requirements of section 17

"Evidence" is what exists in the repository. "Not shown" is what the author did not see proven, and is where a reviewer should look first.

| ID                            | Evidence                                                                                                                      | Not shown                                                                                                                                                                                                                                                    |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SEC-01 headers                | `packages/http/src/security.ts`, `static.ts`, `server.ts`; `security.test.ts`, `mount.test.ts`, `admin-core/src/look.test.ts` | The CSP of a real built admin and a real site page in a browser. The tests read the header, not what a browser blocks                                                                                                                                        |
| SEC-02 CORS                   | `security.ts`; `security.test.ts` (SEC-02)                                                                                    | A check that a `null` origin and a wildcard are refused at config load, not only at request time                                                                                                                                                             |
| SEC-03 CSRF                   | `packages/http/src/csrf.ts`; 29 tests, among them `auth/src/end-to-end.dialects.test.ts` and `flows.dialects.test.ts`         | The signed double-submit token has a test of its own? The tests found cite Fetch Metadata. Read `csrf.ts` against the text of SEC-03                                                                                                                         |
| SEC-04 schema validation      | `entity-routes.test.ts`, `entity-aggregate.test.ts`                                                                           | Routes that plugins write by hand (not generated from an entity)                                                                                                                                                                                             |
| SEC-05 SQL                    | `packages/cli/src/check/rules/sql.ts`; `check.test.ts`                                                                        | The rule is static: a statement built in a helper in another file is not seen                                                                                                                                                                                |
| SEC-06 SSRF                   | `packages/http/src/http-fetch.ts`; 18 tests                                                                                   | Any `fetch(` or driver call that does not go through `http.fetch` (mail transports, storage adapters, webhooks, `cache/src/purge.ts`). No rule of `bieberkit check` forbids a raw `fetch`                                                                    |
| SEC-07 problems               | `problem.ts`, `errors.test.ts`                                                                                                | A production run with an error thrown inside a plugin hook, to see the body and the log                                                                                                                                                                      |
| SEC-08 encryption             | `data/src/orm/encryption.ts`, `reencrypt.ts`; 50 tests, `auth/src/rotation.dialects.test.ts`                                  | The size of the key derivation and the choice of the algorithm: a cryptographer's read. The behavior after `APP_KEY_PREVIOUS` is removed                                                                                                                     |
| SEC-09 redaction              | `core/src/logging/logger.ts`; 20 tests                                                                                        | Third-party libraries that log on their own (the ORM, Better Auth)                                                                                                                                                                                           |
| SEC-10 rate limits            | `auth/src/limits.ts`; `limits.dialects.test.ts`                                                                               | Limits on routes other than sign in, sign up and password reset. The text says "rate limits" in general. TRUST_PROXY handling with a forged `X-Forwarded-For`                                                                                                |
| SEC-11 pnpm                   | `pnpm-workspace.yaml`; generated `pnpm-workspace.yaml` in `create.test.ts`                                                    | Nothing enforces it for a project that changed the file                                                                                                                                                                                                      |
| SEC-12 CI installs            | `ci.yml`, `release.yml` (`--frozen-lockfile`)                                                                                 | A check that a new job keeps the flag: the workflow checker does not look for it                                                                                                                                                                             |
| SEC-13 pinned actions         | 13 and 6 `uses:` pinned by SHA                                                                                                | Same: `zizmor` may cover it, the author did not confirm which rule                                                                                                                                                                                           |
| SEC-14 agent config           | `.github/CODEOWNERS` lists `/AGENTS.md`, `/.agents/`, `/.claude/`; `tools/check-agent-docs.ts`                                | Whether CODEOWNERS is enforced: a branch ruleset that requires the review of owners is a setting of the host, not a file                                                                                                                                     |
| SEC-15, 16, 21 release        | `tools/check-workflows.ts`, `tools/lib/workflows.test.ts`                                                                     | **The settings that live on the host and not in the repository**: the ruleset on `refs/tags/v*`, the environment `release` with its reviewer and tag rule, and trusted publishing configured on npm for each package. The checker reads files only           |
| SEC-17                        | Rationale only; the three rules are SEC-15, 16 and 21                                                                         |                                                                                                                                                                                                                                                              |
| SEC-18, 19 image              | `create/src/deploy.test.ts`; job `image` of `ci.yml` (Trivy by digest)                                                        | The tests read the generated Dockerfile and compose files; the image that a project builds and runs under a real engine is checked by the job `image` only for the server. The site image (§19.7) is outside that job (`docs/modules/deploy.md`, "Not done") |
| SEC-20 disclosure             | `SECURITY.md`, `docs/security-response.md`                                                                                    | A real report through the channel. The tabletop used a synthetic one                                                                                                                                                                                         |
| SEC-22 licenses and ADR lines | `tools/check-dependencies.ts`; `docs/audits/2026-12-22-supply-chain.md`                                                       | Registry blocks are not audited                                                                                                                                                                                                                              |

## 2. Personal data (section 17.6)

| ID                 | Evidence                                                                 | Not shown                                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| PDP-01 inventory   | `cli/src/check/privacy.ts`; 17 tests                                     |                                                                                                                                              |
| PDP-02 consent     | `plugins/privacy`; one test file                                         | Withdrawal on every purpose, and the record of source                                                                                        |
| PDP-03 requests    | `data/src/orm/anonymize.ts`, `retention.ts`; 26 tests                    | The entities that name no `subjectField` are listed as left out: whether a reviewer agrees with what is left out                             |
| PDP-04 retention   | `retention.ts`; 29 tests                                                 | A job on a database with millions of rows                                                                                                    |
| PDP-05 read audit  | `http/src/entity-pii-audit.ts`; `testing/src/pii-audit.dialects.test.ts` | Reads that do not go through the entity routes (a plugin route, an export, the MCP server of `bieberkit mcp`)                                |
| PDP-06 audit diffs | `data/src/orm/audit.ts`, `schema/pii.ts`; 11 tests                       | The `[redacted]` rule applies "when the entity is named": an entity that is not named keeps its values. Confirm there is no way to forget it |

## 3. OWASP ASVS 5.0 chapters, nearest requirements

Our nearest requirement for each chapter, and what has no requirement at all. A chapter with "none" is not a failure by itself: the reviewer decides whether Level 2 asks for more.

| ASVS chapter                        | Nearest in BieberKit                                                       |
| ----------------------------------- | -------------------------------------------------------------------------- |
| Encoding and sanitization           | SEC-01, SEC-05; the React escaping of the admin                            |
| Validation and business logic       | SEC-04                                                                     |
| Web frontend security               | SEC-01, SEC-02, SEC-03                                                     |
| API and web service                 | SEC-02, SEC-03, SEC-04, SEC-07                                             |
| File handling                       | `plugins/media` and `@bieberkit/storage`: **no requirement of section 17** |
| Authentication                      | AUTH-03, AUTH-04, SEC-10                                                   |
| Session management                  | AUTH-* (sessions, cookies `__Host-`), SEC-03                               |
| Authorization                       | AUTHZ-01 to AUTHZ-06, DATA-09                                              |
| Self-contained tokens               | None named. API keys: `auth/src/api-keys.dialects.test.ts`                 |
| OAuth and OIDC                      | Out of scope: no provider yet (ROADMAP, M2)                                |
| Cryptography                        | SEC-08                                                                     |
| Secure communication                | SEC-01 (HSTS); TLS is the deployment's                                     |
| Configuration                       | `process.env` read in one place (P8), SEC-11                               |
| Data protection                     | SEC-08, SEC-09, PDP-01 to PDP-06                                           |
| Secure coding and architecture      | SEC-05, SEC-06, SEC-07                                                     |
| Security logging and error handling | SEC-07, SEC-09, the audit log                                              |
| WebRTC                              | Not applicable                                                             |

## 4. Questions for the independent review of tenant isolation, authorization and the release pipeline

Tenant isolation (DATA-09, DATA-15, DATA-19; `tools/tenant-isolation.test.ts` calls every route of the first-party plugins as tenant B against rows of tenant A):

1. A route of a **third-party** plugin is declared with `definePlugin`: does the test of the suite catch a route that skips the filter, or does it only cover the plugins in this repository?
2. `asSystem()` is audit-logged. Is every use in `packages/` and `plugins/` either a job with no tenant or a reviewed exception? The author found it in eight files outside tests: `data/src/orm/{reencrypt,entity-manager,connect,tenant,audit}.ts`, `search/src/indexing.ts`, `plugins/privacy/src/services/retention.ts`, `plugins/media/src/jobs/prune-pending.ts`. Each is a job or the ORM itself; the reviewer confirms none is reachable from a request.
3. Raw SQL with `sql\`\``bypasses the filter. SEC-05 only checks how the string is built, not that it names`tenant_id`.
4. The tenant of a request comes from the resolver: can a header that a client sends choose it in production? (`TENANT_HEADER` exists for tests.)
5. Queue jobs, the outbox worker and the scheduler run with no request: which tenant do they carry?

Authorization (AUTHZ-01 to AUTHZ-06):

6. Is every generated route behind a permission, with no default of "allow"? `plugin-permissions-coverage.test.ts` covers the plugins; the entities of a project are covered by the generator only.
7. Field-level permissions on read and on write, and on the export of `@bieberkit/transfer`.
8. API keys: the scopes that a key can have against the permissions of the person who made it.

Release pipeline (SEC-15, SEC-16, SEC-21, ADR 0014): read `release.yml` and `ci.yml`, then check the host settings that no file shows (section 1, row SEC-15). Try to answer: where could code of a pull request run with the OIDC token, or with a cache that a release reads?

## 5. What a reviewer should record

A finding is **fixed** (commit), **recorded** (with the reason it is accepted, in the section 26 open questions or an ADR), or **refused** (why it is not a defect). The roadmap item may be ticked by the maintainer when each finding has one of the three.

## 6. The author's own reading of some questions (not a review)

Read on 2026-12-22 by the author, who wrote the code and so sees what the code was meant to do. A reviewer should repeat these, not rely on them.

- **A general rate limit was not on by default (SEC-10, API-12, section 13.4 steps 2 and 4). A finding, fixed the same day (see the end of this bullet).** `packages/server/src/boot.ts` wires `ipLimiter` (1200 requests a minute for each address) only when `SITE_URL` is set, and `userLimiter` is never wired. Section 13.4 says every request gets a coarse per-IP limit and then per-user and per-API-key limits. Reproduced on 2026-12-22 with a throwaway test in `packages/server`: a booted project with no `SITE_URL` and the per-IP counter at 5000 answered three requests to `/api/v1/meta` with no 429, and the same project with `SITE_URL` set answered all three with 429. A project with no site therefore has no limit on the API except the per-IP and per-account limits of sign in, sign up and password reset (AUTH-06). The pipeline supports both limiters (`packages/http/src/server.ts`, tests in `pipeline.test.ts`), so the fix is in the wiring. It is not made here because it changes the default behavior of every generated API (which numbers, what a 429 does to the admin, what an API key may do) and touches authentication, which the maintainer designs. Decided not to wire it in this session, for a reason beyond the design: the address that the limiter counts is the one that `TRUST_PROXY` resolves, and `TRUST_PROXY` is `false` by default. A project behind a load balancer that did not set it would see every visitor as the address of the balancer, and a limiter that is always on would then refuse the whole deployment after 1200 requests a minute. The default and the check (for example a `bieberkit doctor` warning when a limiter is on and `TRUST_PROXY` is off in production) have to be chosen together. Recommended: wire the per-IP limiter always, with the counters of the auth limiter, add a per-user and per-key limiter with a setting for each number, and add a test in `packages/server` that a project with no `SITE_URL` answers 429.
  **Fixed** (maintainer's go-ahead, 2026-12-22): `packages/server/src/limits.ts` makes the per-address limiter (1200 a minute) and a per-person or per-key limiter (600 a minute), `boot.ts` wires both in every project, the service principal of the site is exempt from the person limit (`packages/http/src/server.ts`), and `bieberkit doctor` warns in production when `TRUST_PROXY` is off. Tests: `packages/server/src/limits.test.ts`, `pipeline.test.ts`, `seed-doctor.test.ts`. What a reviewer should still ask: the numbers are constants, not settings; the person limit counts API keys by the id of their principal; and a project behind a proxy that does not set `TRUST_PROXY` is now limited as one address, which the warning names but does not stop.
- **Question 4 (tenant from a header).** `X-Tenant` is read by `packages/auth/src/tenant.ts`. For a person it is accepted only when the user has a role in that tenant (checked at each request, not cached), for an API key it must equal the tenant of the key, and a request with no principal gets no tenant. The header does not choose a tenant by itself. `TENANT_HEADER` in `@bieberkit/testing` is the name of this same header, not a second path.
- **SEC-06 and raw `fetch`.** No server-side package calls `fetch` directly except through the `fetch` that the generated site passes in (`create/src/scaffold/site*.ts`), which calls the API of the project at an address from its own config. The mail and storage transports go through their drivers (`nodemailer`, the S3 client) to an address that the operator sets. That is fewer calls than the question feared, but no rule of `bieberkit check` forbids a new raw `fetch`, so the guard depends on review.
