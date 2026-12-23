<!--
  BieberKit

  @file        skills/bieberkit-add-module/references/contributions.md
  @description Reference of every key that defineModule accepts, a compiled module that publishes an index, and how modules talk to each other.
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

# What a module declares

`defineModule({ name, services?, ...contributions })` collects what the module adds, freezes it and returns a `ModuleDef`. The default export of `module.ts` is that value.

## The keys

| Key                 | What it is                                                                                                                             | Added by               | Skill                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------- |
| `name`              | `[a-z][a-z0-9-]*`, prefixes events, permissions, tables                                                                                | core                   | this one                                              |
| `services`          | `{ name: { scope, deps?, create(services) } }`: `singleton` (async allowed), `request` or `transient`. Typed through `ServiceRegistry` | core                   | `bieberkit-services-and-events`                       |
| `settings`          | `defineSetting` values an administrator can change                                                                                     | core                   | `bieberkit-settings-and-config`                       |
| `entities`          | `defineEntity` values: tables, validation, routes                                                                                      | `@bieberkit/data`      | `bieberkit-add-entity`                                |
| `migrations`        | Versioned steps of a plugin (not for a project: it uses `migrations/` files)                                                           | `@bieberkit/data`      | `bieberkit-migrations`                                |
| `extends`           | Fields that the module adds to the entity of another module, stored in a table of its own                                              | `@bieberkit/data`      | `bieberkit-plugins`                                   |
| `routes`            | `defineRoute` values that no entity makes                                                                                              | `@bieberkit/http`      | `bieberkit-api-and-client`                            |
| `fragments`         | The parts of a public page that the module answers, for the composition endpoints                                                      | `@bieberkit/http`      |                                                       |
| `scopedPermissions` | Permissions that carry a row condition                                                                                                 | `@bieberkit/auth`      | `bieberkit-permissions`                               |
| `jobs`              | `defineJob` values the worker runs                                                                                                     | `@bieberkit/queue`     | `bieberkit-add-job`                                   |
| `subscriptions`     | `{ event, job, map? }`: an outbox event starts a job                                                                                   | `@bieberkit/queue`     | `bieberkit-add-job`                                   |
| `schedules`         | `{ job, cron, input? }` run by the scheduler role                                                                                      | `@bieberkit/queue`     | `bieberkit-add-job`                                   |
| `workflows`         | `defineWorkflow` values                                                                                                                | `@bieberkit/workflows` | `bieberkit-add-workflow`                              |
| `documents`         | PDF documents a person may print                                                                                                       | `@bieberkit/documents` | `node_modules/@bieberkit/documents/docs/documents.md` |
| `blocks`            | Content blocks of the content editor                                                                                                   | `@bieberkit/content`   | `node_modules/@bieberkit/content/docs/content.md`     |

A key whose package is not installed is not accepted by the types: install the package, or use the plugin that brings it.

## A module with a public `index`

Other modules reach this one through `index.ts` only: the types and the service interfaces it chooses to publish, and the names of its events.

```ts title="apps/server/src/modules/billing/events/names.ts"
/** The events that billing emits. Other modules subscribe by name, so the names are a public contract. */
export const INVOICE_PAID = 'billing.invoice.paid';

export interface InvoicePaid {
  readonly invoiceId: string;
  readonly total: string;
}
```

```ts title="apps/server/src/modules/billing/services/invoices.ts"
import { emitEvent, runInTransaction } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { INVOICE_PAID } from '../events/names.ts';
import type { InvoicePaid } from '../events/names.ts';

export interface InvoiceService {
  /** Records the payment of an invoice and tells the other modules after the commit. */
  markPaid(invoiceId: string, total: string): Promise<void>;
}

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    invoices: InvoiceService;
  }
}

export function createInvoiceService(db: Database): InvoiceService {
  return {
    markPaid: (invoiceId, total) =>
      runInTransaction(db, async (em) => {
        const payload: InvoicePaid = { invoiceId, total };
        emitEvent(em, { name: INVOICE_PAID, payload });
        await em.flush();
      }),
  };
}
```

```ts title="apps/server/src/modules/billing/index.ts"
// The public surface of the module billing. Nothing else of it may be imported by another module.
export { INVOICE_PAID } from './events/names.ts';
export type { InvoicePaid } from './events/names.ts';
export type { InvoiceService } from './services/invoices.ts';
```

```ts title="apps/server/src/modules/billing/module.ts"
import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { createInvoiceService } from './services/invoices.ts';

const definition: ModuleDef = defineModule({
  name: 'billing',
  services: {
    invoices: { scope: 'singleton', deps: ['database'], create: (services) => createInvoiceService(services.database) },
  },
});

export default definition;
```

A second module reacts to the event without importing a file of `billing` except its `index`:

```ts title="apps/server/src/modules/shipping/jobs/prepare.ts"
import { defineJob } from '@bieberkit/queue';
import type { JobDef, QueueSubscription } from '@bieberkit/queue';
import * as z from 'zod/mini';
import { INVOICE_PAID } from '../../billing/index.ts';
import type { InvoicePaid } from '../../billing/index.ts';

export const prepareShipment: JobDef<InvoicePaid> = defineJob<InvoicePaid>({
  name: 'shipping.prepare',
  input: z.object({ invoiceId: z.string(), total: z.string() }),
  handler: async (input: InvoicePaid, context) => {
    context.log.info('preparing a shipment', { invoiceId: input.invoiceId });
  },
});

/** Used in `module.ts` of shipping as `subscriptions: [prepareSubscription]`. */
export const prepareSubscription: QueueSubscription<InvoicePaid> = { event: INVOICE_PAID, job: prepareShipment };
```

## How modules talk

| Need                                                        | Use                                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Ask another module to do something now, in your transaction | Call its service through `ctx.services`, or the interface it publishes in `index.ts` |
| Tell other modules that something happened                  | `emitEvent` in your transaction; they subscribe with a job                           |
| Read another module's data                                  | Its service. Never its tables, never its entity files                                |
| Share a type                                                | Export it from `index.ts`                                                            |

A subscriber must not assume that the event is the first or the last of its kind, nor that it arrives once.

## More codes

| Code             | Fix                                              |
| ---------------- | ------------------------------------------------ |
| `BK_MAKE_EXISTS` | The module (or the entity or job) exists already |
