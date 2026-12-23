<!--
  BieberKit

  @file        skills/bieberkit-services-and-events/references/outbox.md
  @description Reference of the outbox: how an event is written, delivered and consumed, and how to test it.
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

# The outbox and events

An event is a row of `bk_outbox` written in the same transaction as the data. After the commit a dispatcher in the worker role reads the row and hands it to the queue. A job that subscribed to the event runs in the worker, with the tenant and the user of the code that wrote it.

```text
service ──emitEvent──▶ bk_outbox (same commit as the data)
                         │ dispatcher (worker role, every second, FOR UPDATE SKIP LOCKED)
                         ▼
                     queue.subscribe(event, job)  ──▶  job handler (at least once, retried)
```

## Writing an event

```text
emitEvent(em, {
  name: 'crm.deal.won',                 // <module>.<resource>.<verb>, lower case
  version: 1,                           // optional, 1 or more
  payload: { dealId, title },           // JSON only
  record: { entity: 'crm.Deal', id },   // optional: ties the event to a row
  idempotencyKey: `won-${dealId}`,      // optional: for an external system that must see it once
})
```

A blank name, a version below 1 or a payload that is not JSON is `DATA_OUTBOX_INVALID` (a bug of the caller). `recordAudit(em, { action, entity, recordId, reason?, data? })` is the same for the audit log: append only, never changed (`DATA_AUDIT_APPEND_ONLY`). `data` of an entity with `.pii()` fields is redacted when you pass `piiOf: Entity`.

## Consuming it

A module contributes `subscriptions` and the jobs they name:

```ts title="apps/server/src/modules/crm/events/subscriptions.ts"
import { defineJob } from '@bieberkit/queue';
import type { JobDef, QueueSubscription } from '@bieberkit/queue';
import * as z from 'zod/mini';

interface Won {
  readonly dealId: string;
  readonly title: string;
}

export const congratulate: JobDef<Won> = defineJob<Won>({
  name: 'crm.congratulate',
  input: z.object({ dealId: z.string(), title: z.string() }),
  handler: async (input, context) => {
    context.log.info('a deal was won', { dealId: input.dealId, attempt: context.attempt });
  },
});

/** Without `map`, the input of the job is the payload of the event. */
export const subscriptions: readonly QueueSubscription[] = [{ event: 'crm.deal.won', job: congratulate }];
```

In `module.ts` list `jobs: [congratulate]` and `subscriptions`. One event may start several jobs, and `'*'` subscribes to every event. The same job twice for one event is `QUEUE_SUBSCRIPTION_DUPLICATE`. `map: (message) => input` builds the input from the outbox message (`message.payload`, `message.recordId`, `message.tenantId`, ...).

## What to rely on

- **At least once.** A job can run twice. The job id of an outbox delivery is stable (`ob-<id>`, or `ob-<id>:<job name>` with several jobs), so the queue drops a duplicate dispatch, but a crash can still redeliver: make the handler idempotent (check before you write, or use a unique key).
- **After the commit only.** A rolled back transaction leaves no event. A committed one is delivered eventually, normally within a second.
- **Order is not guaranteed** between events. Carry what the job needs in the payload, and read the row again if its latest state matters.
- **A poison event does not block the rest.** A failing publish is retried with a growing delay (a second doubled, at most an hour) while the others go on. `outboxLag(db)` says how many are pending or failing.
- **Exactly once for an external side effect** (a card charge): pass the `idempotencyKey` to the external system, because the delivery is at least once.

## Testing

`createTestApp` runs the queue on the `sync` driver. After the call that commits, `await app.runOutbox()` delivers the pending events and runs their jobs, and answers how many it moved. Nothing runs before it, so a test can also prove that a rolled back write sent nothing.

## Not events

`createEventBus` of `@bieberkit/core` is the in-process bus of the kernel. A module of a project does not use it for business events: it is synchronous and loses the event on a crash. Use the outbox.
