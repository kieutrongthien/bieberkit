<!--
  BieberKit

  @file        docs/adr/0059-realtime-signals.md
  @description ADR 0059: realtime sends signals, not data, from the outbox dispatcher through Valkey to Server-Sent Events.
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

# 0059. Realtime sends signals, not data, from the outbox through Valkey to SSE

- Status: Proposed
- Date: 2026-12-17
- Deciders: Bieber Kieu
- Requirements: RT-01, RT-02, RT-03, RT-04, RT-05, AUTHZ-01, DATA-19, MOD-18, WP-01

## Context

RT-01 to RT-05 ask for a Server-Sent Events stream at `/api/v1/events`, filtered by the permissions and the tenant of the person, fanned out over replicas by Valkey. Three finished or half-finished items wait for it: the invalidation of caches in the admin (UI-13), the progress of an import or export (ADR 0045), and the unread count of the inbox, which is read every minute.

Today an event is a row of `bk_outbox`, written in the transaction of the write. The dispatcher of the worker role gives each row to `queue.publisher`, which turns it into a job, and deletes it. A row that no job asked for is deleted too. The web role never sees an event. Spec section 7.5 puts realtime among the side effects that follow the outbox in the worker.

The risk is the filter. A stream that carries data must apply the conditions of the rows and the masks of the fields of every reader, per event. A stream that carries a hint does not.

## Options

| Option                                                                        | For                                                                                                      | Against                                                                                                                           |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| A. The publisher of the dispatcher also sends a signal to Valkey, best effort | Sees every event, in the worker, after the commit. No job for each event. No new dependency (`ioredis`). | A signal can be lost when Valkey fails, so the client must read again after a reconnect.                                          |
| B. A job `realtime` for each event                                            | Retried by the queue.                                                                                    | `queue.subscribe` maps an event name to one job and has no wildcard, so every event costs a job, for a hint that is useless late. |
| C. The web process signals after the commit of the request                    | Fast.                                                                                                    | Misses what the worker writes (imports, bulk above 100 rows, jobs) and a crash after the commit. Leaves the outbox.               |
| D. Carry the data in the stream                                               | The client needs no second call.                                                                         | The stream must repeat row conditions and field masks for each reader and each event. A mistake leaks data.                       |
| E. `LISTEN/NOTIFY` of PostgreSQL instead of Valkey                            | No Valkey.                                                                                               | PostgreSQL only, and RT-02 names Valkey.                                                                                          |

## Decision

**Option A, with signals and no data.** A signal holds the name of the event, the entity, the id and the version of the record, and the tenant. It never holds the payload. The client calls the normal API to read what changed, and that API already applies the permissions, the row conditions and the field masks.

Two kinds of signal:

1. **A record signal** is made for every event that carries a record (`entity` and `recordId`), with no work for the module. It reaches a stream whose person may read that entity in the tenant of the event. When the read right of the person has a row condition, the signal drops the id and says only that the entity changed, so a person never learns that a row exists that they may not read.
2. **A person signal** is made when the module says so, with `emitEvent(em, { ..., realtime: { toUser } })`. It reaches only the streams of that person, in the tenant of the event. An event that has `realtime.toUser` is never also a record signal. An event with neither is never sent to a browser.

The right is checked when the stream opens and again for each signal, with a fresh evaluation each time, so a right that is taken away ends the stream (as IO-05 does for an export).

`realtime.toUser` is a new nullable column of `bk_outbox`, added by an expand step of the framework (DATA-08). The declaration lives in `emitEvent` and not in `definePlugin`, so the public API of `definePlugin` does not change.

## Evidence

The checks of 2026-12-17 are in the source: `packages/data/src/orm/outbox.ts` (`emitEvent`, the dispatcher deletes a row that no job asked for), `packages/queue/src/outbox.ts` (`registerOutbox`), `packages/server/src/boot.ts` (the dispatcher runs in the worker role, at line 359) and `packages/auth/src/authorizer.ts` (the ability of a request is cached by request id, so a stream must not reuse it). The measure of the cost of a stream with 1,000 open connections on one process is part of the tests of the slice, not of this decision.

## Consequences

- Easier: one filter, the one of the API. Any module gets record signals for free. No payload can leak from the stream.
- Harder: each signal is followed by a read. A burst is coalesced per stream, and a stream that falls behind gets a `reset`, which tells the client to read everything again.
- A lost signal is possible. After every connect the client reads again what it shows, and without Valkey it polls (RT-02).
- A stream is a long request: the timeout of a request, the drain of section 19.4 and the limit of connections for each person must be handled for it.
- Ruled out: data in the stream, a wildcard job per event, `definePlugin` as the place to declare a signal.

## Spec changes

- Section 15.6: RT-01 says that the stream carries signals and not data, and names the two kinds; RT-02 says that the fan-out is best effort and that a client reads again after a connect; RT-05 says the stream is closed with a retry hint with jitter.
- Section 7.5: realtime is a side effect of the outbox dispatcher, not of a job.

## Follow-ups

- The work of slice S1 of `docs/superpowers/plans/2026-12-17-m24-cross-cutting.md`, in `docs/modules/realtime.md`.
- Fix the words "realtime is M2.5" in `docs/ROADMAP.md` (lines 354 and 388) and `docs/modules/base-plugins-complete.md`.
