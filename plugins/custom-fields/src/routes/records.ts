/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/routes/records.ts
 * @description The route of the equality filter: the records of an entity whose value of a custom field equals what is asked (CF-05).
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
import type { RouteDef } from '@bieberkit/http';
import { FIELD } from '../services/extension.ts';
import { BASE } from './definitions.ts';

const FILTER = /^filter\[([A-Za-z][A-Za-z0-9]*)\]\[([A-Za-z]+)\]$/;
const PAGE = 25;
const MOST = 100;

const unsupported = (message: string): HttpError =>
  new HttpError(
    'CUSTOM_FIELD_FILTER_UNSUPPORTED',
    400,
    message,
    'Filter with filter[<key>][eq]=<value>, on the key of an active definition, with a value that fits its type.',
  );

export const recordRoutes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: `${BASE}/:entity/records`,
    permission: 'custom-fields.read',
    schema: {
      params: { type: 'object', properties: { entity: { type: 'string' } }, required: ['entity'] },
      // The handler reads the filters, so that a filter that is not an equality has the code of this plugin and not a generic one.
      query: { type: 'object', additionalProperties: true },
      response: {
        200: {
          type: 'object',
          properties: {
            data: { type: 'array', items: { type: 'object', additionalProperties: true } },
            meta: { type: 'object', additionalProperties: true },
          },
          required: ['data', 'meta'],
        },
      },
    },
    async handler(ctx) {
      const service = ctx.services.customFields;
      const entity = String(ctx.params['entity']);
      if (!service.optedIn(entity)) {
        throw new HttpError(
          'CUSTOM_FIELD_ENTITY_UNKNOWN',
          422,
          'This entity has no custom fields.',
          'Opt the entity in with customFields({ entity }) under extends.',
        );
      }
      const filters: { key: string; value: string }[] = [];
      let pageSize = PAGE;
      let cursor: string | undefined;
      for (const [name, raw] of Object.entries(ctx.query)) {
        if (name === 'pageSize') {
          pageSize = Number(raw);
          if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MOST)
            throw unsupported(`pageSize is a whole number from 1 to ${String(MOST)}.`);
          continue;
        }
        if (name === 'cursor') {
          cursor = String(raw);
          continue;
        }
        const found = FILTER.exec(name);
        if (found === null || found[2] !== 'eq' || typeof raw !== 'string')
          throw unsupported(`"${name}" is not an equality on a custom field.`);
        filters.push({ key: found[1] ?? '', value: raw });
      }
      if (filters.length === 0) throw unsupported('Name at least one equality.');
      const access = await ctx.access(entity, 'read');
      if (!access.allowed || access.readable?.has(FIELD) === false) {
        throw new HttpError(
          'HTTP_FORBIDDEN',
          403,
          'You may not read the custom fields of this entity.',
          'The permission to read the entity and the field is needed.',
        );
      }
      const page = await service.records({
        entity,
        filters,
        access,
        pageSize,
        ...(cursor === undefined ? {} : { cursor }),
      });
      return { data: page.rows, meta: { limit: page.limit, nextCursor: page.nextCursor } };
    },
  }),
];
