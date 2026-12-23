<!--
  BieberKit

  @file        skills/bieberkit-services-and-events/references/service.md
  @description A complete service of a module with its route, its registration and its types, compiled by the tests of the repository.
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

# A service, a route and a module

One entity, one service, one route, one module. The service writes the change, an outbox event and an audit entry in one transaction.

```ts title="apps/server/src/modules/crm/entities/deal.ts"
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';

export const Deal: EntityDef<'crm.Deal'> = defineEntity({
  name: 'crm.Deal',
  table: 'crm_deals',
  tenant: true,
  fields: {
    id: f.id(),
    title: f.string({ min: 1, max: 200 }),
    stage: f.oneOf(['open', 'won', 'lost']).default('open').index(),
  },
  permissions: {
    read: 'crm.deal.read',
    create: 'crm.deal.create',
    update: 'crm.deal.update',
    delete: 'crm.deal.delete',
  },
  api: { list: true, get: true, create: true },
});
```

```ts title="apps/server/src/modules/crm/services/deals.ts"
import { emitEvent, recordAudit, runInTransaction } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { HttpError } from '@bieberkit/http';
import { Deal } from '../entities/deal.ts';

interface DealRow {
  id: string;
  version: number;
  title: string;
  stage: 'open' | 'won' | 'lost';
}

type EntityManager = Parameters<Parameters<typeof runInTransaction>[1]>[0];

/** The ORM class that was made for an entity, found by the name of the entity. The first-party plugins do the same. */
const classOf = (em: EntityManager, name: string): abstract new (...args: never[]) => DealRow =>
  em.getMetadata().getByClassName(name).class;

export interface DealService {
  /** Marks an open deal as won, and tells the rest of the application after the commit. */
  win(id: string): Promise<{ id: string; stage: string }>;
}

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    deals: DealService;
  }
}

export function createDealService(db: Database): DealService {
  return {
    win: (id) =>
      runInTransaction(db, async (em) => {
        const deal = await em.findOne(classOf(em, Deal.name), { id });
        if (deal === null) {
          throw new HttpError('CRM_DEAL_NOT_FOUND', 404, 'There is no such deal.', 'Check the id of the deal.');
        }
        if (deal.stage !== 'open') {
          throw new HttpError(
            'CRM_DEAL_CLOSED',
            409,
            `The deal is already ${deal.stage}.`,
            'Only an open deal can be won.',
          );
        }
        deal.stage = 'won';
        emitEvent(em, {
          name: 'crm.deal.won',
          payload: { dealId: id, title: deal.title },
          record: { entity: 'crm.Deal', id },
        });
        recordAudit(em, {
          action: 'crm.Deal.win',
          entity: 'crm.Deal',
          recordId: id,
          data: { from: 'open', to: 'won' },
        });
        await em.flush();
        return { id, stage: deal.stage };
      }),
  };
}
```

```ts title="apps/server/src/modules/crm/routes/deals.ts"
import { defineRoute } from '@bieberkit/http';
import type { RouteDef } from '@bieberkit/http';

const winned = {
  type: 'object',
  properties: { id: { type: 'string' }, stage: { type: 'string' } },
  required: ['id', 'stage'],
} as const;

/** The route only parses, asks for the permission and calls the service. */
export const winRoute: RouteDef = defineRoute({
  method: 'POST',
  url: '/api/v1/crm/deals/:id/win',
  permission: 'crm.deal.win',
  idempotent: true,
  schema: {
    params: { type: 'object', properties: { id: { type: 'string', format: 'uuid' } }, required: ['id'] },
    response: { 200: winned },
  },
  handler: (ctx) => ctx.services.deals.win(String(ctx.params['id'])),
});

export const routes: readonly RouteDef[] = [winRoute];
```

```ts title="apps/server/src/modules/crm/module.ts"
import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { Deal } from './entities/deal.ts';
import { routes } from './routes/deals.ts';
import { createDealService } from './services/deals.ts';

const definition: ModuleDef = defineModule({
  name: 'crm',
  entities: [Deal],
  routes,
  services: {
    deals: {
      scope: 'singleton',
      deps: ['database'],
      create: (services) => createDealService(services.database),
    },
  },
});

export default definition;
```

## What to notice

- The route has a permission (`crm.deal.win`) that no entity declares. A permission of a route is valid as it is: the role `admin` gets it, and a role is given it in the admin or with `createRole`.
- `classOf(em, Deal.name)` finds the ORM class that was made for the entity from its name (`crm.Deal`). The tenant filter and the soft delete filter apply to it. A row of another tenant is `null`.
- `deal.stage = 'won'` is allowed because `stage` is a `f.oneOf`. A field made by `f.state` can only change through a transition (`DATA_STATE_DIRECT_WRITE`).
- The event name starts with the module (`crm.`). `emitEvent` and `recordAudit` do not flush: `em.flush()` writes the row, the event and the audit entry in one commit.
- The service throws `HttpError`, which is a `BkError`: the route answers 404 or 409 as problem+json with the `code` and the `fix`.
- `ServiceRegistry` is extended through `declare module '@bieberkit/core'`, always with the package entry, never a deep path.

## A test of it

```text
const app = await createTestApp({ modules: [crm] });
const client = await app.actingAs(app.newUser(), ['admin']);
const deal = await app.factory(Deal).create({ title: 'Big one' });
const won = await client.post(`/api/v1/crm/deals/${String(deal['id'])}/win`, {});
expect(won.status).toBe(200);
expect(await app.runOutbox()).toBeGreaterThan(0);   // delivers crm.deal.won to its subscribers
const again = await client.post(`/api/v1/crm/deals/${String(deal['id'])}/win`, {});
expect(again.status).toBe(409);                      // CRM_DEAL_CLOSED
```
