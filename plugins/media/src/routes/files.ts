/**
 * BieberKit
 *
 * @file        plugins/media/src/routes/files.ts
 * @description The routes of the files of the library: list, upload, confirm, read and remove.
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

import { MAX_CURSOR_LENGTH } from '@bieberkit/data';
import { defineRoute, ValidationFailed } from '@bieberkit/http';
import { attachmentOf } from '@bieberkit/storage';
import { SORTS } from '../services/listing.ts';
import type { RouteDef } from '@bieberkit/http';
import { KINDS, STATUSES, VISIBILITIES } from '../entities/media.ts';
import { byId, idOf, many, noContent, one } from './shared.ts';
import type { MediaChanges, NewMedia } from '../services/types.ts';

const MEDIA = '/api/v1/media/media';

/** A name that is one safe segment of a storage path, with an extension (S-05). */
const FILENAME = '^[A-Za-z0-9_.-]+(?: [A-Za-z0-9_.-]+)*\\.[A-Za-z0-9]+$';

/** `?width=` asks for one variant of a picture. */
const widthQuery = {
  type: 'object',
  properties: { width: { type: 'integer', minimum: 1 } },
  additionalProperties: false,
} as const;

const widthOf = (value: unknown): number | undefined => (typeof value === 'number' ? value : undefined);

const nullableText = (max: number) => ({ type: ['string', 'null'], minLength: 1, maxLength: max }) as const;

const ID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const THUMBNAIL_IDS = `^${ID}(,${ID}){0,99}$`;

const nullableId = { type: ['string', 'null'], format: 'uuid' } as const;

const file = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    filename: { type: 'string' },
    contentType: { type: 'string' },
    kind: { type: 'string' },
    size: { type: 'integer' },
    status: { type: 'string' },
    visibility: { type: 'string' },
    alt: { type: ['string', 'null'] },
    description: { type: ['string', 'null'] },
    folderId: { type: ['string', 'null'] },
    checksum: { type: ['string', 'null'] },
    width: { type: ['integer', 'null'] },
    height: { type: ['integer', 'null'] },
    variants: {
      type: 'array',
      items: {
        type: 'object',
        properties: { width: { type: 'integer' }, height: { type: 'integer' } },
        required: ['width', 'height'],
      },
    },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' },
  },
  required: ['id', 'filename', 'contentType', 'kind', 'size', 'status', 'visibility', 'createdAt'],
} as const;

