<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-18-pdp-privacy.md
  @description Implementation plan of slice S6 of M2.4: the inventory in check, the read audit, retention, data subject requests and the change of PDP-06 (PDP-01, PDP-03 to PDP-06).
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

# Privacy implementation plan

- Status: Done on 2026-12-18

> **For agentic workers:** Use `superpowers:executing-plans` inline. All workers share the current checkout; do not make worktrees. Stage files by name. This is a maintainer-designed area: stop after the tests of S6b.

**Goal:** A project can list its personal data, see who read it, bound how long it is kept, and answer a data subject (PDP-01, PDP-03 to PDP-05), with PDP-06 amended to `[redacted]`.

**Architecture:** ADR 0064. A `check` rule and a read-audit hook (S6a), `retention` and `subjectField` on `defineEntity`, `anonymizeRecord`, the job `privacy.retention` and the request entity of `plugins/privacy` (S6b), the spec change (S6c).

**Tech stack:** MikroORM entities, Kysely where raw, Vitest. No new dependency.

**Spec:** `docs/adr/0064-privacy-retention-and-requests.md` (Proposed), `docs/modules/privacy.md`.

## Global constraints

- Audit entries never hold a value of a `pii` field.
- Every read and write is in the tenant of the request or the job (DATA-09).
- Only services open transactions (MOD-16). Nothing external inside a transaction.
- Tests are named after the requirement: `it('PDP-04 ...')`.
- `retention` and `subjectField` are public API of an area that the maintainer designs: propose, do not merge.

## Tasks

1. **Documents.** ADR 0064, `docs/modules/privacy.md`, this plan.
2. **S6a tests first, then implement** (done). The `privacy` rule of `check` and `--json` (PDP-01); the read audit in the entity routes (PDP-05). `requireRetention` moves to S6b, because it needs `retention`.
3. **S6b tests first, then stop** (done; the maintainer approved them). `retention` and `subjectField` on `defineEntity`, `anonymizeRecord`, the job `privacy.retention`, `PrivacyRequest`, the access export and the deletion (PDP-03, PDP-04).
4. **S6b implementation** (done), with an admin screen for requests. Two rulings: the request has its own routes, so a wrong move is `PRIVACY_REQUEST_STATE` and not the state machine's `DATA_TRANSITION_NOT_ALLOWED`, and the access file is `.json` because the storage allows `.txt`, `.csv` and `.json`.
5. **S6c** (done). PDP-03, PDP-04 and PDP-06 in the spec, the entity reference, `docs/modules/data.md`, roadmap evidence, changesets, `pnpm gate`, `pnpm check:api`.

## Review focus

- A list of 100 rows writes one audit row, and none holds a value.
- A row under a legal hold is never anonymized or deleted by retention.
- A second run of the job, and a request completed twice, change nothing.
- A `unique` field stays unique after anonymizing.
- The access export holds only the subject's rows of the tenant, in the fields the requester may read.
