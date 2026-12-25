/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/routes/shared.ts
 * @description Schemas and helpers that the routes of the webhooks plugin share.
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

import type { JsonSchema } from '@bieberkit/data/schema';
import type { RouteContext } from '@bieberkit/http';

export const BASE = '/api/v1/webhooks';

export const byId = {
  type: 'object',
  properties: { id: { type: 'string', format: 'uuid' } },
  required: ['id'],
} as const;

export const one = (item: object): JsonSchema => ({ type: 'object', properties: { data: item }, required: ['data'] });

export const idOf = (ctx: RouteContext): string => String(ctx.params['id']);

export const noContent = (ctx: RouteContext): undefined => {
  ctx.status(204);
  return undefined;
};

const eventList = {
  type: 'array',
  items: { type: 'string', minLength: 1, maxLength: 200 },
  minItems: 1,
  maxItems: 20,
} as const;

const endpointProperties = {
  id: { type: 'string' },
  name: { type: 'string' },
  url: { type: 'string' },
  events: { type: 'array', items: { type: 'string' } },
  enabled: { type: 'boolean' },
  createdAt: { type: 'string' },
  updatedAt: { type: 'string' },
} as const;

const endpointRequired = ['id', 'name', 'url', 'events', 'enabled', 'createdAt', 'updatedAt'] as const;

export const endpoint: JsonSchema = {
  type: 'object',
  properties: endpointProperties,
  required: [...endpointRequired],
};

/** The answer that shows the secret, once. */
export const endpointWithSecret: JsonSchema = {
  type: 'object',
  properties: { ...endpointProperties, secret: { type: 'string' } },
  required: [...endpointRequired, 'secret'],
};

const writable = {
  name: { type: 'string', minLength: 1, maxLength: 100 },
  url: { type: 'string', minLength: 8, maxLength: 2000 },
  events: eventList,
  enabled: { type: 'boolean' },
} as const;

export const newEndpointBody: JsonSchema = {
  type: 'object',
  properties: writable,
  required: ['name', 'url', 'events'],
  additionalProperties: false,
};

export const endpointChangesBody: JsonSchema = {
  type: 'object',
  properties: writable,
  minProperties: 1,
  additionalProperties: false,
};

export const delivery = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    endpointId: { type: 'string' },
    eventId: { type: 'string' },
    event: { type: 'string' },
    attempt: { type: 'integer' },
    status: { type: 'string' },
    statusCode: { type: ['integer', 'null'] },
    durationMs: { type: 'integer' },
    error: { type: ['string', 'null'] },
    createdAt: { type: 'string' },
  },
  required: [
    'id',
    'endpointId',
    'eventId',
    'event',
    'attempt',
    'status',
    'statusCode',
    'durationMs',
    'error',
    'createdAt',
  ],
} as const;

/** Which page of a list to answer. */
export const pageQuery = {
  pageSize: { type: 'integer', minimum: 1, maximum: 100 },
  cursor: { type: 'string', maxLength: 64 },
} as const;

/** One page of a list, and the cursor of the next one. */
export const pageAnswer = (items: object): JsonSchema => ({
  type: 'object',
  properties: {
    data: { type: 'array', items },
    meta: {
      type: 'object',
      properties: { pageSize: { type: 'integer' }, nextCursor: { type: ['string', 'null'] } },
      required: ['pageSize', 'nextCursor'],
    },
  },
  required: ['data', 'meta'],
});

/** The page that a checked query asks for. */
export const pageOf = (query: Readonly<Record<string, unknown>>): { limit?: number; cursor?: string } => ({
  ...(typeof query['pageSize'] === 'number' ? { limit: query['pageSize'] } : {}),
  ...(typeof query['cursor'] === 'string' ? { cursor: query['cursor'] } : {}),
});
