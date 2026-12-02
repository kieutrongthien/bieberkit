/**
 * BieberKit
 *
 * @file        plugins/pages/src/routes/taxonomy.ts
 * @description Builds scoped CRUD routes shared by categories and tags.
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

import type { EntityDef } from '@bieberkit/data';
import { defineRoute, HttpError } from '@bieberkit/http';
import type { RouteContext, RouteDef } from '@bieberkit/http';
import { taxonomyStore } from '../services/taxonomy.ts';
import type { TermInput } from '../services/taxonomy.ts';
import { siteScope } from './shared.ts';

export type TaxonomyRoutes = readonly RouteDef[];

const id = { type: 'string', format: 'uuid' };
const name = { type: 'string', minLength: 1, maxLength: 120 };
const slug = { type: 'string', minLength: 1, maxLength: 80, pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' };
const params = { type: 'object', properties: { id }, required: ['id'] };
const assignment = {
  type: 'object',
  properties: { publicationId: id },
  required: ['publicationId'],
  additionalProperties: false,
};
const body = {
  type: 'object',
  additionalProperties: false,
  properties: { name, slug, publications: { type: 'array', maxItems: 200, items: assignment } },
};
const record = {
  type: 'object',
  properties: {
    id,
    name,
    slug,
    version: { type: 'integer' },
    publications: {
      type: 'array',
      items: {
        type: 'object',
        properties: { publicationId: id, kind: { enum: ['page', 'article'] }, title: { type: 'string' } },
        required: ['publicationId', 'kind'],
      },
    },
  },
  required: ['id', 'name', 'slug', 'version'],
};
const result = { type: 'object', properties: { data: record }, required: ['data'] };

function match(ctx: RouteContext): string {
  const value = ctx.headers['if-match'];
  if (typeof value !== 'string') {
    throw new HttpError(
      'HTTP_PRECONDITION_REQUIRED',
      428,
      'Send the version of the term in If-Match.',
      'Reload the term and send its current version.',
    );
  }
  return value;
}

function inputOf(ctx: RouteContext): TermInput {
  // The route's body schema validates all three properties.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return ctx.body as TermInput;
}

async function readPublications(ctx: RouteContext, input?: TermInput): Promise<boolean> {
  const canRead = await ctx.can('pages.read');
  if (input?.publications !== undefined && !canRead) {
    throw new HttpError(
      'TAXONOMY_PUBLICATIONS_DENIED',
      403,
      'You may not assign publications.',
      'Ask for the permission to read publications.',
    );
  }
  return canRead;
}

/** Builds the first-party taxonomy API with the editorial site's scope and independent plugin permissions. */
export function taxonomyRoutes(
  module: 'categories' | 'tags',
  term: EntityDef<string>,
  assignmentEntity: EntityDef<string>,
): TaxonomyRoutes {
  const url = `/api/v1/${module}/${module}`;
  const read = module + '.read';
  const manage = module + '.manage';
  const store = (ctx: RouteContext) => taxonomyStore(ctx.services.database, { term, assignment: assignmentEntity });
  return [
    defineRoute({
      method: 'GET',
      url,
      permission: read,
      schema: {
        query: { type: 'object', properties: { page: { type: 'integer', minimum: 1, maximum: 1_000_000 } } },
        response: {
          200: {
            type: 'object',
            properties: { data: { type: 'array', items: record }, total: { type: 'integer' } },
            required: ['data', 'total'],
          },
        },
      },
      handler: (ctx) => {
        siteScope(ctx);
        const page = ctx.query['page'];
        return store(ctx).list(typeof page === 'number' ? page : 1);
      },
    }),
    defineRoute({
      method: 'GET',
      url: url + '/:id',
      permission: read,
      schema: { params, response: { 200: result } },
      handler: async (ctx) => {
        siteScope(ctx);
        return { data: await store(ctx).get(String(ctx.params['id']), await readPublications(ctx)) };
      },
    }),
    defineRoute({
      method: 'POST',
      url,
      permission: manage,
      idempotent: true,
      schema: { body: { ...body, required: ['name', 'slug'] }, response: { 201: result } },
      handler: async (ctx) => {
        siteScope(ctx);
        const input = inputOf(ctx);
        const data = await store(ctx).create(input, await readPublications(ctx, input));
        ctx.status(201);
        ctx.header('location', url + '/' + data.id);
        return { data };
      },
    }),
    defineRoute({
      method: 'PATCH',
      url: url + '/:id',
      permission: manage,
      requiresIfMatch: true,
      schema: { params, body: { ...body, minProperties: 1 }, response: { 200: result } },
      handler: async (ctx) => {
        siteScope(ctx);
        const input = inputOf(ctx);
        return {
          data: await store(ctx).update(
            String(ctx.params['id']),
            match(ctx),
            input,
            await readPublications(ctx, input),
          ),
        };
      },
    }),
    defineRoute({
      method: 'DELETE',
      url: url + '/:id',
      permission: manage,
      requiresIfMatch: true,
      schema: { params, response: { 204: { type: 'null' } } },
      handler: async (ctx) => {
        siteScope(ctx);
        await store(ctx).remove(String(ctx.params['id']), match(ctx));
        ctx.status(204);
        return null;
      },
    }),
  ];
}
