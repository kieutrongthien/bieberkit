/**
 * BieberKit
 *
 * @file        plugins/pages/src/routes/sections.ts
 * @description Declares the public and editorial routes for article sections.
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
import { PAGES_TAG, textOf } from '../services/publication.ts';
import { addPublicComment, listPublicComments, readArticleSection, removePublicComment } from '../services/sections.ts';
import { siteScope } from './shared.ts';

const comments = '/api/v1/pages/publications/:id/comments/:locale';
const id = { type: 'string', format: 'uuid' };
const locale = { type: 'string', minLength: 1, maxLength: 32 };
const body = { type: 'string', minLength: 1, maxLength: 2000 };
const name = { type: 'string', maxLength: 80 };
const publicComment = {
  type: 'object',
  properties: { body, name, createdAt: { type: 'string', format: 'date-time' } },
  required: ['body', 'createdAt'],
};
const params = { type: 'object', properties: { id, locale }, required: ['id', 'locale'] };
const array = (items: object) => ({
  type: 'object',
  properties: { data: { type: 'array', items } },
  required: ['data'],
});

export const sectionRoutes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: '/api/v1/pages/sections/:slug',
    public: true,
    cache: { sMaxAge: 60, staleWhileRevalidate: 300, tags: [PAGES_TAG] },
    schema: {
      params: {
        type: 'object',
        properties: { slug: { type: 'string', minLength: 1, maxLength: 120 } },
        required: ['slug'],
      },
      query: {
        type: 'object',
        properties: { locale, kind: { type: 'string', enum: ['related', 'comments'] } },
        required: ['locale', 'kind'],
      },
      response: {
        200: array({
          anyOf: [
            publicComment,
            {
              type: 'object',
              properties: { title: { type: 'string' }, path: { type: 'string' } },
              required: ['title', 'path'],
            },
          ],
        }),
      },
    },
    handler: async (ctx) => ({
      data: await readArticleSection(
        ctx.services.database,
        textOf(ctx.params['slug']) ?? '',
        ctx.query['locale'],
        ctx.query['kind'] === 'comments' ? 'comments' : 'related',
      ),
    }),
  }),
  defineRoute({
    method: 'GET',
    url: comments,
    permission: 'pages.publish',
    schema: {
      params,
      response: {
        200: array({
          ...publicComment,
          properties: { ...publicComment.properties, id },
          required: [...publicComment.required, 'id'],
        }),
      },
    },
    handler: async (ctx) => {
      siteScope(ctx);
      return {
        data: await listPublicComments(ctx.services.database, textOf(ctx.params['id']) ?? '', ctx.params['locale']),
      };
    },
  }),
  defineRoute({
    method: 'POST',
    url: comments,
    permission: 'pages.publish',
    schema: {
      params,
      body: { type: 'object', additionalProperties: false, properties: { body, name }, required: ['body'] },
      response: {
        201: {
          type: 'object',
          properties: { data: { type: 'object', properties: { id }, required: ['id'] } },
          required: ['data'],
        },
      },
    },
    handler: async (ctx) => {
      siteScope(ctx);
      const data = await addPublicComment(
        ctx.services.database,
        textOf(ctx.params['id']) ?? '',
        ctx.params['locale'],
        ctx.body,
      );
      ctx.status(201);
      return { data };
    },
  }),
  defineRoute({
    method: 'DELETE',
    url: comments + '/:comment',
    permission: 'pages.publish',
    schema: {
      params: {
        ...params,
        properties: { ...params.properties, comment: id },
        required: [...params.required, 'comment'],
      },
      response: { 204: { type: 'null' } },
    },
    handler: async (ctx) => {
      siteScope(ctx);
      await removePublicComment(
        ctx.services.database,
        textOf(ctx.params['id']) ?? '',
        ctx.params['locale'],
        textOf(ctx.params['comment']) ?? '',
      );
      ctx.status(204);
      return null;
    },
  }),
];
