/**
 * BieberKit
 *
 * @file        plugins/redirects/src/routes/index.ts
 * @description Declares redirect management and public lookup routes.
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

import { DEFAULT_TENANT } from '@bieberkit/data/orm';
import { defineRoute, HttpError } from '@bieberkit/http';
import type { RouteContext, RouteDef } from '@bieberkit/http';
import {
  deleteRedirect,
  listRedirects,
  lookupRedirect,
  REDIRECT_STATUSES,
  saveRedirect,
} from '../services/redirects.ts';

const rules = '/api/v1/redirects/rules';
const address = { type: 'string', minLength: 1, maxLength: 2048 };
const action = {
  type: 'object',
  properties: { status: { type: 'integer', enum: REDIRECT_STATUSES }, target: address },
  required: ['status'],
};
const rule = {
  ...action,
  additionalProperties: false,
  properties: { ...action.properties, source: address },
  required: ['source', 'status'],
};

function siteScope(ctx: RouteContext): void {
  if (ctx.tenantId !== undefined && ctx.tenantId !== DEFAULT_TENANT) {
    throw new HttpError(
      'REDIRECT_SCOPE',
      403,
      'Redirect rules are shared by the whole public site.',
      'Manage rules outside a tenant.',
    );
  }
  ctx.header('cache-control', 'private, no-store');
}

export const routes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: '/api/v1/redirects/lookup',
    public: true,
    schema: {
      query: { type: 'object', properties: { path: address }, required: ['path'] },
      response: {
        200: {
          type: 'object',
          properties: { data: { anyOf: [action, { type: 'null' }] } },
          required: ['data'],
        },
      },
    },
    handler: async (ctx) => {
      ctx.header('cache-control', 'private, no-store');
      return { data: await lookupRedirect(ctx.services.database, ctx.query['path']) };
    },
  }),
  defineRoute({
    method: 'GET',
    url: rules,
    permission: 'redirects.read',
    schema: {
      query: { type: 'object', properties: { page: { type: 'integer', minimum: 1, maximum: 1_000_000 } } },
      response: {
        200: {
          type: 'object',
          properties: { data: { type: 'array', items: rule }, total: { type: 'integer' } },
          required: ['data', 'total'],
        },
      },
    },
    handler: (ctx) => {
      siteScope(ctx);
      const page = ctx.query['page'];
      return listRedirects(ctx.services.database, typeof page === 'number' ? page : 1);
    },
  }),
  defineRoute({
    method: 'PUT',
    url: rules,
    permission: 'redirects.manage',
    schema: { body: rule, response: { 200: { type: 'object', properties: { data: rule }, required: ['data'] } } },
    handler: async (ctx) => {
      siteScope(ctx);
      return { data: await saveRedirect(ctx.services.database, ctx.body) };
    },
  }),
  defineRoute({
    method: 'DELETE',
    url: rules,
    permission: 'redirects.manage',
    schema: {
      query: { type: 'object', properties: { source: address }, required: ['source'] },
      response: { 204: { type: 'null' } },
    },
    handler: async (ctx) => {
      siteScope(ctx);
      await deleteRedirect(ctx.services.database, ctx.query['source']);
      ctx.status(204);
      return null;
    },
  }),
];
