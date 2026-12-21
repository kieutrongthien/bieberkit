<!--
  BieberKit

  @file        docs/audits/2026-12-22-security-review.md
  @description The record of the two reviews of M3.1 that the maintainer asked an agent to do: what was read, what was run, and each finding as fixed, recorded or refused.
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

# Security review of M3.1: record

## What this is, and what it is not

The maintainer asked an agent (the one that wrote most of this code, in the same session) to carry out the two reviews of M3.1. It read and ran what is listed below. **It is not independent**: the reviewer shares the blind spots of the author, so the roadmap items stay unticked until the maintainer decides what this record is worth. Ticking an **[M]** item is the maintainer's call (ROADMAP, "How agents use this file", rule 4).

Method: the questions of `2026-12-22-security-review-pack.md`, each answered by reading the code and, where a claim could be run, by a test. Nothing was tried against a deployed system, and the host settings (section 4) were not seen. The areas of authentication, authorization, tenant isolation and the release pipeline are maintainer-designed ([D]): a finding there is recorded with a recommendation and is not fixed.

Status words: **fixed** (a commit), **recorded** (true, accepted until the maintainer chooses a fix), **refused** (read, and not a defect).

## 1. Review against section 17 and ASVS 5.0 Level 2

| #   | Finding                                                                                                                                                                                                                                                                                       | Status                                                                                                                                                                                                                               |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A1  | **No general rate limit unless `SITE_URL` was set** (SEC-10, section 13.4 steps 2 and 4). Reproduced with a counter at 5000. The person limit was never wired                                                                                                                                 | **Fixed**, `6a20dae`: both limits on in every project, the site's service principal exempt from the person limit, a doctor warning for `TRUST_PROXY` in production, fail open when the counters do not answer. Numbers are constants |
| A2  | The first version of the fix made every request a 500 in the `web` role before migration (the table did not exist yet)                                                                                                                                                                        | **Fixed** in the same commit, found by the boot tests                                                                                                                                                                                |
| A3  | No rule of `bieberkit check` forbids a raw `fetch` in server code, so SEC-06 (`http.fetch` blocks private addresses) depends on review. Today the server packages have none: the site passes in a `fetch` to the project's own API, and mail and storage go through their drivers             | **Recorded.** Recommended: a `bieberkit check` rule next to the `sql` rule (SEC-05), with an allowlist for the two known uses                                                                                                        |
| A4  | Section 17 has no requirement for **file handling** (ASVS chapter on files): the type and size of an upload, the name it is stored under, `Content-Disposition` when it is served, a scan hook. The media plugin does some of this; none of it is a requirement, so nothing says it must stay | **Recorded.** Recommended: a SEC requirement and a test per behavior. Not reviewed beyond this                                                                                                                                       |
| A5  | **SEC-12** (CI installs with `--frozen-lockfile`) is true of every install today, and `tools/check-workflows.ts` does not check it, so a new job could drop it. `zizmor` and `actionlint` do not look for it either                                                                           | **Recorded** (the workflow checker is part of the release pipeline, a [D] area). Recommended: one more rule in `tools/lib/workflows.ts` with a test, as for SEC-15                                                                   |
| A6  | SEC-02, SEC-03 (the signed double-submit token), SEC-07 (production body of an error thrown in a plugin hook), SEC-08 (key size and algorithm), SEC-09 (third-party loggers) were **not re-examined** beyond finding their tests                                                              | **Not reviewed.** A person with cryptography experience should read SEC-08                                                                                                                                                           |
| A7  | ASVS 5.0 was not checked requirement by requirement. The chapter map in the pack names the nearest requirement of ours, no more                                                                                                                                                               | **Not reviewed.** This is the part that most needs a person                                                                                                                                                                          |

## 2. Review of tenant isolation, authorization and the release pipeline

### Authorization

| #   | Finding                                                                                                                                                                                                                                                                                                                                                                                                              | Status                                                                                                                                                                                                                                                                           |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | Default deny holds for every route of the 17 first-party plugins: 117 routes with a permission answer 401 to a caller with no session, and the server refuses to register a route with neither a permission nor `public: true` (`invalidRoute`, API-02)                                                                                                                                                              | **Test added**, `tools/anonymous-access.test.ts`                                                                                                                                                                                                                                 |
| B2  | 24 routes are `public: true`. Twelve are public on purpose (site layout, sitemap, look, consent, redirect lookup, preview by secret token). Twelve are `public: true` **so that their handler decides** (transfers, imports, `users/me`): each calls `principalIn(context)` first and answers 401 with no session. That pattern is not covered by default deny: a new route that forgets `principalIn` would be open | **Test added**: a public route must be on the list of "public on purpose" or answer 401 to a valid request with no session; a stale entry fails too. Recommended: a way to mark such a route in the type (for example `permission: 'dynamic'`) so that it is not `public` at all |
| B3  | The preview route (`GET /api/v1/pages/preview`) is open to whoever holds the token. Expiry, length and single use of the token were not read                                                                                                                                                                                                                                                                         | **Not reviewed**                                                                                                                                                                                                                                                                 |

### Tenant isolation

