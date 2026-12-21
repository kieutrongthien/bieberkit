/**
 * BieberKit
 *
 * @file        plugins/workflows/src/routes/index.ts
 * @description The routes of the workflows plugin: the runs, one run with its history, and the retry and the cancel of a run (WF-06).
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
import type { RunStatus } from '@bieberkit/workflows';
import { BASE, byId, detailOf, idOf, one, run, runDetail, STATUSES, viewOf } from './shared.ts';

const isStatus = (value: unknown): value is RunStatus => STATUSES.some((status) => status === value);

/** Every route of the plugin, in the order that they are added to the server. */
export const routes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: BASE,
    permission: 'workflows.read',
    schema: {
      query: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: [...STATUSES] },
          workflow: { type: 'string', maxLength: 200 },
          pageSize: { type: 'integer', minimum: 1, maximum: 100 },
          cursor: { type: 'string', maxLength: 64 },
        },
        additionalProperties: false,
      },
      response: {
        200: {
          type: 'object',
          properties: {
            data: { type: 'array', items: run },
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
      const { status, workflow, pageSize, cursor } = ctx.query;
      const limit = typeof pageSize === 'number' ? pageSize : 20;
      const page = await ctx.services.workflows.list({
        limit,
        ...(isStatus(status) ? { status } : {}),
        ...(typeof workflow === 'string' ? { workflow } : {}),
        ...(typeof cursor === 'string' ? { cursor } : {}),
      });
      return { data: page.data.map(viewOf), meta: { pageSize: limit, nextCursor: page.nextCursor } };
    },
  }),
  defineRoute({
    method: 'GET',
    url: `${BASE}/:id`,
    permission: 'workflows.read',
    schema: { params: byId, response: { 200: one(runDetail) } },
    handler: async (ctx) => ({ data: detailOf(await ctx.services.workflows.get(idOf(ctx))) }),
  }),
  defineRoute({
    method: 'POST',
    url: `${BASE}/:id/retry`,
    permission: 'workflows.manage',
    schema: { params: byId, response: { 200: one(runDetail) } },
    async handler(ctx) {
      await ctx.services.workflows.retry(idOf(ctx));
      return { data: detailOf(await ctx.services.workflows.get(idOf(ctx))) };
    },
  }),
  defineRoute({
    method: 'POST',
    url: `${BASE}/:id/cancel`,
    permission: 'workflows.manage',
    schema: { params: byId, response: { 200: one(runDetail) } },
    async handler(ctx) {
      await ctx.services.workflows.cancel(idOf(ctx));
      return { data: detailOf(await ctx.services.workflows.get(idOf(ctx))) };
    },
  }),
];
