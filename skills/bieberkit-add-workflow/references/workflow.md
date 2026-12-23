<!--
  BieberKit

  @file        skills/bieberkit-add-workflow/references/workflow.md
  @description A complete workflow with compensation, a timer and an event wait, started from a service, compiled by the tests of the repository.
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

# A workflow, a start and its tests

`shop.fulfil` reserves stock, waits an hour for a cancellation window, waits for the payment event, then ships. If shipping fails for good, the stock is released.

```ts title="apps/server/src/modules/shop/workflows/fulfil.ts"
import * as z from 'zod/mini';
import { defineWorkflow, waitForEvent, waitForTimer } from '@bieberkit/workflows';
import type { WorkflowDef } from '@bieberkit/workflows';

interface Input {
  readonly orderId: string;
}

export const fulfil: WorkflowDef<Input> = defineWorkflow({
  name: 'shop.fulfil',
  input: z.object({ orderId: z.string() }),
  steps: [
    {
      name: 'reserve',
      attempts: 3,
      run: (context) => {
        context.log.info('reserving stock', { orderId: context.input.orderId });
        return { reservation: `res-${context.input.orderId}` };
      },
      // Runs, in reverse order with the other compensations, if a later step fails for good or the run is cancelled.
      compensate: (context) => {
        context.log.info('releasing stock', { outputs: context.outputs });
      },
    },
    waitForTimer<Input>({ name: 'cancellation-window', ms: 3_600_000 }),
    waitForEvent<Input>({
      name: 'paid',
      event: 'shop.payment.received',
      // Only the payment of this order wakes this run.
      match: (payload, context) => Reflect.get(Object(payload), 'orderId') === context.input.orderId,
      timeoutMs: 86_400_000,
    }),
    {
      name: 'ship',
      attempts: 5,
      backoffMs: (attempt: number) => 1000 * 2 ** attempt,
      // The idempotency key is the same on every try: the carrier must treat a repeat as the same shipment.
      run: (context) => ({ shipment: `ship-${context.idempotencyKey}` }),
    },
  ],
});
```

```ts title="apps/server/src/modules/shop/services/orders.ts"
import { HttpError } from '@bieberkit/http';
import type { WorkflowEngine } from '@bieberkit/workflows';
import { fulfil } from '../workflows/fulfil.ts';

export interface OrderService {
  /** Starts the fulfilment of an order that was paid for or confirmed. Call it after the commit that confirmed it. */
  fulfil(orderId: string): Promise<string>;
}

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    orders: OrderService;
  }
}

export function createOrderService(workflows: WorkflowEngine): OrderService {
  return {
    fulfil: async (orderId) => {
      if (orderId === '') {
        throw new HttpError('SHOP_ORDER_INVALID', 400, 'An order has an id.', 'Pass the id of the order.');
      }
      const { runId } = await workflows.start(fulfil, { orderId });
      return runId;
    },
  };
}
```

```ts title="apps/server/src/modules/shop/module.ts"
import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { createOrderService } from './services/orders.ts';
import { fulfil } from './workflows/fulfil.ts';

const definition: ModuleDef = defineModule({
  name: 'shop',
  workflows: [fulfil],
  services: {
    orders: {
      scope: 'singleton',
      deps: ['workflows'],
      create: (services) => createOrderService(services.workflows),
    },
  },
});

export default definition;
```

## How it behaves

- After `start`, the first step runs in the worker. Each finished step is saved with its output, so a crash resumes at the step that was running and never repeats a finished one.
- `cancellation-window` stores a wake time and the run is `waiting`. The sweep job (every minute) wakes it when due.
- `paid` waits for the event `shop.payment.received` of the same tenant. The event is an outbox event that some service emitted (`emitEvent`, see `bieberkit-services-and-events`). Without a match inside `timeoutMs` the step fails and the run compensates.
- A step that throws is retried by its backoff up to `attempts`. After the last try the compensations of the finished steps run in reverse order and the run ends `compensated`. If a compensation fails for good, the run ends `failed`.

## Testing

```text
const app = await createTestApp({ modules: [shop] });
const runId = await app.services.orders.fulfil(orderId);
await app.queue.settle();                                  // lets the jobs run to the point where the run waits
let run = await app.services.workflows.get(runId);
expect(run.status).toBe('waiting');                        // at the timer
await app.services.workflows.sweep({ now: Date.now() + 2 * 3_600_000 });   // move the clock past the timer
await app.queue.settle();
// now it waits for the event: emit it in a transaction, then app.runOutbox()
```

`app.queue.settle()` waits for the jobs of the `sync` queue, and `sweep({ now })` moves the clock of the workflow without waiting. `run.steps` is the history of every try (`phase:step:outcome`), so a test reads the order of the runs and the compensations. For the compensation path, make a step throw on every try and assert the history ends with the `undo` of the finished steps in reverse order and the status `compensated`. The workflow engine tests of the framework do the same: `packages/testing/src/workflows.dialects.test.ts`.