| #   | Finding                                                                                                                                                                                                                                                                                                                                                       | Status                                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B4  | The cross-tenant sweep (`tools/tenant-isolation.test.ts`) covers 6 of the 17 plugins (users, roles, settings, notifications, media, audit-log). The other tenant entities (custom fields, privacy requests, webhooks endpoints and deliveries) have tenant tests inside their own plugin, not in the sweep. A route of a **third-party** plugin is in neither | **Recorded.** Recommended: move the sweep to a function that takes the plugin list, and ask for it in the plugin checklist (`definePlugin` is a [D] area)                       |
| B5  | The tenant of a request: `X-Tenant` is accepted only if the user has a role in it (read at each request), an API key can only name its own tenant, and a request with no principal has none (`packages/auth/src/tenant.ts`)                                                                                                                                   | **Refused** (read, correct)                                                                                                                                                     |
| B6  | `asSystem` has six call sites outside tests: `reencrypt.ts` (after a key rotation), `search/indexing.ts` (a job, rows written with no tenant), `privacy/services/retention.ts` and `media/jobs/prune-pending.ts` (jobs), and the two messages in `entity-manager.ts` and `tenant.ts`. None sits in a route handler as written                                 | **Refused** for the four real uses. Not proven for the callers of `reencrypt`: no caller was found by name in non-test code, so whoever reviews should find how a rotation runs |
| B7  | The workflow engine reads a run by its id with no tenant filter (`readById`, `packages/workflows/src/engine.ts`). Its only callers are `advance` and the commit retry, and `advance` is called by the job with the id from the queue payload, which then runs the step as the tenant of the row. The routes use `readOwn`, which filters by tenant            | **Refused**, with a note: a job payload that a person could write would make this an IDOR, so nothing may expose `advance` through a route                                      |
| B8  | Raw SQL (`rawKysely`) does not pass the tenant filter. Of the files that use it, `aggregate.ts`, `sequence.ts`, the roles routes and the workflow engine all add the tenant by hand. SEC-05 checks how a statement is built, not that it names `tenant_id`                                                                                                    | **Recorded.** Recommended: a `bieberkit check` rule for a raw query on a table of a tenant entity with no `tenant_id` in it. Not every file of the list was read                |

### Release pipeline

`release.yml` was read in full. It starts only on a tag, has `permissions: {}` at the top and per job, no cache anywhere, no `pull_request_target`, every `uses:` pinned by SHA (all 19 in both files), `id-token: write` only in `publish`, which installs, builds and tests nothing, and a `verify` job that requires the tagged commit to be an ancestor of `origin/main` and the tag to match `package.json`.

| #   | Finding                                                                                                                                                                                                                                                                       | Status                                                                                                       |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| C1  | `SHA256SUMS` travels in the same artifact as the tarballs, so `sha256sum --check` in `publish` catches corruption and not tampering: whoever can change the artifact can change the file. The hash of `SHA256SUMS` could be a job output of `build`, which `publish` compares | **Recorded**, low: the artifact is written by the same run, and a compromised `build` step makes both anyway |
| C2  | The tag suffix `v0.6.1-latest` passes the `verify` regex (`^[a-z][a-z0-9]*$`) and publishes under the `latest` tag, which the comment says is for 1.0.0 and later                                                                                                             | **Recorded**, low (only the maintainer creates tags). Fix in `release.yml`: refuse the suffix `latest`       |
| C3  | The `build` job downloads a Chromium (`playwright install --with-deps`) that is not in the lockfile, in the job whose output is published                                                                                                                                     | **Recorded**, low: the browser runs the SEO tests only and the job holds no secret                           |
| C4  | `build` runs `pnpm check`, `lint`, `test` over the whole dependency tree on a tag, and its tarballs are what gets published with provenance. Provenance says where they were built, not that the build was clean                                                              | **Recorded**, inherent. Mitigated by SEC-11 (7 day age, no install scripts) and `check:dependencies`         |
| C5  | CODEOWNERS covers `.github/`, `tools/`, `skills/`, `.agents/`, `.claude/`, `pnpm-workspace.yaml` (SEC-14). `tools/check-workflows.ts` is itself in `tools/`, so a change to the checker needs the owner                                                                       | **Refused** (read, correct)                                                                                  |

## 3. Tests and changes made for this record

- `tools/anonymous-access.test.ts` (new): B1, B2.
- `6a20dae` (earlier): A1, A2.

## 4. What no file can show, for the maintainer

These live on GitHub and npm, not in the repository, and this review did not see them. Each is a way for SEC-14 to SEC-16 to be true in the files and false in practice.

1. A ruleset on `refs/tags/v*`: creation limited to the maintainer, no update, no deletion.
2. The environment `release`: required reviewer is the maintainer, and it accepts only `v*` tags.
3. Trusted publishing configured on npm for **each** package, with the workflow `release.yml` and the environment `release`. A package without it fails at the first publish.
4. A branch rule on `main` that requires the review of a code owner (otherwise CODEOWNERS is advice), and no bypass for the maintainer's own pushes if the aim is two eyes on `.github/`.
5. Private vulnerability reporting switched on, for SECURITY.md (SEC-20).
6. No long-lived `NPM_TOKEN` among the secrets of the repository or the organization (SEC-15).

## 5. What would make these two reviews count

A person who did not write the code reads sections 1 and 2, repeats what they doubt, and takes on A6, A7, B3 and the half of B6 that is open. They record what they found in a new dated file in this folder. The maintainer then ticks the items.
