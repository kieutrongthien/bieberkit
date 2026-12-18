/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/routes/definitions.ts
 * @description The routes of the definitions: list, make, change, archive and purge (CF-02, CF-06).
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
import { defineRoute, HttpError } from '@bieberkit/http';
import type { RouteContext, RouteDef } from '@bieberkit/http';
import { FIELD_TYPES } from '../entities/definition.ts';
import type { DefinitionChanges, NewDefinition } from '../services/types.ts';

export const BASE = '/api/v1/custom-fields';
const DEFINITIONS = `${BASE}/definitions`;

const byId: JsonSchema = {
  type: 'object',
  properties: { id: { type: 'string', format: 'uuid' } },
  required: ['id'],
};

const label: JsonSchema = {
  type: 'object',
  properties: { en: { type: 'string', minLength: 1, maxLength: 100 } },
  required: ['en'],
  additionalProperties: { type: 'string', minLength: 1, maxLength: 100 },
};

// The rules of the options are the service's, so that a refusal has a code of its own.
const options: JsonSchema = { type: 'array', items: { type: 'string' }, maxItems: 100 };

const writable: Record<string, JsonSchema> = {
  label,
  options,
  required: { type: 'boolean' },
  position: { type: 'integer', minimum: 0, maximum: 10_000 },
};

const newBody: JsonSchema = {
  type: 'object',
  properties: {
    entity: { type: 'string', minLength: 1, maxLength: 120 },
    key: { type: 'string', maxLength: 200 },
    type: { enum: [...FIELD_TYPES] },
    ...writable,
  },
  required: ['entity', 'key', 'label', 'type'],
  additionalProperties: false,
};

const changesBody: JsonSchema = {
  type: 'object',
  properties: writable,
  minProperties: 1,
  additionalProperties: false,
};

const view: JsonSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    entity: { type: 'string' },
    key: { type: 'string' },
    label: { type: 'object', additionalProperties: { type: 'string' } },
    type: { type: 'string' },
    options: { type: ['array', 'null'], items: { type: 'string' } },
    required: { type: 'boolean' },
    position: { type: 'integer' },
    archived: { type: 'boolean' },
    version: { type: 'integer' },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' },
  },
  required: ['id', 'entity', 'key', 'label', 'type', 'options', 'required', 'position', 'archived', 'version'],
};

const one: JsonSchema = { type: 'object', properties: { data: view }, required: ['data'] };

/** The version of `If-Match`, as the entity routes read it: `3`, `"3"` or `W/"3"`. */
export function versionOf(ctx: RouteContext): number {
  const header = ctx.headers['if-match'];
  const text = (Array.isArray(header) ? header[0] : header)?.trim();
  if (text === undefined || text === '') {
    throw new HttpError(
      'HTTP_PRECONDITION_REQUIRED',
      428,
      'A change or an archive needs If-Match.',
      'Send If-Match with the version that you read (API-13).',
    );
  }
  const version = Number(text.replace(/^W\//, '').replaceAll('"', ''));
  if (!Number.isInteger(version) || version < 1) {
    throw new HttpError(
      'HTTP_PRECONDITION_FAILED',
      412,
      'If-Match is not a version.',
      'Send the version that you read.',
    );
  }
  return version;
}

const idOf = (ctx: RouteContext): string => String(ctx.params['id']);

export const definitionRoutes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: DEFINITIONS,
    permission: 'custom-fields.read',
    schema: {
      query: {
        type: 'object',
        properties: { entity: { type: 'string' }, includeArchived: { type: 'boolean' } },
        required: ['entity'],
      },
      response: { 200: { type: 'object', properties: { data: { type: 'array', items: view } }, required: ['data'] } },
    },
    async handler(ctx) {
      const archived = ctx.query['includeArchived'] === true || ctx.query['includeArchived'] === 'true';
      if (archived && !(await ctx.can('custom-fields.manage'))) {
        throw new HttpError(
          'HTTP_FORBIDDEN',
          403,
          'You may not do this.',
          'The permission custom-fields.manage is needed.',
        );
      }
      return {
        data: await ctx.services.customFields.list(String(ctx.query['entity']), { includeArchived: archived }),
      };
    },
  }),
  defineRoute({
    method: 'POST',
    url: DEFINITIONS,
    permission: 'custom-fields.manage',
    schema: { body: newBody, response: { 201: one } },
    async handler(ctx) {
      // The schema checked every field of the body.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const data = await ctx.services.customFields.create(ctx.body as NewDefinition);
      ctx.status(201);
      return { data };
    },
  }),
  defineRoute({
    method: 'PATCH',
    url: `${DEFINITIONS}/:id`,
    permission: 'custom-fields.manage',
    requiresIfMatch: true,
    schema: { params: byId, body: changesBody, response: { 200: one } },
    handler: async (ctx) => ({
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      data: await ctx.services.customFields.update(idOf(ctx), versionOf(ctx), ctx.body as DefinitionChanges),
    }),
  }),
  defineRoute({
    method: 'DELETE',
    url: `${DEFINITIONS}/:id`,
    permission: 'custom-fields.manage',
    requiresIfMatch: true,
    schema: { params: byId, response: { 204: { type: 'null' } } },
    async handler(ctx) {
      await ctx.services.customFields.archive(idOf(ctx), versionOf(ctx));
      ctx.status(204);
      return undefined;
    },
  }),
  defineRoute({
    method: 'POST',
    url: `${DEFINITIONS}/:id/purge`,
    permission: 'custom-fields.manage',
    schema: {
      params: byId,
      response: {
        202: { type: 'object', properties: { data: { type: 'object', properties: { id: { type: 'string' } } } } },
      },
    },
    async handler(ctx) {
      await ctx.services.customFields.requestPurge(idOf(ctx));
      ctx.status(202);
      return { data: { id: idOf(ctx) } };
    },
  }),
];
