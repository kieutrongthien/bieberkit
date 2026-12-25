<!--
  BieberKit

  @file        docs/modules/webhooks.md
  @description Module spec of the webhooks plugin: endpoints in a tenant, signed deliveries retried with a backoff, a log of every attempt, and the signature check for inbound providers (WH-01 to WH-04).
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

# @bieberkit/plugin-webhooks

- Package: `@bieberkit/plugin-webhooks`
- Layer: plugin (it uses `@bieberkit/core`, `data`, `http`, `queue` and `auth`)
- Spec sections: 15.8 (WH-01 to WH-04), SEC-06, SEC-08, Q-01, Q-06, MOD-18, DATA-09
- Status: **Built on 2026-12-18.** ADR 0062 (Proposed) records the design and the change of the queue.

## Purpose

Sends the events of a tenant to URLs that its administrators choose, as they happen: a signed POST of JSON, retried with a growing wait, with one row in a log for each attempt. It is the outbound half. A provider that calls the project (WH-03) is a plugin of its own that verifies the signature with the function this one exports.

It does not give a receiver a view of a person: an endpoint gets the event as it was emitted, because it is an integration that the administrator runs. It does not turn an endpoint off after many failures, and it does not prune the log (both follow-ups).

## Public API

```ts
// the plugin: entities webhooks.Endpoint, webhooks.Delivery; jobs webhooks.dispatch, webhooks.deliver; service `webhooks`
signBody({ secret, body, at? }): string                     // "t=<unix s>,v1=<hex>"
verifySignature({ secret, header, body, toleranceSeconds?, now? }): boolean   // constant time
matchesEvent(patterns, event): boolean;  isEventPattern(pattern): boolean
backoffMs(attempt): number;  MAX_ATTEMPTS = 8
// routes
POST   /api/v1/webhooks/endpoints                  webhooks.manage   201, answers the secret once
GET    /api/v1/webhooks/endpoints?pageSize&cursor  webhooks.read, newest first, 100 on a page unless pageSize says fewer
GET    /api/v1/webhooks/endpoints/:id              webhooks.read
PATCH  /api/v1/webhooks/endpoints/:id              webhooks.manage   name, url, events, enabled
POST   /api/v1/webhooks/endpoints/:id/rotate-secret  webhooks.manage   answers the new secret once
DELETE /api/v1/webhooks/endpoints/:id              webhooks.manage   204
GET    /api/v1/webhooks/deliveries?endpointId&pageSize&cursor   webhooks.read, newest first
```

## Behavior

1. **WH-01 Match.** The plugin subscribes the job `webhooks.dispatch` to `*` (Q-06). It reads the enabled endpoints of the tenant of the event and queues `webhooks.deliver` for each whose patterns match: `*`, a full name, or `x.*` for names that start with `x.`. The job id is `wh-<event id>-<endpoint id>`, so a repeated dispatch makes no second delivery. An event with no tenant has no endpoints.
2. **WH-01 The call.** `POST` of `{ id, event, tenantId, createdAt, record, data }` with `X-BieberKit-Event`, `X-BieberKit-Delivery` (the job id, the same on every attempt: a receiver deduplicates by it) and `X-BieberKit-Signature: t=<unix seconds>,v1=<hex>`, the HMAC-SHA256 of `<t>.<body>` with the secret. A status of 200 to 299 is a success. Anything else, a timeout, a refused address or a redirect (not followed) is a failed attempt. A job that passes its 60 s ends the call, and the attempt is in the log as failed (Q-16).
3. **WH-01 Schedule.** 8 attempts. The wait after the nth failure is 10 s doubling, at most one hour. Each attempt writes a row `webhooks.Delivery` (`success`, `failed`, or `dead` for the eighth failure). The dead job stays in the dead letters of the queue.
4. **WH-01 Secret.** `whsec_` and 32 random bytes in base64url, stored encrypted (SEC-08). It is in the answer of the call that makes the endpoint or rotates its secret, and in no read, audit entry or log line. The old secret stops at the rotation. The list of endpoints answers a page and `meta.nextCursor`, `null` on the last one; the screen of the admin reads every page, because the log names the endpoint of each delivery. `WebhooksService.list()` gives the first 100 only and is deprecated: use `endpoints({ limit, cursor })`.
5. **WH-01 Live state.** The job reads the endpoint again before it calls. A deleted or switched-off endpoint gets nothing from a job that was already waiting.
6. **WH-02 / WH-04 The guard.** Calls go through `createHttpFetch` of `@bieberkit/http`: a private or loopback address is refused, 5 s to connect, a circuit per host that opens after five failures. A URL must be `https`, with no user name or password. `WEBHOOKS_ALLOW_HOSTS` lists the hosts that may be called although they are private, and the hosts that may be called over `http`.
7. **WH-03 Verify.** `verifySignature` reads the header, refuses a time more than `toleranceSeconds` (300) from now, and compares every `v1` value in constant time. A plugin of a provider reads the raw body, verifies, and queues a job with the delivery id as the job id, and does nothing else in the request.
8. **DATA-09 Tenants.** `Endpoint` and `Delivery` are tenant entities. An event reaches only the endpoints of its own tenant, and the log is read by that tenant only.

