/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/routes/endpoints.ts
 * @description The routes that make, read, change, rotate the secret of and delete a webhook endpoint (WH-01).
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
import type { EndpointChanges, NewEndpoint } from '../services/types.ts';
import {
  BASE,
  byId,
  endpoint,
  endpointChangesBody,
  endpointWithSecret,
  idOf,
  newEndpointBody,
  noContent,
  one,
  pageAnswer,
  pageOf,
  pageQuery,
} from './shared.ts';

const ENDPOINTS = `${BASE}/endpoints`;

export const endpointRoutes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: ENDPOINTS,
    permission: 'webhooks.read',
    schema: {
      query: { type: 'object', properties: pageQuery, additionalProperties: false },
      response: { 200: pageAnswer(endpoint) },
    },
    async handler(ctx) {
      const page = await ctx.services.webhooks.endpoints(pageOf(ctx.query));
      return { data: page.data, meta: { pageSize: page.pageSize, nextCursor: page.nextCursor } };
    },
  }),
  defineRoute({
    method: 'POST',
    url: ENDPOINTS,
    permission: 'webhooks.manage',
    schema: { body: newEndpointBody, response: { 201: one(endpointWithSecret) } },
    async handler(ctx) {
      // The schema checked every field of the body.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const data = await ctx.services.webhooks.create(ctx.body as NewEndpoint);
      ctx.status(201);
      return { data };
    },
  }),
  defineRoute({
    method: 'GET',
    url: `${ENDPOINTS}/:id`,
    permission: 'webhooks.read',
    schema: { params: byId, response: { 200: one(endpoint) } },
    handler: async (ctx) => ({ data: await ctx.services.webhooks.get(idOf(ctx)) }),
  }),
  defineRoute({
    method: 'PATCH',
    url: `${ENDPOINTS}/:id`,
    permission: 'webhooks.manage',
    schema: { params: byId, body: endpointChangesBody, response: { 200: one(endpoint) } },
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    handler: async (ctx) => ({ data: await ctx.services.webhooks.update(idOf(ctx), ctx.body as EndpointChanges) }),
  }),
  defineRoute({
    method: 'POST',
    url: `${ENDPOINTS}/:id/rotate-secret`,
    permission: 'webhooks.manage',
    schema: { params: byId, response: { 200: one(endpointWithSecret) } },
    handler: async (ctx) => ({ data: await ctx.services.webhooks.rotateSecret(idOf(ctx)) }),
  }),
  defineRoute({
    method: 'DELETE',
    url: `${ENDPOINTS}/:id`,
    permission: 'webhooks.manage',
    schema: { params: byId, response: { 204: { type: 'null' } } },
    async handler(ctx) {
      await ctx.services.webhooks.remove(idOf(ctx));
      return noContent(ctx);
    },
  }),
];
