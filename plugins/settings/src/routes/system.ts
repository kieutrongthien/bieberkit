/**
 * BieberKit
 *
 * @file        plugins/settings/src/routes/system.ts
 * @description What the server says about itself, and the test of its mail, for a person who holds settings.system and asks without a tenant (CFG-05, SET-04).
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

import { defineRoute, HttpError } from '@bieberkit/http';
import type { RouteContext, RouteDef } from '@bieberkit/http';
import { where } from './shared.ts';

const BASE = '/api/v1/settings/system';
const NIL = '00000000-0000-0000-0000-000000000000';

/** The variables, the drivers and the plugins are of the server, which every tenant shares: none of them is told about it. */
function wholeSystem(ctx: RouteContext): void {
  const tenant = where(ctx).tenantId?.toLowerCase();
  if (tenant === undefined || tenant === NIL) return;
  throw new HttpError(
    'SETTINGS_SCOPE_REFUSED',
    403,
    'What the system says is of the whole server, so it is not told inside a tenant.',
    'Ask without a tenant, as a system administrator.',
  );
}

const answer = {
  type: 'object',
  properties: { data: { type: 'object', additionalProperties: true } },
  required: ['data'],
} as const;

export const systemRoutes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: BASE,
    permission: 'settings.system',
    schema: { response: { 200: answer } },
    async handler(ctx) {
      wholeSystem(ctx);
      return { data: await ctx.services.system.report() };
    },
  }),
  defineRoute({
    method: 'POST',
    url: `${BASE}/test-mail`,
    permission: 'settings.system',
    schema: { body: { type: 'object', additionalProperties: false }, response: { 200: answer } },
    async handler(ctx) {
      wholeSystem(ctx);
      // To the one who asks and to nobody else, so that it is no way to send mail to others.
      return { data: await ctx.services.system.testMail(ctx.principal?.id ?? '') };
    },
  }),
];