export const fileRoutes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: MEDIA,
    permission: 'media.read',
    schema: {
      query: {
        type: 'object',
        properties: {
          q: { type: 'string', minLength: 1, maxLength: 200 },
          kind: { type: 'string', enum: [...KINDS] },
          folderId: { type: 'string', format: 'uuid' },
          sort: { type: 'string', enum: [...SORTS] },
          unfiled: { type: 'boolean' },
          status: { type: 'string', enum: [...STATUSES] },
          visibility: { type: 'string', enum: [...VISIBILITIES] },
          sizeMin: { type: 'integer', minimum: 0 },
          sizeMax: { type: 'integer', minimum: 0 },
          createdFrom: { type: 'string', format: 'date-time' },
          createdTo: { type: 'string', format: 'date-time' },
          pageSize: { type: 'integer', minimum: 1 },
          cursor: { type: 'string', maxLength: MAX_CURSOR_LENGTH },
          withTotal: { type: 'boolean' },
        },
        additionalProperties: false,
      },
      response: { 200: many(file) },
    },
    // The schema checked every field of the query.
    handler: (ctx) => {
      // In a folder and in no folder at once is nothing, which would answer an empty list with no word.
      if (ctx.query['unfiled'] === true && ctx.query['folderId'] !== undefined)
        throw new ValidationFailed([
          { path: 'query.unfiled', keyword: 'conflict', message: 'cannot be used together with folderId' },
        ]);
      return ctx.services.media.list(ctx.query);
    },
  }),
  defineRoute({
    method: 'POST',
    url: MEDIA,
    permission: 'media.upload',
    schema: {
      body: {
        type: 'object',
        properties: {
          filename: { type: 'string', minLength: 3, maxLength: 200, pattern: FILENAME },
          contentType: { type: 'string', minLength: 3, maxLength: 120 },
          size: { type: 'integer', minimum: 1 },
          visibility: { type: 'string', enum: [...VISIBILITIES] },
          alt: { type: 'string', minLength: 1, maxLength: 500 },
          description: { type: 'string', minLength: 1, maxLength: 2000 },
          folderId: { type: 'string', format: 'uuid' },
        },
        required: ['filename', 'contentType', 'size'],
        additionalProperties: false,
      },
      response: { 201: one(file) },
    },
    async handler(ctx) {
      // The schema checked every field of the body.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const data = await ctx.services.media.create(ctx.body as NewMedia);
      ctx.status(201);
      return { data };
    },
  }),
  // Before the route of one file, whose id this is not.
  defineRoute({
    method: 'GET',
    url: `${MEDIA}/thumbnails`,
    permission: 'media.read',
    schema: {
      query: {
        type: 'object',
        // At most 100 ids, as a page of the list holds.
        properties: { ids: { type: 'string', pattern: THUMBNAIL_IDS } },
        required: ['ids'],
        additionalProperties: false,
      },
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  url: { type: 'string' },
                  expiresAt: { type: ['number', 'null'] },
                },
                required: ['id', 'url', 'expiresAt'],
              },
            },
          },
          required: ['data'],
        },
      },
    },
    handler: async (ctx) => ({
      data: await ctx.services.media.thumbnails(String(ctx.query['ids']).split(','), (id) => `${MEDIA}/${id}/content`),
    }),
  }),
  defineRoute({
    method: 'GET',
    url: `${MEDIA}/:id`,
    permission: 'media.read',
    schema: { params: byId, response: { 200: one(file) } },
    handler: async (ctx) => ({ data: await ctx.services.media.get(idOf(ctx)) }),
  }),
  defineRoute({
    method: 'PATCH',
    url: `${MEDIA}/:id`,
    permission: 'media.manage',
    schema: {
      params: byId,
      // Only the metadata: the file, its name, its size and its visibility never change (MED-01, MED-04).
      body: {
        type: 'object',
        properties: { alt: nullableText(500), description: nullableText(2000), folderId: nullableId },
        minProperties: 1,
        additionalProperties: false,
      },
      response: { 200: one(file) },
    },
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    handler: async (ctx) => ({ data: await ctx.services.media.update(idOf(ctx), ctx.body as MediaChanges) }),
  }),
  defineRoute({
    method: 'DELETE',
    url: `${MEDIA}/:id`,
    permission: 'media.manage',
    idempotent: true,
    schema: { params: byId, response: { 204: { type: 'null' } } },
    async handler(ctx) {
      await ctx.services.media.remove(idOf(ctx));
      return noContent(ctx);
    },
  }),
  defineRoute({
    method: 'POST',
    url: `${MEDIA}/:id/upload-url`,
    permission: 'media.upload',
    schema: {
      params: byId,
      response: {
        200: {
          type: 'object',
          properties: {
            url: { type: 'string' },
            method: { type: 'string' },
            headers: { type: 'object', additionalProperties: { type: 'string' } },
            expiresAt: { type: 'number' },
          },
          required: ['url', 'method', 'headers', 'expiresAt'],
        },
      },
    },
    handler: (ctx) => ctx.services.media.uploadUrl(idOf(ctx)),
  }),
  defineRoute({
    method: 'POST',
    url: `${MEDIA}/:id/confirm`,
    permission: 'media.upload',
    schema: {
      params: byId,
      response: {
        200: {
          type: 'object',
          properties: { id: { type: 'string' }, status: { type: 'string' }, size: { type: 'number' } },
          required: ['id', 'status', 'size'],
        },
      },
    },
    handler: (ctx) => ctx.services.media.confirm(idOf(ctx)),
  }),
  defineRoute({
    method: 'GET',
    url: `${MEDIA}/:id/url`,
    permission: 'media.read',
    schema: {
      params: byId,
      query: widthQuery,
      response: {
        200: {
          type: 'object',
          properties: { url: { type: 'string' }, expiresAt: { type: ['number', 'null'] } },
          required: ['url', 'expiresAt'],
        },
      },
    },
    handler: (ctx) =>
      ctx.services.media.readUrl(idOf(ctx), `${MEDIA}/${idOf(ctx)}/content`, widthOf(ctx.query['width'])),
  }),
  defineRoute({
    method: 'GET',
    url: `${MEDIA}/:id/content`,
    permission: 'media.read',
    schema: { params: byId, query: widthQuery, response: { 200: {}, 206: {}, 416: {} } },
    async handler(ctx) {
      // For a disk that cannot sign URLs (MED-02): the bytes, after the permission check, never shown as a page.
      // A Range is honored, so that a video can be sought (S-07), unless the request waits on a validator that a file has none of.
      const asked = ctx.headers['if-range'] === undefined ? ctx.headers['range'] : undefined;
      const found = await ctx.services.media.content(
        idOf(ctx),
        widthOf(ctx.query['width']),
        typeof asked === 'string' ? asked : undefined,
      );
      ctx.header('content-type', found.contentType);
      ctx.header('x-content-type-options', 'nosniff');
      ctx.header('content-disposition', attachmentOf(found.filename));
      ctx.header('accept-ranges', 'bytes');
      if (found.range === 'unsatisfiable') {
        ctx.status(416);
        ctx.header('content-range', `bytes */${String(found.size)}`);
      } else if (found.range !== undefined) {
        const [first, last] = found.range;
        ctx.status(206);
        ctx.header('content-range', `bytes ${String(first)}-${String(last)}/${String(found.size)}`);
        ctx.header('content-length', String(last - first + 1));
      }
      return found.stream;
    },
  }),
];
