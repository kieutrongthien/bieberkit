<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-18-wh-webhooks.md
  @description Implementation plan of slice S4 of M2.4: a queue that gives an event to several jobs, and the webhooks plugin with signed, retried deliveries (WH-01 to WH-03).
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

# Webhooks implementation plan

- Status: Done on 2026-12-18

> **For agentic workers:** Use `superpowers:executing-plans` inline. All workers share the current checkout; do not make worktrees. Stage files by name.

**Goal:** `@bieberkit/plugin-webhooks` delivers the events that an administrator selects to external URLs, signed, retried with a backoff and logged for each attempt (WH-01 to WH-03).

**Architecture:** ADR 0062. The queue gives an event to several jobs and has `*`. A job `webhooks.dispatch` on `*` finds the endpoints of the tenant that match and queues `webhooks.deliver` for each; that job signs and calls `http.fetch`.

**Tech stack:** Node `crypto`, `@bieberkit/http` (`createHttpFetch`), `@bieberkit/queue`. No new dependency.

**Spec:** `docs/adr/0062-webhooks.md` (Proposed). Requirement text: `pnpm spec WH-01`.

## Global constraints

- Delivery is at least once and the job id is the same on every attempt (Q-01).
- The secret is encrypted at rest, shown once, and in no answer, log or audit diff (SEC-08).
- An event reaches only the endpoints of its own tenant (DATA-09).
- Only an `https` URL is accepted, and a call to a private address is refused by `http.fetch` (WH-02).
- Tests are named after the requirement: `it('WH-01 ...')`.

## Tasks

1. **Queue.** Several jobs for an event, and `*`, in the three drivers. Tests in the contract suite of the queue (sync, database, Valkey): two jobs for one event both run with the ids `<id>:<job>`; one job keeps the plain id; `*` gets every event; the same job twice for the same event is `QUEUE_SUBSCRIPTION_DUPLICATE`.
2. **Signature and patterns.** `signBody`, `verifySignature`, `matchesEvent`. Tests: a changed body, a changed time, a wrong secret and a time older than the tolerance fail; the check is in constant time; `*`, `crm.deal.*` and an exact name match as written and nothing else does.
3. **The plugin: entities, jobs and routes.** `Endpoint`, `Delivery`, `webhooks.dispatch`, `webhooks.deliver`, routes to create (the secret comes back once), change the secret and list the log. Tests: delivery goes through the queue with the backoff and a row for each attempt; a 500 is retried and the eighth failure is `dead`; a private address is refused; the secret is not in a read, the audit or the log; another tenant's event does not reach an endpoint; an event that matches no pattern makes no delivery.
4. **Admin.** The screens of the endpoints and of the log, as an admin part.
5. **Documents.** `docs/modules/webhooks.md`, spec WH-01 and WH-03, queue docs, roadmap, changesets, `pnpm gate`, `pnpm check:api`.

## Review focus

- An endpoint that is slow or down does not hold the worker of the other deliveries.
- A redirect to a private address is refused, and a body is never more than the event.
- A deleted or switched-off endpoint stops getting events at once, also for a job that waits.
