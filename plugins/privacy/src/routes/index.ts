/**
 * BieberKit
 *
 * @file        plugins/privacy/src/routes/index.ts
 * @description Serves private consent reads and updates through the site API.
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
import { readConsent, storeConsent } from '../services/consent.ts';
import { requestRoutes } from './requests.ts';
import type { ConsentChange } from '../services/consent.ts';

const consent = '/api/v1/privacy/consent';
const response = {
  200: {
    type: 'object',
    properties: {
      data: {
        type: 'object',
        properties: { answered: { type: 'boolean' }, analytics: { type: 'boolean' }, marketing: { type: 'boolean' } },
        required: ['answered', 'analytics', 'marketing'],
      },
    },
    required: ['data'],
  },
};

function choiceOf(input: unknown): ConsentChange {
  if (
    typeof input === 'object' &&
    input !== null &&
    'analytics' in input &&
    typeof input.analytics === 'boolean' &&
    'marketing' in input &&
    typeof input.marketing === 'boolean' &&
    'source' in input &&
    (input.source === 'banner' || input.source === 'preferences')
  ) {
    return { analytics: input.analytics, marketing: input.marketing, source: input.source };
  }
  throw new HttpError(
    'CONSENT_INVALID',
    400,
    'The consent choices are invalid.',
    'Send the choices for both purposes.',
  );
}

export const routes: readonly RouteDef[] = [
  defineRoute({
    method: 'GET',
    url: consent,
    public: true,
    schema: { response },
    handler: async (ctx) => {
      ctx.header('cache-control', 'private, no-store');
      return { data: await readConsent(ctx.services.database, ctx.headers['cookie']) };
    },
  }),
  defineRoute({
    method: 'POST',
    url: consent,
    public: true,
    schema: {
      body: {
        type: 'object',
        additionalProperties: false,
        properties: {
          analytics: { type: 'boolean' },
          marketing: { type: 'boolean' },
          source: { type: 'string', enum: ['banner', 'preferences'] },
        },
        required: ['analytics', 'marketing', 'source'],
      },
      response,
    },
    handler: async (ctx) => {
      const from = ctx.headers['sec-fetch-site'];
      if (from !== undefined && from !== 'same-origin')
        throw new HttpError(
          'CONSENT_ORIGIN',
          403,
          'Consent must be changed from this site.',
          'Open the site and try again.',
        );
      const result = await storeConsent(ctx.services.database, ctx.headers['cookie'], choiceOf(ctx.body));
      ctx.header('cache-control', 'private, no-store');
      if (result.setCookie !== undefined) ctx.header('set-cookie', result.setCookie);
      return { data: result.state };
    },
  }),
  ...requestRoutes,
];
