<!--
  BieberKit

  @file        skills/bieberkit-api-and-client/references/routes.md
  @description Custom routes of a module: a read route and a write route, the schema rules and the flags, compiled by the tests of the repository.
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

# Custom routes

Two routes of the module `reports`: a read route with a query, and a write route that is idempotent and reads a body. Both only parse, ask for a permission and call a service.

```ts title="apps/server/src/modules/reports/services/sales.ts"
import { HttpError } from '@bieberkit/http';

export interface SalesService {
  /** The totals of a month, `2026-12`. */
  month(month: string, currency: string): Promise<{ month: string; total: string; currency: string }>;
  /** Records a manual adjustment and answers its id. */
  adjust(input: { month: string; amount: string; reason: string }): Promise<{ id: string }>;
}

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    sales: SalesService;
  }
}

export function createSalesService(): SalesService {
  return {
    month: async (month, currency) => ({ month, total: '0.00', currency }),
    adjust: async (input) => {
      if (input.amount.startsWith('-')) {
        throw new HttpError(
          'REPORTS_ADJUSTMENT_NEGATIVE',
          422,
          'An adjustment is not negative.',
          'Send a positive amount.',
        );
      }
      return { id: `adj-${input.month}` };
    },
  };
}
```

```ts title="apps/server/src/modules/reports/routes/sales.ts"
import { defineRoute } from '@bieberkit/http';
import type { RouteDef } from '@bieberkit/http';

const total = {
  type: 'object',
  properties: {
    data: {
      type: 'object',
      properties: { month: { type: 'string' }, total: { type: 'string' }, currency: { type: 'string' } },
      required: ['month', 'total', 'currency'],
    },
  },
  required: ['data'],
} as const;

/** A read route: a permission, a query that is checked, and a service. */
export const monthRoute: RouteDef = defineRoute({
  method: 'GET',
  url: '/api/v1/reports/sales/month',
  permission: 'reports.sales.read',
  schema: {
    query: {
      type: 'object',
      properties: {
        month: { type: 'string', pattern: '^[0-9]{4}-(0[1-9]|1[0-2])$' },
        currency: { type: 'string', enum: ['USD', 'VND'], default: 'USD' },
      },
      required: ['month'],
      additionalProperties: false,
    },
    response: { 200: total },
  },
  handler: async (ctx) => ({
    data: await ctx.services.sales.month(String(ctx.query['month']), String(ctx.query['currency'] ?? 'USD')),
  }),
});

/** A write route: a body with no unknown field, `Idempotency-Key` honored, 201 and the id that was made. */
export const adjustRoute: RouteDef = defineRoute({
  method: 'POST',
  url: '/api/v1/reports/sales/adjustments',
  permission: 'reports.sales.adjust',
  idempotent: true,
  schema: {
    body: {
      type: 'object',
      properties: {
        month: { type: 'string', pattern: '^[0-9]{4}-(0[1-9]|1[0-2])$' },
        amount: { type: 'string', pattern: '^[0-9]+(\\.[0-9]{1,2})?$' },
        reason: { type: 'string', minLength: 3, maxLength: 500 },
      },
      required: ['month', 'amount', 'reason'],
      additionalProperties: false,
    },
    response: {
      201: {
        type: 'object',
        properties: { data: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
        required: ['data'],
      },
    },
  },
  handler: async (ctx) => {
    const body = Object(ctx.body);
    const made = await ctx.services.sales.adjust({
      month: String(body['month']),
      amount: String(body['amount']),
      reason: String(body['reason']),
    });
    ctx.status(201);
    return { data: made };
  },
});

export const routes: readonly RouteDef[] = [monthRoute, adjustRoute];
```

```ts title="apps/server/src/modules/reports/module.ts"
import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { routes } from './routes/sales.ts';
import { createSalesService } from './services/sales.ts';

const definition: ModuleDef = defineModule({
  name: 'reports',
  routes,
  services: { sales: { scope: 'singleton', create: () => createSalesService() } },
});

export default definition;
```

```ts title="apps/server/src/modules/reports/reports.test.ts"
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from '@bieberkit/testing';
import type { TestApp } from '@bieberkit/testing';
import reports from './module.ts';

describe('the routes of reports', () => {
  let app: TestApp;
  beforeAll(async () => {
    app = await createTestApp({ modules: [reports], roles: { analyst: ['reports.sales.read'] } });
  });
  afterAll(async () => {
    await app.close();
  });

  it('the query is checked: a month that is not a month is a 400 that names the field', async () => {
    const analyst = await app.actingAs(app.newUser(), ['analyst']);
    const answer = await analyst.get('/api/v1/reports/sales/month?month=December');
    expect(answer.status).toBe(400);
    expect(JSON.stringify(Reflect.get(Object(answer.body), 'errors'))).toContain('query.month');
  });

  it('a valid query answers the data, and an unknown parameter is refused', async () => {
    const analyst = await app.actingAs(app.newUser(), ['analyst']);
    const good = await analyst.get('/api/v1/reports/sales/month?month=2026-12');
    expect(good.status).toBe(200);
    expect((await analyst.get('/api/v1/reports/sales/month?month=2026-12&x=1')).status).toBe(400);
  });

  it('the write route needs its own permission: an analyst is refused with 403', async () => {
    const analyst = await app.actingAs(app.newUser(), ['analyst']);
    const refused = await analyst.post('/api/v1/reports/sales/adjustments', {
      month: '2026-12',
      amount: '10',
      reason: 'fix',
    });
    expect(refused.status).toBe(403);
  });

  it('a negative adjustment never reaches the service: the schema refuses it with a 400', async () => {
    const admin = await app.actingAs(app.newUser(), ['admin']);
    const answer = await admin.post('/api/v1/reports/sales/adjustments', {
      month: '2026-12',
      amount: '-5',
      reason: 'oops',
    });
    expect(answer.status).toBe(400);
  });
});
```

## Notes on the example

- `amount` has a pattern that refuses a minus sign, so the schema answers first with 400 `HTTP_VALIDATION_FAILED` and the service's own `REPORTS_ADJUSTMENT_NEGATIVE` (422) never runs. The schema is the first line of defense and the service keeps its rule for the callers that do not come through the route.
- The permissions `reports.sales.read` and `reports.sales.adjust` belong to no entity. A permission of a route is valid as it stands, and the role `admin` holds it.
- `ctx.query` and `ctx.params` hold strings and numbers as the schema typed them; read them with `String(...)` or `Number(...)`.
- `defaults` in a query schema (`default: 'USD'`) are applied before the handler runs, so `ctx.query['currency']` is `'USD'` when the caller sends none.
- A route in `routes` of a module needs no registration anywhere else: `bieberkit routes` lists it, the OpenAPI document describes it, and the client gets a function for it.

## Flags

| Flag                                               | Effect                                                                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `public: true`                                     | No sign in. Use it for a sign up form, a callback or a health route; give it a limit                                                  |
| `idempotent: true`                                 | A POST that honors `Idempotency-Key`: a repeat with the same key and body returns the stored answer with `Idempotency-Replayed: true` |
| `requiresIfMatch: true`                            | Documents the header. The handler checks it with `expectVersion(row, ifMatch)`                                                        |
| `cache: { sMaxAge, staleWhileRevalidate?, tags? }` | `Cache-Control: public, s-maxage=...` and `Cache-Tag`. Only on a `public` `GET`, else the route is refused when it is registered      |
| `deprecated: { since, sunset?, link? }`            | `Deprecation`, `Sunset` and `Link` headers on every answer; the OpenAPI document marks it                                             |
