/**
 * BieberKit
 *
 * @file        plugins/media/src/routes/limits.ts
 * @description The route of the limits of a file and of what the tenant holds (MED-07, UI-31).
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
import { one } from './shared.ts';

const limits = {
  type: 'object',
  properties: {
    maxBytes: { type: 'integer' },
    allowedTypes: { type: 'array', items: { type: 'string' } },
    quotaBytes: { type: ['integer', 'null'] },
    usedBytes: { type: 'integer' },
  },
  required: ['maxBytes', 'allowedTypes', 'quotaBytes', 'usedBytes'],
} as const;

export const limitRoutes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: '/api/v1/media/limits',
    // Who may send a file may know what may be sent.
    permission: 'media.upload',
    schema: { response: { 200: one(limits) } },
    handler: async (ctx) => ({ data: await ctx.services.media.limits() }),
  }),
];
