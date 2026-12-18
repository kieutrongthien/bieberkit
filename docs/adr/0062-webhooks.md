<!--
  BieberKit

  @file        docs/adr/0062-webhooks.md
  @description Decision record: outbound webhooks as a plugin, with a queue that gives an event to several jobs and a subscription to every event, and a signature that receivers verify (WH-01 to WH-03).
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

# 0062. Webhooks: a plugin, and a queue that fans an event out

- Status: Proposed
- Date: 2026-12-18
- Deciders: Bieber Kieu
- Requirements: WH-01, WH-02, WH-03, WH-04, SEC-06, SEC-08, Q-01, MOD-18, DATA-09, P1

## Context

WH-01: the `webhooks` plugin delivers selected events to external URLs, signed with HMAC-SHA256 and a timestamp, retried through the queue with exponential backoff, and logged per delivery. WH-02: calls use the SSRF-guarded `http.fetch`. WH-03: inbound integrations verify signatures and enqueue work.

Two facts of the queue bind the design. An event has one job (`QUEUE_SUBSCRIPTION_DUPLICATE`), and the search already takes the created, updated and deleted events of every searchable entity (ADR 0061). Which events an endpoint wants is data that an administrator changes at run time, and events have no list that a plugin could subscribe to at start: any code may emit any name.

## Options

| Option                                                        | For                                                                                                  | Against                                                                                                                |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| A. The queue fans out and has a `*` subscription              | Any plugin can listen to every event, with the atomic insert of the claiming transaction (ADR 0010). | A change of `@bieberkit/queue`. One extra job for each event, also when nobody has an endpoint.                        |
| B. A wrapper of the outbox publisher, as the signals of RT-02 | No extra job.                                                                                        | There is no way for a plugin to contribute one, so `server` would know the plugin. A second way to hear an event (P1). |
| C. Subscribe the plugin to a fixed list of events             | No change of the queue.                                                                              | An event that is emitted by code outside the list is never delivered, and the list is code and not data.               |

## Decision

Option A.

**Queue.** `subscribe(event, job, map)` may be called several times for an event, with different jobs; a second subscription of the same job to the same event is still `QUEUE_SUBSCRIPTION_DUPLICATE`. The event `*` is every event. When one message has one job its id is the id of the row of the outbox, as before. When it has several, each job id is that id and `:` and the name of the job, so the jobs are deduplicated apart. With the `database` driver all are inserted in the claiming transaction.

**Plugin `@bieberkit/plugin-webhooks`.** Two entities in the tenant of the administrator: `webhooks.Endpoint` (a name, an `https` URL, the event patterns, a secret that is `.encrypted()`, on or off) and `webhooks.Delivery` (one row for each attempt: the event, the attempt, the status, the time, the error). A pattern is a full event name or one that ends in `.*` (`crm.deal.*`), or `*`. Two jobs: `webhooks.dispatch`, subscribed to `*`, finds the enabled endpoints of the tenant of the event whose pattern matches and queues `webhooks.deliver` for each with the job id `wh-<event id>-<endpoint id>`; `webhooks.deliver` signs, calls `http.fetch` (WH-02) and writes the row of the attempt.

**The call.** `POST` of JSON `{ id, event, tenantId, createdAt, record, data }`, with `X-BieberKit-Event`, `X-BieberKit-Delivery` (the job id, the same on every attempt: the receiver deduplicates by it) and `X-BieberKit-Signature: t=<unix seconds>,v1=<hex>`, the HMAC-SHA256 of `<t>.<body>` with the secret. A receiver refuses a `t` older than 5 minutes. A status of 200 to 299 is a success, anything else, a timeout or a refused address is a failed attempt. The attempts are 8, waiting 10 s and doubling to one hour at most; after the last the job is dead, the last row says `dead`, and the dead job stays in the dead letters of the queue.

**Secret.** `whsec_` and 32 random bytes in base64url. It is shown once, in the answer that creates the endpoint or changes its secret, and is never read back: the entity routes and the audit diff leave it out. The old secret stops at the change (no overlap).

**Who sees what.** An endpoint carries the payload of the event as it was emitted, to the people who run the endpoint: it is an integration of the administrator, and not a view of a person, so the right of a person to read a record (RT-01) does not apply to it. Managing endpoints needs `webhooks.manage`, reading the log `webhooks.read`. An event reaches only the endpoints of its own tenant.

**Inbound (WH-03).** The plugin exports `verifySignature({ secret, header, body, toleranceSeconds })`, the same check in constant time, for the plugins of providers: a route reads the raw body, verifies, and queues a job with the delivery id as the job id, and does nothing else in the request.

## Consequences

- Each event costs one more job, also with no endpoint. The job reads the endpoints of the tenant from the database (a small table, no cache, so that a switched-off endpoint stops at once). A project that wants none removes the plugin.
- A redirect is not followed: it is a failed attempt, so the endpoint that was approved is the one that is called. A URL is `https`; `WEBHOOKS_ALLOW_HOSTS` lists hosts that may be private, and hosts that may be called over `http`.
- An endpoint that fails forever keeps a dead job for each event. A rule that turns an endpoint off after many dead deliveries is a follow-up.
- Deliveries are at least once (Q-01), so a receiver that cannot repeat an action deduplicates by `X-BieberKit-Delivery`.
- No new runtime dependency.

## Spec changes

- WH-01: the call, the signature, the schedule and the secret. WH-03: `verifySignature`.
- The queue part of the spec (Q-06): several jobs for an event and `*`.
- `docs/modules/webhooks.md` is new; `docs/modules/queue.md`, `docs/modules/search.md` (the risk is gone) and the roadmap.
