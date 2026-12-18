<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-17-m24-cross-cutting.md
  @description Master plan that splits milestone M2.4 (cross-cutting features) into ordered slices with their design, gate and test needs.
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

# M2.4 Cross-cutting features: master plan

- Status: In progress

> **For agentic workers:** Use `superpowers:executing-plans` inline. This is a master plan: each slice below gets its own design (ADR or module spec) and its own detailed plan file before code. Steps use checkbox syntax. All workers share the current checkout; do not make worktrees.

**Goal:** Close the eight open items of M2.4 in `docs/ROADMAP.md` (lines 414 to 422), and unblock what waits on them: UI-13 in M2.2 (cache invalidation from realtime), the live progress of import and export (ADR 0045), the push of notifications, and the mail of the account screens (`docs/modules/admin-account.md`).

**Done when:** every item of M2.4 is ticked with evidence, `pnpm gate` and `pnpm check:api` pass, and the spec still describes what the code does.

## Where the work stands (checked on 2026-12-17)

| Item                            | State in the repository                                                                                                                                                                                                                                                                 |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Realtime (RT-01 to RT-05)       | Nothing built. No `text/event-stream` anywhere. `ioredis` is already a dependency of `queue` and `cache`; the shutdown sequence of section 19.4 exists in `server/src/boot.ts`.                                                                                                         |
| Workflows (WF-01 to WF-06)      | Nothing built. `define-module.ts` only mentions workflows in a comment. The queue, the outbox and subscriptions exist and are what WF-02 to WF-04 build on.                                                                                                                             |
| Search (SR-01, SR-02)           | `packages/search` is an empty stub. The list search `q` exists and is tested (`data/src/schema/fields.test.ts`, `http/src/entity-search.test.ts`, `testing/src/search.dialects.test.ts`), but through a folded shadow column and `$like`, **not** the token table that SR-01 describes. |
| PDF (MOD-14)                    | Nothing built, no PDF library chosen. The `worker_threads` pool of Q-09 exists in `queue/src/pool.ts`.                                                                                                                                                                                  |
| Webhooks (WH-01 to WH-03)       | Nothing built. `http.fetch` with the SSRF guard (WH-02, WH-04) exists in `packages/http`.                                                                                                                                                                                               |
| Privacy (PDP-01 to PDP-06)      | PDP-02 done for visitor consent only (`plugins/privacy`, ADR 0051). PDP-01: `.pii()` and `piiFields` exist, `check` does not print the inventory. PDP-06: `redactPii` writes `[redacted]` in audit diffs, which is not the per-person key of the spec. PDP-03 to PDP-05 not built.      |
| `custom-fields` (MOD-10)        | Nothing built. `defineExtension` (ADR 0033, 0034) exists for typed extension tables.                                                                                                                                                                                                    |
| Mail templates (M-02)           | Not built; mails are English only. The HTML serializer of CNT-05 exists in `@bieberkit/content`.                                                                                                                                                                                        |
| Import and export (IO-01 to 06) | Done. Its progress is polled until realtime exists.                                                                                                                                                                                                                                     |

## Decisions that need the maintainer before work starts

1. **SR-01 and the code disagree.** The spec says words go in a token table; the code folds each searchable field into a shadow column. Either the spec changes to describe the shadow column (and the token table becomes a follow-up for the plugin engines of SR-02), or the code moves to the token table. Recommended: change the spec, because the shadow column is tested on three dialects and the token table is only needed once a field holds more than one word to match by prefix, which `$like` on the folded text already does. AGENTS.md says to stop and ask in this case.
2. **New runtime dependencies (P9).** A PDF renderer (MOD-14) and React Email (M-02) each need an ADR line with reason, maintainer and license. Check first whether ADR 0018 covers React Email; it names nodemailer only.
3. **Maintainer-only areas (AGENTS.md, Workflow).** RT-01 (events filtered by permission and tenant), PDP-03 and PDP-06 (deletion and keys over the audit trail) and the permission of a printable document (MOD-14) touch authorization or tenant isolation. Each runs in plan mode and stops after its tests for the maintainer.

## Order and dependencies

```
M-02 mail ─────────────────────────────┐ (independent, small, first win)
RT realtime ─┬─> WF-06 live view       │
             ├─> UI-13 (M2.2 item)     │
             └─> transfer progress     │
SR search ─────────────────────────────┤
WH webhooks ──(needs domain events)────┤
WF workflows ─(needs queue, events)────┤
PDP privacy ───────────────────────────┤
MOD-14 PDF ────────────────────────────┤
MOD-10 custom-fields ──────────────────┘
```

Order: **S1 realtime, S2 mail templates, S3 search, S4 webhooks, S5 workflows, S6 privacy, S7 PDF, S8 custom fields.** S1 goes first because three finished or half-finished items wait on it. S2 is independent and small, so it can run beside S1 if the maintainer wants a parallel branch. S5 comes after S1 so that WF-06 can show live state. S8 is last because it is the one with the weakest dependants.

## Slices

