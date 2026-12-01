/**
 * BieberKit
 *
 * @file        plugins/pages/src/routes/index.ts
 * @description Declares editorial routes for localized pages and articles.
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

import { contentFieldOptions } from '@bieberkit/content';
import { DEFAULT_TENANT } from '@bieberkit/data/orm';
import { defineRoute, HttpError } from '@bieberkit/http';
import type { RouteContext, RouteDef } from '@bieberkit/http';
import {
  createPublication,
  listPublications,
  publishDraft,
  readDraft,
  saveDraft,
  textOf,
} from '../services/publication.ts';
import { issuePreview, readPreview } from '../services/preview.ts';

const root = '/api/v1/pages/publications';
const id = { type: 'string', format: 'uuid' };
const locale = { type: 'string', minLength: 1, maxLength: 32 };
const idAndLocale = { type: 'object', properties: { id, locale }, required: ['id', 'locale'] };
const title = { type: 'string', minLength: 1, maxLength: 240 };
const slug = { type: 'string', minLength: 1, maxLength: 120 };
const kind = { type: 'string', enum: ['page', 'article'] };
const document = contentFieldOptions().jsonSchema;
const draft = {
  type: 'object',
  additionalProperties: false,
  properties: { title, slug, excerpt: { type: 'string', maxLength: 1000 }, document },
  required: ['title', 'document'],
};
function dataOf(data: object) {
  return { type: 'object', properties: { data }, required: ['data'] };
}

function siteScope(ctx: RouteContext): void {
  if (ctx.tenantId !== undefined && ctx.tenantId !== DEFAULT_TENANT) {
    throw new HttpError(
      'PUBLICATION_SCOPE',
      403,
      'Publications belong to the whole public site.',
      'Manage publications outside a tenant.',
    );
  }
  ctx.header('cache-control', 'private, no-store');
}

export const routes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: root,
    permission: 'pages.read',
    schema: {
      query: { type: 'object', properties: { page: { type: 'integer', minimum: 1, maximum: 1_000_000 } } },
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: { type: 'object', properties: { id, kind, title }, required: ['id', 'kind'] },
            },
            total: { type: 'integer' },
          },
          required: ['data', 'total'],
        },
      },
    },
    handler: (ctx) => {
      siteScope(ctx);
      const page = ctx.query['page'];
      return listPublications(ctx.services.database, typeof page === 'number' ? page : 1);
    },
  }),
  defineRoute({
    method: 'POST',
    url: root,
    permission: 'pages.manage',
    schema: {
      body: {
        type: 'object',
        additionalProperties: false,
        properties: { kind },
        required: ['kind'],
      },
      response: { 201: dataOf({ type: 'object', properties: { id }, required: ['id'] }) },
    },
    handler: async (ctx) => {
      siteScope(ctx);
      const publicationKind: unknown =
        typeof ctx.body === 'object' && ctx.body !== null ? Reflect.get(ctx.body, 'kind') : undefined;
      const data = await createPublication(ctx.services.database, publicationKind);
      ctx.status(201);
      return { data };
    },
  }),
  defineRoute({
    method: 'GET',
    url: root + '/:id/drafts/:locale',
    permission: 'pages.read',
    schema: { params: idAndLocale, response: { 200: dataOf(draft) } },
    handler: async (ctx) => {
      siteScope(ctx);
      return { data: await readDraft(ctx.services.database, textOf(ctx.params['id']) ?? '', ctx.params['locale']) };
    },
  }),
  defineRoute({
    method: 'PUT',
    url: root + '/:id/drafts/:locale',
    permission: 'pages.manage',
    schema: { params: idAndLocale, body: draft, response: { 200: dataOf(draft) } },
    handler: async (ctx) => {
      siteScope(ctx);
      return {
        data: await saveDraft(ctx.services.database, textOf(ctx.params['id']) ?? '', ctx.params['locale'], ctx.body),
      };
    },
  }),
  defineRoute({
    method: 'POST',
    url: root + '/:id/publish/:locale',
    permission: 'pages.publish',
    schema: {
      params: idAndLocale,
      response: { 200: dataOf({ type: 'object', properties: { slug }, required: ['slug'] }) },
    },
    handler: async (ctx) => {
      siteScope(ctx);
      return {
        data: await publishDraft(
          ctx.services.database,
          ctx.services.publicationRedirects,
          textOf(ctx.params['id']) ?? '',
          ctx.params['locale'],
        ),
      };
    },
  }),
  defineRoute({
    method: 'POST',
    url: root + '/:id/preview/:locale',
    permission: 'pages.read',
    schema: {
      params: idAndLocale,
      response: {
        200: dataOf({
          type: 'object',
          properties: {
            url: { type: 'string', format: 'uri' },
          },
          required: ['url'],
        }),
      },
    },
    handler: async (ctx) => {
      siteScope(ctx);
      const url = await issuePreview(
        ctx.services.database,
        ctx.services.config,
        textOf(ctx.params['id']) ?? '',
        ctx.params['locale'],
      );
      return { data: { url } };
    },
  }),
  defineRoute({
    method: 'GET',
    url: '/api/v1/pages/preview',
    public: true,
    schema: {
      query: {
        type: 'object',
        properties: { token: { type: 'string', minLength: 1, maxLength: 4096 } },
        required: ['token'],
      },
      response: {
        200: dataOf({
          type: 'object',
          properties: { ...draft.properties, locale },
          required: ['title', 'document', 'locale'],
        }),
      },
    },
    handler: async (ctx) => {
      ctx.header('cache-control', 'private, no-store');
      ctx.header('x-robots-tag', 'noindex, nofollow');
      return {
        data: await readPreview(ctx.services.database, ctx.services.config.SITE_REVALIDATE_SECRET, ctx.query['token']),
      };
    },
  }),
];
