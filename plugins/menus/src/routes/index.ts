/**
 * BieberKit
 *
 * @file        plugins/menus/src/routes/index.ts
 * @description Declares protected read and replacement routes for the localized main menu.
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
import { getMainMenu, MAX_MENU_HREF, MAX_MENU_ITEMS, MAX_MENU_LABEL, saveMainMenu } from '../services/menus.ts';

const url = '/api/v1/menus/main/:locale';
const params = {
  type: 'object',
  properties: { locale: { type: 'string', maxLength: 32, minLength: 1 } },
  required: ['locale'],
};
const body = {
  type: 'object',
  additionalProperties: false,
  properties: {
    items: {
      type: 'array',
      maxItems: MAX_MENU_ITEMS,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          label: { type: 'string', minLength: 1, maxLength: MAX_MENU_LABEL },
          href: { type: 'string', minLength: 1, maxLength: MAX_MENU_HREF },
        },
        required: ['label', 'href'],
      },
    },
  },
  required: ['items'],
};
const response = { 200: { type: 'object', properties: { data: body }, required: ['data'] } };

function siteScope(ctx: RouteContext): void {
  if (ctx.tenantId !== undefined && ctx.tenantId !== DEFAULT_TENANT) {
    throw new HttpError('MENU_SCOPE', 403, 'Menus belong to the public site.', 'Manage menus outside a tenant.');
  }
  ctx.header('cache-control', 'private, no-store');
}

export const routes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url,
    permission: 'menus.read',
    schema: { params, response },
    handler: async (ctx) => {
      siteScope(ctx);
      return { data: { items: await getMainMenu(ctx.services.database, ctx.params['locale']) } };
    },
  }),
  defineRoute({
    method: 'PUT',
    url,
    permission: 'menus.manage',
    schema: { params, body, response },
    handler: async (ctx) => {
      siteScope(ctx);
      const { body: input } = ctx;
      const items = typeof input === 'object' && input !== null && 'items' in input ? input.items : undefined;
      return { data: { items: await saveMainMenu(ctx.services.database, ctx.params['locale'], items) } };
    },
  }),
];
