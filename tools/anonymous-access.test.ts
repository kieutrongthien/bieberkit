/**
 * BieberKit
 *
 * @file        tools/anonymous-access.test.ts
 * @description Tests that no route of the first-party plugins answers an anonymous caller unless it is on the list of routes that are public on purpose (AUTHZ-04, API-02, section 17).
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

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from '../packages/testing/src/index.ts';
import type { Client, Reply, TestApp } from '../packages/testing/src/index.ts';
import audit from '../plugins/audit-log/src/index.ts';
import categories from '../plugins/categories/src/index.ts';
import customFieldsPlugin from '../plugins/custom-fields/src/index.ts';
import media from '../plugins/media/src/index.ts';
import menus from '../plugins/menus/src/index.ts';
import notifications from '../plugins/notifications/src/index.ts';
import pages from '../plugins/pages/src/index.ts';
import privacy from '../plugins/privacy/src/index.ts';
import redirects from '../plugins/redirects/src/index.ts';
import roles from '../plugins/roles/src/index.ts';
import seo from '../plugins/seo/src/index.ts';
import settings from '../plugins/settings/src/index.ts';
import tags from '../plugins/tags/src/index.ts';
import theme from '../plugins/theme/src/index.ts';
import users from '../plugins/users/src/index.ts';
import webhooks from '../plugins/webhooks/src/index.ts';
import workflows from '../plugins/workflows/src/index.ts';

const NIL = '00000000-0000-0000-0000-000000000000';

/**
 * The routes that are public on purpose: a visitor of the site, or a person who has no session yet, may call them. A new route marked
 * `public: true` that is not here fails the second case until someone reads it and writes why it is open.
 */
const PUBLIC_ON_PURPOSE: Readonly<Record<string, string>> = {
  'GET /api/v1/settings/look': 'the look of the site, read before sign in (UI-23)',
  'GET /api/v1/settings/look/:name':
    'a picture of the look (logo, dark logo, favicon), shown on the sign-in page (UI-33)',
  'GET /api/v1/settings/public': 'the settings that the project marks public',
  'GET /api/v1/settings/site-policy': 'the policy of the site, shown on the sign in page',
  'GET /api/v1/site/layout': 'the layout of the public site (SITE-*)',
  'GET /api/v1/site/sitemap': 'the sitemap of the public site',
  'GET /api/v1/site/sitemap/:type': 'a part of the sitemap of the public site',
  'GET /api/v1/site/pages/:slug': 'a published page of the public site',
  'GET /api/v1/pages/sections/:slug': 'a published section of the public site',
  'GET /api/v1/pages/preview': 'a preview that the secret token of its link opens, and nothing else does',
  'GET /api/v1/redirects/lookup': 'the redirect of a path of the public site',
  'GET /api/v1/privacy/consent': 'the consent of the visitor, kept in a cookie (PDP-02)',
  'POST /api/v1/privacy/consent': 'a visitor gives or withdraws consent (PDP-02)',
};

/** What a route that is public so that its handler can decide must answer to a caller with no session: a valid request, and a refusal. */
const HANDLER_DECIDES: Readonly<Record<string, (anon: Client) => Promise<Reply>>> = {
  'GET /api/v1/users/me': (anon) => anon.get('/api/v1/users/me'),
  'PATCH /api/v1/users/me': (anon) => anon.patch('/api/v1/users/me', { name: 'x' }, 1),
  'GET /api/v1/documents/definitions': (anon) => anon.get('/api/v1/documents/definitions'),
  'GET /api/v1/transfers': (anon) => anon.get('/api/v1/transfers'),
  'GET /api/v1/transfers/:id': (anon) => anon.get(`/api/v1/transfers/${NIL}`),
  'DELETE /api/v1/transfers/:id': (anon) => anon.delete(`/api/v1/transfers/${NIL}`, 1),
  'GET /api/v1/transfers/definitions': (anon) => anon.get('/api/v1/transfers/definitions'),
  'GET /api/v1/transfers/definitions/:name/template': (anon) =>
    anon.get('/api/v1/transfers/definitions/users.people/template?format=csv'),
  'POST /api/v1/transfers/exports': (anon) =>
    anon.post('/api/v1/transfers/exports', { definition: 'users.people', format: 'csv' }),
  'POST /api/v1/transfers/imports': (anon) =>
    anon.post('/api/v1/transfers/imports', { definition: 'users.people', filename: 'people.csv', size: 10 }),
  'POST /api/v1/transfers/imports/:id/uploaded': (anon) => anon.post(`/api/v1/transfers/imports/${NIL}/uploaded`, {}),
  'POST /api/v1/transfers/imports/:id/check': (anon) =>
    anon.post(`/api/v1/transfers/imports/${NIL}/check`, { mapping: {}, policy: 'skip' }),
  'POST /api/v1/transfers/imports/:id/run': (anon) => anon.post(`/api/v1/transfers/imports/${NIL}/run`, {}),
};

let app: TestApp;
beforeAll(async () => {
  const plugins = [
    users,
    roles,
    settings,
    notifications,
    media,
    audit,
    categories,
    customFieldsPlugin,
    menus,
    pages,
    privacy,
    redirects,
    seo,
    tags,
    theme,
    webhooks,
    workflows,
  ];
  app = await createTestApp({ modules: plugins.map((plugin) => plugin.module), tenant: NIL });
});
afterAll(async () => {
  await app.close();
});

const urlOf = (url: string): string => url.replaceAll(/:[A-Za-z]+/g, NIL);

async function call(anon: Client, method: string, url: string): Promise<Reply> {
  const path = urlOf(url);
  if (method === 'GET') return anon.get(path);
  if (method === 'DELETE') return anon.delete(path, 1);
  if (method === 'POST') return anon.post(path, {});
  if (method === 'PUT') return anon.put(path, {});
  return anon.patch(path, {}, 1);
}

describe('AUTHZ-04 what a caller with no session may reach', () => {
  it('AUTHZ-04 a route with a permission answers 401 to a caller with no session', async () => {
    const anon = app.anonymous();
    const open: string[] = [];
    for (const route of app.server.routes()) {
      if (route.public === true) continue;
      const reply = await call(anon, route.method, route.url);
      if (reply.status !== 401) open.push(`${String(reply.status)} ${route.method} ${route.url}`);
    }
    expect(open).toEqual([]);
  });

  it('AUTHZ-04 a public route is public on purpose, or its handler refuses a caller with no session', async () => {
    const anon = app.anonymous();
    const unexplained: string[] = [];
    const routes = app.server.routes().filter((route) => route.public === true);
    for (const route of routes) {
      const name = `${route.method} ${route.url}`;
      if (PUBLIC_ON_PURPOSE[name] !== undefined) continue;
      const ask = HANDLER_DECIDES[name];
      if (ask === undefined) {
        unexplained.push(`${name}: not on the list of routes that are public on purpose`);
        continue;
      }
      const reply = await ask(anon);
      if (reply.status !== 401) unexplained.push(`${name}: answered ${String(reply.status)}, not 401`);
    }
    expect(unexplained).toEqual([]);
  });

  it('AUTHZ-04 the two lists name routes that exist, and no route is on both', () => {
    const served = new Set(app.server.routes().map((route) => `${route.method} ${route.url}`));
    const stale = [...Object.keys(PUBLIC_ON_PURPOSE), ...Object.keys(HANDLER_DECIDES)].filter(
      (name) => !served.has(name),
    );
    expect(stale).toEqual([]);
    expect(Object.keys(PUBLIC_ON_PURPOSE).filter((name) => HANDLER_DECIDES[name] !== undefined)).toEqual([]);
  });
});
