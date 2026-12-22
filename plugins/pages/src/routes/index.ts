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
import { defineRoute } from '@bieberkit/http';
import type { RouteDef } from '@bieberkit/http';
import {
  createPublication,
  listPublications,
  publishedPath,
  publishDraft,
  readDraft,
  readPublication,
  saveDraft,
  servedLocaleOf,
  servedLocales,
  textOf,
} from '../services/publication.ts';
import { issuePreview, readPreview } from '../services/preview.ts';
import { siteScope } from './shared.ts';
import { sectionRoutes } from './sections.ts';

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
const summary = {
  type: 'object',
  properties: {
    id,
    kind,
    title,
    locale,
    slug,
    publishedSlug: slug,
    updatedAt: { type: 'string', format: 'date-time' },
    status: { type: 'string', enum: ['missing', 'draft', 'published', 'changed'] },
  },
  required: ['id', 'kind'],
};
function dataOf(data: object) {
  return { type: 'object', properties: { data }, required: ['data'] };
}

export const routes: readonly RouteDef[] = [
  ...sectionRoutes,
  defineRoute({
    method: 'GET',
    url: root,
    permission: 'pages.read',
    schema: {
      query: {
        type: 'object',
        properties: {
          page: { type: 'integer', minimum: 1, maximum: 1_000_000 },
          locale,
          q: { type: 'string', maxLength: 240 },
          kind,
          published: { type: 'boolean' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: summary,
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
      const requestedLocale = textOf(ctx.query['locale']);
      const q = textOf(ctx.query['q']);
      const requestedKind = ctx.query['kind'];
      const published = ctx.query['published'];
      return listPublications(ctx.services.database, typeof page === 'number' ? page : 1, {
        ...(requestedLocale === undefined ? {} : { locale: requestedLocale }),
        ...(q === undefined ? {} : { q }),
        ...(requestedKind === 'page' || requestedKind === 'article' ? { kind: requestedKind } : {}),
        ...(typeof published === 'boolean' ? { published } : {}),
      });
    },
  }),
  defineRoute({
    method: 'GET',
    url: '/api/v1/pages/locales',
    permission: 'pages.read',
    schema: {
      response: {
        200: dataOf({
          type: 'object',
          properties: { default: locale, supported: { type: 'array', items: locale } },
          required: ['default', 'supported'],
        }),
      },
    },
    handler: (ctx) => {
      siteScope(ctx);
      return { data: servedLocales(ctx.services.locales) };
    },
  }),
  defineRoute({
    method: 'GET',
    url: root + '/:id',
    permission: 'pages.read',
    schema: {
      params: { type: 'object', properties: { id }, required: ['id'] },
      query: { type: 'object', properties: { locale }, required: ['locale'] },
      response: { 200: dataOf(summary) },
    },
    handler: async (ctx) => {
      siteScope(ctx);
      const data = await readPublication(ctx.services.database, textOf(ctx.params['id']) ?? '', ctx.query['locale']);
      return { data };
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
      return {
        data: await readDraft(
          ctx.services.database,
          textOf(ctx.params['id']) ?? '',
          ctx.params['locale'],
          ctx.services.content,
        ),
      };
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
        data: await saveDraft(
          ctx.services.database,
          ctx.services.locales,
          textOf(ctx.params['id']) ?? '',
          ctx.params['locale'],
          ctx.body,
          ctx.services.content,
        ),
      };
    },
  }),
  defineRoute({
    method: 'POST',
    url: root + '/:id/publish/:locale',
    permission: 'pages.publish',
    schema: {
      params: idAndLocale,
      response: {
        200: dataOf({
          type: 'object',
          properties: { slug, path: { type: 'string' }, url: { type: 'string', format: 'uri' } },
          required: ['slug', 'path'],
        }),
      },
    },
    handler: async (ctx) => {
      siteScope(ctx);
      const { slug: publicSlug } = await publishDraft(
        ctx.services.database,
        ctx.services.publicationRedirects,
        ctx.services.locales,
        textOf(ctx.params['id']) ?? '',
        ctx.params['locale'],
        ctx.services.content,
      );
      const path = publishedPath(servedLocaleOf(ctx.services.locales, ctx.params['locale']), publicSlug);
      const site = ctx.services.config.SITE_URL;
      const url = site === undefined ? undefined : new URL(path, site).href;
      return { data: { slug: publicSlug, path, ...(url === undefined ? {} : { url }) } };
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
        ctx.services.locales,
        textOf(ctx.params['id']) ?? '',
        ctx.params['locale'],
        ctx.services.content,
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
        data: await readPreview(
          ctx.services.database,
          ctx.services.config.SITE_REVALIDATE_SECRET,
          ctx.query['token'],
          ctx.services.content,
        ),
      };
    },
  }),
];
