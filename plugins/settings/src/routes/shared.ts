/**
 * BieberKit
 *
 * @file        plugins/settings/src/routes/shared.ts
 * @description What the routes of the settings share: their schemas and the scope of a request.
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

import { createHash } from 'node:crypto';
import type { RouteContext } from '@bieberkit/http';
import type { Change } from '../services/types.ts';

export const where = (ctx: RouteContext): { tenantId?: string } =>
  ctx.tenantId === undefined ? {} : { tenantId: ctx.tenantId };

const clientIp = (ctx: RouteContext): string => {
  const header = ctx.headers['x-bk-client-ip'];
  return (Array.isArray(header) ? header[0] : header) ?? '';
};

export const change = (ctx: RouteContext): Change => ({
  ...where(ctx),
  actorId: ctx.principal?.id ?? null,
  actor: { ip: clientIp(ctx), mfa: ctx.principal?.mfa === true },
});

/** The pictures of the look that have a route of their own, by the name in its address, and the setting that holds each. */
export const PICTURE_KEYS: Readonly<Record<string, string>> = {
  logo: 'settings.site.logo',
  'logo-dark': 'settings.site.logo-dark',
  favicon: 'settings.site.favicon',
};

export const PICTURE_ROUTE = '/api/v1/settings/look';

/** The version of a picture: the address changes when the picture does, so that the answer can be kept for ever. */
export const versionOf = (picture: string): string =>
  createHash('sha256').update(picture).digest('base64url').slice(0, 8);

/** What an answer says of a picture: a path or an address as it is, and a picture in the setting as the address of its route. */
export const pictureAddress = (name: string, value: string): string =>
  value.startsWith('data:') ? `${PICTURE_ROUTE}/${name}?v=${versionOf(value)}` : value;

/** The type and the bytes of a `data:` picture, or `undefined` for anything else. */
export function pictureOf(value: unknown): { readonly type: string; readonly bytes: Buffer } | undefined {
  if (typeof value !== 'string') return undefined;
  const found = /^data:(image\/[a-z+]+);base64,(.+)$/s.exec(value);
  return found === null ? undefined : { type: found[1] ?? '', bytes: Buffer.from(found[2] ?? '', 'base64') };
}