9. **WH-05 Retention.** `webhooks.prune` runs daily at 04:23 UTC and deletes the attempts older than `webhooks.retention-days` in every tenant, 1000 rows in a transaction: a delete by the time alone would lock the whole table on MySQL, because `created_at` has no index.

## Errors

| Code                         | Status | Fix                                                                         |
| ---------------------------- | ------ | --------------------------------------------------------------------------- |
| `WEBHOOK_INVALID`            | 400    | Give an https URL, 1 to 20 patterns that are names, a name of 1 to 100.     |
| `WEBHOOK_ENDPOINT_NOT_FOUND` | 404    | Check the id of the endpoint.                                               |
| `WEBHOOK_DELIVERY_FAILED`    | 502    | Thrown inside the job so that the queue waits and tries again. Not a reply. |
| `WEBHOOKS_NOT_READY`         | 500    | Boot the container of the process with the plugin before the worker starts. |

## Configuration

`WEBHOOKS_ALLOW_HOSTS` (empty): host names, addresses and ranges that may be called although they are private, and hosts that may be called over http. `WEBHOOKS_TIMEOUT_MS` (15000): the time of one call. `WEBHOOKS_RETENTION_DAYS` (30): the days that the log is kept, until an administrator stores the setting `webhooks.retention-days`. The tables `bk_webhook_endpoints` and `bk_webhook_deliveries` come with the schema of the entities. The permissions are `webhooks.read` and `webhooks.manage`.

## Tests

`plugins/webhooks/src/index.test.ts` on SQLite, PostgreSQL and MySQL, against a real receiver on 127.0.0.1: the secret once and never again (read, audit table, log), a signed delivery that `verifySignature` accepts, no call for a pattern that does not match or an endpoint that is off, a tenant that gets only its own events, a deleted endpoint, the retry with the same delivery id, the eighth failure dead, a private address, a redirect, a timeout, a rotation, and validation and permissions. `services/signature.test.ts` and `services/patterns.test.ts` hold the signature and the patterns. `admin/messages.test.ts` holds the texts in three languages. The queue part is tested in `packages/queue/src/subscriptions.test.ts` and the shared contract suite.

The retry cases cut the wait to one millisecond with a spy on the job, because the `sync` queue runs a retry in the call. The circuit of the host opens after five failures, so the later attempts of those cases fail at once and are rows all the same. That an endpoint that never answers does not hold the other deliveries rests on the queue running each delivery as its own job with its own timeout; the `sync` driver runs them one after the other, so this is not shown here.

## Open questions

- Turning an endpoint off after many dead deliveries.
- Several secrets at once during a rotation (the verify function already accepts several `v1` values).
- A receiver that wants only the record id, and not the payload.
