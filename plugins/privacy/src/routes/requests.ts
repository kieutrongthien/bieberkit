/**
 * BieberKit
 *
 * @file        plugins/privacy/src/routes/requests.ts
 * @description The routes of the data subject requests: list, read, make, start, complete and reject (PDP-03).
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

import { apiFields } from '@bieberkit/data/schema';
import { defineRoute, permissionOf } from '@bieberkit/http';
import type { RouteContext, RouteDef } from '@bieberkit/http';
import type { NewRequest, ReadableEntity } from '../services/types.ts';

const BASE = '/api/v1/privacy/requests';
const byId = { type: 'object', properties: { id: { type: 'string', format: 'uuid' } }, required: ['id'] } as const;
const strings = { type: 'array', items: { type: 'string' } } as const;
const text = { type: 'string' } as const;
const maybe = { type: ['string', 'null'] } as const;

const request = {
  type: 'object',
  properties: {
    id: text,
    version: { type: 'integer' },
    kind: text,
    subject: text,
    status: text,
    dueAt: text,
    completedAt: maybe,
    note: maybe,
    file: maybe,
    unmatched: strings,
    unreadable: strings,
    held: strings,
    createdAt: text,
    updatedAt: text,
  },
  required: ['id', 'version', 'kind', 'subject', 'status', 'dueAt', 'unmatched', 'unreadable', 'held'],
} as const;
const one = { type: 'object', properties: { data: request }, required: ['data'] } as const;

const newRequest = {
  type: 'object',
  properties: {
    kind: { type: 'string', enum: ['access', 'correction', 'deletion'] },
    subject: { type: 'string', minLength: 1, maxLength: 254 },
  },
  required: ['kind', 'subject'],
  additionalProperties: false,
} as const;

const rejection = {
  type: 'object',
  properties: { note: { type: 'string', minLength: 1, maxLength: 2000 } },
  required: ['note'],
  additionalProperties: false,
} as const;

const idOf = (ctx: RouteContext): string => String(ctx.params['id']);

/** What the caller may read of each entity that names its subject, so that the export of an access request holds no more. */
async function readableBy(ctx: RouteContext): Promise<{ readable: ReadableEntity[]; unreadable: string[] }> {
  const readable: ReadableEntity[] = [];
  const unreadable: string[] = [];
  for (const entity of ctx.services.entities) {
    if (entity.subjectField === undefined) continue;
    if (!(await ctx.can(permissionOf(entity, 'read')))) {
      unreadable.push(entity.name);
      continue;
    }
    const fields: string[] = [];
    for (const field of apiFields(entity)) {
      if (['belongsTo', 'file', 'image'].includes(field.def.kind)) continue;
      const mask = entity.permissions.fields?.[field.name]?.read;
      if (mask === undefined || (await ctx.can(mask))) fields.push(field.name);
    }
    readable.push({ entity: entity.name, fields });
  }
  return { readable, unreadable };
}

export const requestRoutes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: BASE,
    permission: 'privacy.requests.read',
    schema: {
      response: {
        200: { type: 'object', properties: { data: { type: 'array', items: request } }, required: ['data'] },
      },
    },
    handler: async (ctx) => ({ data: await ctx.services.privacyRequests.list() }),
  }),
  defineRoute({
    method: 'GET',
    url: `${BASE}/:id`,
    permission: 'privacy.requests.read',
    schema: { params: byId, response: { 200: one } },
    handler: async (ctx) => ({ data: await ctx.services.privacyRequests.get(idOf(ctx)) }),
  }),
  defineRoute({
    method: 'POST',
    url: BASE,
    permission: 'privacy.requests.manage',
    schema: { body: newRequest, response: { 201: one } },
    async handler(ctx) {
      // The schema checked the body.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const data = await ctx.services.privacyRequests.create(ctx.body as NewRequest, await readableBy(ctx));
      ctx.status(201);
      return { data };
    },
  }),
  ...(['start', 'complete'] as const).map((action) =>
    defineRoute({
      method: 'POST',
      url: `${BASE}/:id/actions/${action}`,
      permission: 'privacy.requests.manage',
      schema: { params: byId, response: { 200: one } },
      handler: async (ctx) => ({ data: await ctx.services.privacyRequests[action](idOf(ctx)) }),
    }),
  ),
  defineRoute({
    method: 'POST',
    url: `${BASE}/:id/actions/reject`,
    permission: 'privacy.requests.manage',
    schema: { params: byId, body: rejection, response: { 200: one } },
    handler: async (ctx) => ({
      data: await ctx.services.privacyRequests.reject(idOf(ctx), String(Reflect.get(Object(ctx.body), 'note'))),
    }),
  }),
];
