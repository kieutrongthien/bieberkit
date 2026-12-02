/**
 * BieberKit
 *
 * @file        plugins/seo/src/routes/index.ts
 * @description Declares protected read and replacement routes for published metadata.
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
import { getMeta, saveMeta } from '../services/metadata.ts';

const url = '/api/v1/seo/meta/:locale/:slug';
const params = {
  type: 'object',
  properties: {
    locale: { type: 'string', minLength: 1, maxLength: 32 },
    slug: { type: 'string', minLength: 1, maxLength: 120 },
  },
  required: ['locale', 'slug'],
};
const body = {
  type: 'object',
  additionalProperties: false,
  properties: {
    title: { type: 'string', maxLength: 240 },
    description: { type: 'string', maxLength: 1000 },
    canonical: { type: 'string', maxLength: 2048 },
    image: { type: 'string', maxLength: 2048 },
    robots: { type: 'string', enum: ['index', 'noindex'] },
  },
};
const response = { 200: { type: 'object', properties: { data: body }, required: ['data'] } };

function siteScope(ctx: RouteContext): void {
  if (ctx.tenantId !== undefined && ctx.tenantId !== DEFAULT_TENANT) {
    throw new HttpError('SEO_SCOPE', 403, 'Metadata belongs to the public site.', 'Manage metadata outside a tenant.');
  }
  ctx.header('cache-control', 'private, no-store');
}

export const routes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url,
    permission: 'seo.read',
    schema: { params, response },
    handler: async (ctx) => {
      siteScope(ctx);
      return { data: await getMeta(ctx.services.database, ctx.params['locale'], ctx.params['slug']) };
    },
  }),
  defineRoute({
    method: 'PUT',
    url,
    permission: 'seo.manage',
    schema: { params, body, response },
    handler: async (ctx) => {
      siteScope(ctx);
      return { data: await saveMeta(ctx.services.database, ctx.params['locale'], ctx.params['slug'], ctx.body) };
    },
  }),
];