Each slice: requirement IDs, the design document it needs, the tests that come first, the gate, and what the commit ticks. Test names follow the rule `it('RT-01 ...')`.

### S1. Realtime (RT-01 to RT-05) **[D]**

- **Design:** brainstorming, then ADR 0059 (event envelope, which events are published, how the permission and tenant filter works, the replica fan-out channel) and a module spec `docs/modules/realtime.md`. Question to settle: does the filter run once when a stream opens and again for each event, as IO-05 does for exports? Recommended: yes, both, so a revoked right ends the stream.
- **Tests first:** an SSE route that streams only the events the session may read, in its tenant (two tenants, two roles, on three dialects where the filter reads data); heartbeat every 25 s with fake timers (RT-04); `X-Accel-Buffering: no` and `Cache-Control: no-cache` headers; two replicas through Valkey (`testing` with the real driver, skipped when there is none); no Valkey means a documented `503` or `204` that the admin reads as "poll" (RT-02); on shutdown the stream sends `retry:` and closes right after step 1 of 19.4 (RT-05, extends `server/src/boot.test.ts`).
- **Code:** a `realtime` part in `@bieberkit/http` (route) and `@bieberkit/server` (shutdown hook), the Valkey publisher on the existing `ioredis`, an event source fed from the outbox, no new dependency.
- **Admin (RT-03):** `admin-core` hook that invalidates TanStack Query keys from events; the inbox of `plugin-notifications` drops its one-minute poll when the stream is up; the transfer progress of `@bieberkit/transfer` streams. Browser test in `e2e/` with axe untouched.
- **Ticks:** M2.4 realtime, the blocked part of the M2.2 item at line 354 (UI-13). Fix the stale words in lines 354, 388 and `base-plugins-complete.md:58` that say realtime is M2.5; it is M2.4.
- **Maintainer gate:** stop after the tests.

### S2. Mail templates (M-02)

- **Design:** none if ADR 0018 covers React Email, otherwise one short ADR line (P9). The spec is exact. Module spec `docs/modules/mail.md` gets a "Templates" section.
- **Tests first:** a template renders in en, vi and zh with the right subject and text part; a missing translation falls back to `en` and is reported; a block document renders through the CNT-05 serializer and stays sanitized (a `<script>` block is refused); the account mails (`invitation`, `reset`, `second factor`) use templates; the header-injection rules of M-03 still hold.
- **Code:** `@bieberkit/mail` template registry (`defineMailTemplate`), the three locales, the language of the recipient from their profile, then the callers in `plugin-users` move off English strings.
- **Ticks:** M-02. Remove the line "The mails stay in English until M-02" from `admin-account.md`.

### S3. Search (SR-01, SR-02)

- **Design:** resolve decision 1 first. Then ADR 0061 (0060 went to mail templates) for the contract: `search.index(entity, record)`, `search.query(...)`, a `database` driver, and the job that indexes on every write event (SR-02), with the `pg_trgm` driver as an optional second adapter on PostgreSQL only.
- **Tests first:** Vietnamese normalization table (`Nguyễn Thị Lan` found by `nguyen lan`, `đ` to `d`, NFC against NFD input) on SQLite, PostgreSQL and MySQL; a write enqueues an index job and the job is idempotent; a deleted record leaves the index; tenant and permission filtering of results.
- **Code:** fill `packages/search` (contract and `src/adapters/database`), reuse the folding of `data` rather than copy it (P1).
- **Ticks:** M2.4 search; record in the spec what SR-01 now says.

### S4. Webhooks plugin (WH-01 to WH-03)

- **Design:** module spec `docs/modules/webhooks.md` (made with `make:plugin`). Settle: which events are selectable, the signature header format (`t=<unix>,v1=<hex>`), the retry schedule and when a delivery is `dead`, and whether the secret is shown once.
- **Tests first:** HMAC-SHA256 over `timestamp.body` verifies and a changed body fails; delivery goes through the queue with exponential backoff and a log row per attempt; an endpoint that resolves to a private address is refused by the SSRF guard (WH-02); the secret is stored encrypted (`.encrypted()`) and never in the audit diff; an inbound helper verifies a signature and only enqueues (WH-03).
- **Code:** `plugins/webhooks` with entities `endpoint` and `delivery`, a subscriber on the outbox, a job, admin screens as an admin part (UI-25 rules).
- **Ticks:** M2.4 webhooks.

### S5. Workflows (WF-01 to WF-06) **[D]**

