<!--
  BieberKit

  @file        docs/modules/realtime.md
  @description Module spec of realtime: the signal stream at /api/v1/events, the fan-out through Valkey and the admin client (RT-01 to RT-05).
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

# Realtime

- Package: `@bieberkit/data` (the declaration), `@bieberkit/queue` (the sender), `@bieberkit/http` (the stream), `@bieberkit/server` (the wiring and the shutdown), `@bieberkit/admin-core` (the client)
- Layer: foundation, contracts and product, each at its own place; imports point down only (PKG-01)
- Spec sections: 7.5, 15.6, 19.4. Requirements: RT-01 to RT-05
- Status: Implemented on the branch `feat/v-0.6` (plan `docs/superpowers/plans/2026-12-17-m24-realtime.md`), follows ADR 0059 (Accepted). It touches authorization and tenant isolation, so the maintainer reviews it before it is merged (AGENTS.md, Workflow). Not yet done: the progress of an import or an export (a person signal from the checkpoint of the transfer engine)

## Purpose

A browser that has the admin open learns that something changed, and reads it again. The stream says _that_ something changed, never _what_ it is. It does not replace the API, it does not carry data, and it is not a message bus for projects (they use events and jobs).

## Design in one page

```
write ──tx──> bk_outbox ──> dispatcher (worker) ──> queue.publisher  (jobs, as today)
                                   │
                                   └─ signal, best effort ──> Valkey channel  <prefix>:rt
                                                                   │ every web replica subscribes once
                            browser <── SSE /api/v1/events <── filter by person, right and tenant
```

## Public API

```ts
// @bieberkit/data/orm: one new optional field of OutboxEvent
interface OutboxEvent {
  /** A signal for this person only, in the tenant of the event. The event is then not a record signal. */
  readonly realtime?: { readonly toUser: string };
}

// @bieberkit/data/orm: what the sender reads from a row
signalOf(message: OutboxMessage): RealtimeSignal | undefined   // 'record', 'person' or nothing

// @bieberkit/queue: the sender and the source (`@bieberkit/queue/redis` makes them over Valkey), and the wrapper of the publisher
withSignals(publisher, sender: SignalSender): OutboxPublisher   // also `registerOutbox(db, queue, { signals })`
createValkeyRealtime(options: { url: string; prefix?: string; logger?: Logger }): { sender: SignalSender; source: SignalSource }

// @bieberkit/http: the stream, mounted by the web role; the source is a port, so the package holds no driver
createRealtimeHub(options: { source: RealtimeSource | undefined; authorizer; authenticator?; defaultTenant?; limits?; logger? }): RealtimeHub
interface RealtimeHub { mount(server): void; ready: Promise<void>; closeStreams(): void; streams: number; close(): Promise<void> }
server.stream({ url, handler })   // a GET that stays open, on the exact path (RT-04)

// @bieberkit/admin-core and admin-antd: the client
openSignals / openSignalsFor / keysOf; useRealtimeUp() and useSignals(listener)
```

The API reports decide the names. No new dependency: `ioredis` is already in `queue` and `cache`.

## The signal

One SSE message, `event: signal`, with this JSON in `data`:

```json
{ "event": "crm.deal.won", "entity": "crm.Deal", "id": "…", "version": 7 }
```

`id` and `version` are left out for a signal that hides the row (a read right with a row condition) and for a person signal with no record. Other messages: `event: ready` (once, at open), `event: reset` (read everything again), `event: bye` (the server is stopping). A line `: ping` is the heartbeat.

## Behavior

