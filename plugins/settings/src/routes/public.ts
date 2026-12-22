/**
 * BieberKit
 *
 * @file        plugins/settings/src/routes/public.ts
 * @description The route of the settings that anyone may read (SET-06).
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
import type { SettingsService, Where } from '../services/types.ts';
import {
  siteAppearance,
  siteColor,
  siteFavicon,
  siteLocale,
  siteLogo,
  siteLogoDark,
  siteMaintenance,
  siteMaintenanceMessage,
  siteName,
  siteNotFound,
  siteRetryAfter,
  siteServerError,
  siteTagline,
} from '../settings/site.ts';
import { where } from './shared.ts';

/** The settings that say how the admin looks, by what the admin calls each (UI-33). */
const LOOK = {
  name: siteName,
  logo: siteLogo,
  logoDark: siteLogoDark,
  favicon: siteFavicon,
  locale: siteLocale,
  primary: siteColor,
  mode: siteAppearance,
} as const;

type LookValue = string | Readonly<Record<string, string>>;

/** Only what somebody stored: a default of a declaration would take the place of the config of the project. */
async function lookOf(settings: SettingsService, at: Where): Promise<Record<string, LookValue>> {
  const found = await Promise.all(
    Object.entries(LOOK).map(async ([name, def]) => {
      const { value, hasValue } = await settings.view(def.key, at);
      const text = hasValue && typeof value === 'string' && value !== 'project' ? value : '';
      return [name, name === 'mode' && text === 'system' ? 'auto' : text] as const;
    }),
  );
  const tagline = await settings.view(siteTagline.key, at);
  const lines =
    tagline.hasValue && typeof tagline.value === 'object' && tagline.value !== null
      ? Object.entries(tagline.value)
      : [];
  return {
    ...Object.fromEntries(found.filter(([, text]) => text !== '')),
    ...(lines.length === 0 ? {} : { tagline: Object.fromEntries(lines) }),
  };
}

const messages = { type: 'object', additionalProperties: { type: 'string' } } as const;

export const publicRoutes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: '/api/v1/settings/public',
    public: true,
    cache: { sMaxAge: 60, staleWhileRevalidate: 300 },
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: { type: 'object', properties: { key: { type: 'string' }, value: {} }, required: ['key', 'value'] },
            },
          },
          required: ['data'],
        },
      },
    },
    handler: async (ctx) => ({ data: await ctx.services.settings.publicValues(where(ctx)) }),
  }),
  defineRoute({
    method: 'GET',
    url: '/api/v1/settings/look',
    // Not cached: the admin asks again as soon as one of these settings is saved, and a stale answer would undo what is seen.
    public: true,
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            data: { type: 'object', additionalProperties: { anyOf: [{ type: 'string' }, messages] } },
          },
          required: ['data'],
        },
      },
    },
    handler: async (ctx) => ({ data: await lookOf(ctx.services.settings, where(ctx)) }),
  }),
  defineRoute({
    method: 'GET',
    url: '/api/v1/settings/site-policy',
    public: true,
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'object',
              properties: {
                maintenance: { type: 'boolean' },
                retryAfter: { type: 'integer' },
                notFound: messages,
                serverError: messages,
                maintenanceMessage: messages,
              },
              required: ['maintenance', 'retryAfter', 'notFound', 'serverError', 'maintenanceMessage'],
            },
          },
          required: ['data'],
        },
      },
    },
    handler: async (ctx) => {
      const { settings } = ctx.services;
      const [maintenance, retryAfter, notFound, serverError, maintenanceMessage] = await Promise.all([
        settings.getStrict(siteMaintenance),
        settings.getStrict(siteRetryAfter),
        settings.getStrict(siteNotFound),
        settings.getStrict(siteServerError),
        settings.getStrict(siteMaintenanceMessage),
      ]);
      ctx.header('cache-control', 'private, no-store');
      return { data: { maintenance, retryAfter, notFound, serverError, maintenanceMessage } };
    },
  }),
];