- **Design:** brainstorming, then the next free ADR (0062 or later) and `docs/modules/workflows.md`. This is the largest design of the milestone. Settle: the shape of `defineWorkflow` and how a module contributes it (the contribution point is named in `define-module.ts`), the state tables, idempotency keys, how a wait on an event or timer is stored without holding a worker (WF-04), and how a workflow waits for an entity transition (WF-05, no approval rule in workflow code).
- **Tests first:** a crash after step 2 resumes at step 3 and not step 1 (WF-02); a step that fails for good runs the compensations in reverse order and ends `compensated`, or `failed` when a compensation fails (WF-03); a wait on a timer and on an event survives a restart and holds no worker (WF-04); a transition event wakes the workflow (WF-05); retry and cancel permissions (WF-06). Dialect tests on three dialects for the state tables.
- **Code:** `@bieberkit/queue` or a new `workflows` part of `core` and `queue` (decide in the ADR; a new package needs the skill `bieberkit-new-package` and its own ADR line), the admin view as a part of a plugin or of the shell.
- **Ticks:** M2.4 workflows. Add the shipped skill `bieberkit-add-workflow` to M3.3 notes only; it is not part of this milestone.
- **Maintainer gate:** stop after the tests.

### S6. Privacy plugin, the rest (PDP-01, PDP-03 to PDP-06) **[D]**

Split into three sub-slices because the parts are independent.

- **S6a. Inventory in `check` and PII read audit (PDP-01, PDP-05).** Tests first: `bieberkit check` prints every `pii` field with entity and retention rule, in a fixed order, and exits non-zero when a `pii` field has no retention rule if the project asked for it; a read of a `pii` field writes an audit row. `piiFields` already exists, so this is a new `check` rule and an audit hook.
- **S6b. Data subject requests and retention (PDP-03, PDP-04).** Tests first: a request has a due date and a status; access produces a machine-readable export that goes through the rules of IO-05; deletion anonymizes `pii` fields and keeps the audit trail; `retention` on an entity makes a scheduled job anonymize or delete expired rows, test-first with a fake clock on three dialects. `retention` on `defineEntity` is a public API change of an area the maintainer designs: propose it, do not merge.
- **S6c. Crypto-shredding of the audit (PDP-06).** The current code writes `[redacted]`, so audit rows hold no value at all. The spec wants the value encrypted under a per-person key that a deletion destroys. Decide in an ADR whether the audit diff keeps the value at all: `[redacted]` already meets the privacy goal and costs nothing, while the per-person key allows an investigation of a breach (PDP-05). Recommended: ADR 0062 asks the maintainer to choose; do not build the key store before that answer.
- **Ticks:** M2.4 privacy only when S6a to S6c are done; tick PDP IDs in the Evidence text as each lands.

### S7. PDF documents (MOD-14) **[D]**

- **Design:** ADR 0063 chooses the renderer (candidates: `@react-pdf/renderer`, or HTML to PDF through a headless browser; the first needs no browser in the image and runs in `worker_threads`) with the P9 line, and `docs/modules/documents.md`.
- **Tests first:** a template declares an entity and a permission; a request without the permission is refused and one in another tenant finds nothing; the render runs in the pool of Q-09, not on the event loop; fonts for Vietnamese render (a golden test on the extracted text); the PDF is stored through the storage contract and served with a signed link.
- **Code:** `defineDocument`, a job, a route `POST /api/v1/<entity>/:id/documents/:name`, a button slot in the admin.
- **Ticks:** M2.4 PDF.
- **Maintainer gate:** stop after the tests (permission check).

### S8. `custom-fields` plugin (MOD-10)

- **Design:** brainstorming, then `docs/modules/custom-fields.md`. Settle: field definitions as an entity, one JSON column on an extension table (builds on ADR 0033), the runtime schema (a small subset: text, number, date, boolean, select), merging into the API and `_meta` of the target like `extends` does, and equality filtering only.
- **Tests first:** a definition added at runtime validates values on save and rejects a wrong type; the field appears in `_meta` and in the form; equality filter works and a range filter is refused with a stable code; removing a definition keeps the stored data until a purge; three dialects.
- **Code:** `plugins/custom-fields` made with `make:plugin`, with an admin part for the definitions screen.
- **Ticks:** M2.4 custom-fields.

## Rules for every slice

1. Start from the skill `bieberkit-implement-task`; run `pnpm spec <ID>` for each requirement; write the detailed plan of the slice as its own file in this folder, with the header and `- Status: In progress`.
2. Tests first, named after the requirement; `pnpm test <file>` while working; `pnpm gate` before any claim of done; `pnpm check:api` when exports change.
3. One commit series for each slice, `git commit -s`, Conventional Commits, no `Co-Authored-By`; stage files by name; tick the roadmap item in the commit that completes it.
4. A changeset for each published package that changes behavior or API.
5. Keep each pull request to one slice. Nothing merges into `main` without the maintainer.
6. A new runtime dependency needs its ADR line before the install. Never touch `.github/workflows/` or the supply-chain settings without being asked.

## Risks

- **S5 is the biggest and the least specified.** If the ADR shows more than about a week of work, split it into the engine (WF-01 to WF-04) and the integrations (WF-05, WF-06).
- **S1 and S5 both add event vocabulary.** Settle the event naming in S1's ADR and let S5 reuse it, so there is one way to name an event (P1).
- **S6c can change the audit format of stored rows.** Any change needs a migration of stored data and the maintainer's agreement.
- **Valkey is needed to test RT-02 for real.** The test is skipped without it, so run it once in the dialect job or by hand and record the result in the Evidence text of the roadmap.
