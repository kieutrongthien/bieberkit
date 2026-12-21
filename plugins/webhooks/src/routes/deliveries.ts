/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/routes/deliveries.ts
 * @description The route that lists the delivery log of the webhooks plugin (WH-01).
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @copyright   Copyright (c) 2026 Bieber Kieu
 * @license     Apache-2.0
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { defineRoute } from '@bieberkit/http';
import type { RouteDef } from '@bieberkit/http';
import { BASE, delivery } from './shared.ts';

export const deliveryRoutes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: `${BASE}/deliveries`,
    permission: 'webhooks.read',
    schema: {
      query: {
        type: 'object',
        properties: {
          endpointId: { type: 'string', format: 'uuid' },
          pageSize: { type: 'integer', minimum: 1, maximum: 100 },
          cursor: { type: 'string', maxLength: 64 },
        },
        additionalProperties: false,
      },
      response: {
        200: {
          type: 'object',
          properties: {
            data: { type: 'array', items: delivery },
            meta: {
              type: 'object',
              properties: { pageSize: { type: 'integer' }, nextCursor: { type: ['string', 'null'] } },
              required: ['pageSize', 'nextCursor'],
            },
          },
          required: ['data', 'meta'],
        },
      },
    },
    async handler(ctx) {
      const { endpointId, pageSize, cursor } = ctx.query;
      const page = await ctx.services.webhooks.deliveries({
        ...(typeof endpointId === 'string' ? { endpointId } : {}),
        ...(typeof pageSize === 'number' ? { limit: pageSize } : {}),
        ...(typeof cursor === 'string' ? { cursor } : {}),
      });
      return { data: page.data, meta: { pageSize: page.pageSize, nextCursor: page.nextCursor } };
    },
  }),
];
