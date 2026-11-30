/**
 * BieberKit
 *
 * @file        packages/server/src/site.test.ts
 * @description Tests of the site on a booted process: composition from the fragments of the modules, and a publish that purges the cache and tells the CDN (API-10, COMP-03, SEO-07).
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

import { createHash, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { AuthRateLimit } from '@bieberkit/auth';
import { runInUnitOfWork } from '@bieberkit/data/orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { boot } from './boot.ts';
import type { Running } from './boot.ts';
import { freePort, makeProject, testEnv } from './testing/project.ts';
import type { Fixture } from './testing/project.ts';

const fixtures: Fixture[] = [];
const running: Running[] = [];
const listeners: Server[] = [];
afterEach(async () => {
  for (const one of running.splice(0)) await one.stop();
  for (const listener of listeners.splice(0)) listener.close();
  for (const fixture of fixtures.splice(0)) fixture.cleanup();
});

/** A module whose menu counts its loads, and a public route that publishes, which purges the tag of the menu. */
const MENUS = `import { defineModule } from '@bieberkit/core';
import { runInTransaction } from '@bieberkit/data/orm';
import { defineFragment, purgeSite } from '@bieberkit/http';

let loads = 0;
const menu = defineFragment({
  name: 'menus.main',
  on: 'layout',
  tags: () => ['menu'],
  load: async () => ({ version: (loads += 1) }),
});

const publish = {
  method: 'GET',
  url: '/api/v1/menus/publish',
  public: true,
  schema: { response: { 200: { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'] } } },
  handler: async (ctx) => {
    await runInTransaction(ctx.services.database, async (em) => purgeSite(em, ['menu']));
    return { ok: true };
  },
};

export default defineModule({ name: 'menus', fragments: [menu], routes: [publish] });
`;

async function webhook(): Promise<{ url: string; received: string[] }> {
  const received: string[] = [];
  const listener = createServer((request, reply) => {
    let body = '';
    request.on('data', (chunk) => (body += String(chunk)));
    request.on('end', () => {
      received.push(body);
      reply.writeHead(204).end();
    });
  });
  const port = await freePort();
  await new Promise<void>((resolve) => listener.listen(port, '127.0.0.1', resolve));
  listeners.push(listener);
  return { url: `http://127.0.0.1:${String(port)}/purge`, received };
}

describe('API-10 the site of a booted project', () => {
  it('API-12 limits site requests by the verified visitor address using the shared counters', async () => {
    const fixture = makeProject({ 'apps/server/src/modules/menus/module.ts': MENUS });
    fixtures.push(fixture);
    const token = 's'.repeat(40);
    const env = await testEnv(fixture.root, { SITE_URL: 'https://public.example', SITE_SERVICE_TOKEN: token });
    const one = await boot({ role: 'dev', cwd: fixture.root, env });
    running.push(one);
    const visitor = '198.51.100.20';
    await runInUnitOfWork(one.database, async (em) => {
      const key = createHash('sha256').update(visitor).digest('hex');
      em.create(AuthRateLimit, { id: randomUUID(), key: 'site:ip:' + key, count: 1200, lastRequest: Date.now() });
      await em.flush();
    });
    const get = (forwardedToken: string): Promise<Response> =>
      fetch(`http://127.0.0.1:${String(one.port)}/api/v1/site/layout`, {
        headers: { 'x-bk-site-token': forwardedToken, 'x-bk-visitor-ip': visitor },
      });
    const limited = await get(token);
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
    expect((await get('wrong')).status).toBe(200);
  });

  it('SEO-05 the publish job rebuilds the sitemap before purging the CDN', async () => {
    const cdn = await webhook();
    const fixture = makeProject({
      'apps/server/src/modules/menus/module.ts': MENUS.replace(
        'export default defineModule',
        `let sitemapLoads = 0;
const sitemap = defineFragment({
  name: 'pages.sitemap',
  on: 'sitemap',
  tags: () => [],
  load: async () => [{ path: '/en/page-' + String(++sitemapLoads), lastmod: '2026-11-30' }],
});
export default defineModule`,
      )
        .replace('fragments: [menu]', 'fragments: [menu, sitemap]')
        .replace(
          'routes: [publish]',
          `routes: [publish, {
          method: 'GET',
          url: '/api/v1/menus/sitemap-loads',
          public: true,
          schema: { response: { 200: { type: 'integer' } } },
          handler: () => sitemapLoads,
        }]`,
        ),
    });
    fixtures.push(fixture);
    const env = await testEnv(fixture.root, {
      CDN_PURGE: 'webhook',
      CDN_PURGE_URL: cdn.url,
      SITE_REVALIDATE_SECRET: 'r'.repeat(32),
    });
    const one = await boot({ role: 'dev', cwd: fixture.root, env });
    running.push(one);
    const get = async (path: string): Promise<unknown> =>
      (await fetch(`http://127.0.0.1:${String(one.port)}${path}`)).json();
    const listing = '/api/v1/site/sitemap/pages';
    expect(await get(listing)).toEqual({ data: [{ path: '/en/page-1', lastmod: '2026-11-30' }] });
    await get('/api/v1/menus/publish');
    await vi.waitFor(() => expect(cdn.received).toEqual([JSON.stringify({ tags: ['menu', 'site:sitemap'] })]), {
      timeout: 15_000,
    });
    expect(await get('/api/v1/menus/sitemap-loads')).toBe(2);
    expect(await get(listing)).toEqual({ data: [{ path: '/en/page-2', lastmod: '2026-11-30' }] });
  }, 30_000);

  it('COMP-03 SEO-07 serves the layout from the cache until a publish purges it, then tells the webhook', async () => {
    const cdn = await webhook();
    const fixture = makeProject({ 'apps/server/src/modules/menus/module.ts': MENUS });
    fixtures.push(fixture);
    const env = await testEnv(fixture.root, {
      CDN_PURGE: 'webhook',
      CDN_PURGE_URL: cdn.url,
      SITE_REVALIDATE_SECRET: 'r'.repeat(32),
    });
    const one = await boot({ role: 'dev', cwd: fixture.root, env });
    running.push(one);
    const get = async (path: string): Promise<unknown> =>
      (await fetch(`http://127.0.0.1:${String(one.port)}${path}`)).json();
    const layout = (): Promise<unknown> => get('/api/v1/site/layout');
    expect(await layout()).toEqual({ data: { 'menus.main': { version: 1 } } });
    expect(await layout()).toEqual({ data: { 'menus.main': { version: 1 } } });
    await get('/api/v1/menus/publish');
    await vi.waitFor(() => expect(cdn.received).toEqual([JSON.stringify({ tags: ['menu'] })]), { timeout: 15_000 });
    expect(await layout()).toEqual({ data: { 'menus.main': { version: 2 } } });
  }, 30_000);

  it('API-10 a project with no fragment has no composition route', async () => {
    const fixture = makeProject();
    fixtures.push(fixture);
    const env = await testEnv(fixture.root);
    const one = await boot({ role: 'dev', cwd: fixture.root, env });
    running.push(one);
    expect((await fetch(`http://127.0.0.1:${String(one.port)}/api/v1/site/layout`)).status).toBe(404);
  });
});