1. **RT-01 Open.** `GET /api/v1/events` needs a session. No session is `401`. The permission and the tenant come from the stream's own request, as for any route. A machine key cannot use it: a browser `EventSource` sends cookies and nothing else.
2. **RT-01 Record signal.** An outbox row with `entity` and `recordId` and no `realtime.toUser` reaches a stream when `authorizer.access(person, entity, 'read')` allows it and the tenant of the row equals the tenant of the stream. A row with no tenant reaches the streams of the default tenant only (CFG-11). In a project with one tenant a stream that names none is one of them, and its right is asked with no tenant, so it is that of the roles of the nil tenant (ADR 0041).
3. **RT-01 Row conditions.** When the answer of `access` has a `scope`, the signal is sent with no `id` and no `version`.
4. **RT-01 Person signal.** A row with `realtime.toUser` reaches the streams of that person in the tenant of the row. It goes through no entity right: the module that emits it says who the signal is for.
5. **RT-01 Silent events.** A row with no record and no `realtime.toUser` reaches no browser.
6. **RT-01 Fresh right.** The right is evaluated again for each signal, on a request context of its own. The authorizer caches an ability by request id, so a stream must never use its opening request id for a later check. A right taken away makes the next signal for that entity disappear, and a session that ended closes the stream: the session is asked for every 25 s, on a busy stream too.
7. **RT-02 Fan-out.** The dispatcher of a worker sends each row to the Valkey channel after `queue.publisher` took it. A failure of Valkey is logged once for a loss and never stops the dispatcher or the batch. Every web replica has one subscriber connection and gives the signal to its own streams.
8. **RT-02 Without Valkey.** With no `REDIS_URL`, the sender does nothing and the endpoint answers `404` with the code `REALTIME_OFF`. A browser `EventSource` does not retry after that, and the admin polls as it does today. The metadata of the admin tells it so, so it does not try to open the stream.
9. **RT-02 After a connect.** The client reads again what it shows after every `ready` that follows a loss. The server keeps no log of signals and has no `Last-Event-ID`.
10. **RT-03 Client.** The admin has one stream for each tab. A signal makes the queries of that entity stale (its lists, its detail with that id, and the counts that name it); a signal with no id makes every query of the entity stale. `reset` and a reconnect make every active query stale. While the stream is open, the polls that it replaces (the inbox count) stop. The browser test shows a list that changes with no reload.
11. **RT-04 Headers and heartbeat.** `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform` and `X-Accel-Buffering: no`. A `: ping` every 25 s on a stream that was quiet. The stream is not subject to the request timeout of the server and has no compression.
12. **RT-04 Limits.** At most 10 streams for each person and 2,000 for each process; one more is `429`. A stream with more than 200 signals waiting is not fed any longer: its queue is dropped and one `reset` is sent. A burst is coalesced per stream: the same event, entity and id inside 250 ms is one signal with the highest version.
13. **RT-05 Shutdown.** `closeStreams` runs at step 1 of section 19.4 (when `/health/ready` begins to answer `503`). Each stream gets `event: bye` and a `retry:` of 1,000 to 4,000 ms chosen at random, and ends. Without that, `server.close()` waits for the streams until the timeout and the process exits with 1.
14. **Person signals of the base plugins.** `plugin-notifications` emits one for the inbox. `@bieberkit/transfer` emits one for the progress of an import or an export, to the person that asked, with its own record as the reference. Both are throttled to one for each second for each record.

## Errors

| Code                  | Status | Fix                                                                 |
| --------------------- | ------ | ------------------------------------------------------------------- |
| `REALTIME_OFF`        | 404    | Set `REDIS_URL` for the web and worker roles, or let the admin poll |
| `REALTIME_TOO_MANY`   | 429    | Close another tab; at most 10 streams for each person               |
| `DATA_OUTBOX_INVALID` | 500    | `realtime.toUser` must be the id of a person                        |

## Configuration

No new variable. Realtime is on when `REDIS_URL` is set (the queue and the cache already read it). The Valkey of the queue needs `maxmemory-policy noeviction` (Q-08); pub/sub holds nothing in memory, so it does not change that.

## Data

One expand step of the framework: a nullable column `realtime_user_id` (uuid) on `bk_outbox`, on three dialects, with no index (rows live for seconds). An old row has none. The step is in the contract of DATA-08, so the worker of the previous version runs against the new table.

## Tests

Written first, named after the requirement, and shown to the maintainer before any code.

- `RT-01`: two tenants and two roles: a person gets the signal of their tenant and entity and none other; the row-condition case drops the id; a person signal reaches only that person; an event with no record and no target reaches nobody; a right taken away between two signals stops the next one; a closed session ends the stream; no session is `401`. The entity cases run on SQLite, PostgreSQL and MySQL where they read the grants.
- `RT-02`: two web replicas with one Valkey: a write through one is signalled to a stream on the other; Valkey that is down does not stop the dispatcher and the batch is not rolled back; no `REDIS_URL` gives `REALTIME_OFF`. The test with a real Valkey is skipped without one and is run by hand once, with the result in the roadmap.
- `RT-03`: a unit test of the mapping from signal to query keys; a browser test of a list that updates when another session writes, with axe unchanged.
- `RT-04`: fake timers: the ping at 25 s; the headers; the limits; the coalescing; the `reset` of a slow stream.
- `RT-05`: extends `boot.test.ts`: a stream open during a SIGTERM gets `bye` and a `retry:` and the process exits with 0 inside the timeout.

## Open questions

None that block the approval. Left to the builder: the names of the exported types, the name of the Valkey channel, and the exact window of coalescing.

## Not in this slice

Data in the stream, replay of missed signals, a stream for a machine key, one stream shared by several tabs (a `SharedWorker`), and a `WebSocket`.
