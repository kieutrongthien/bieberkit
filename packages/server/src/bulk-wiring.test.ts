/**
 * BieberKit
 *
 * @file        packages/server/src/bulk-wiring.test.ts
 * @description Tests that a booted server runs a bulk call above 100 rows as a queued job, and answers for the job (API-14).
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

import { symlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { boot } from './boot.ts';
import type { Running } from './boot.ts';
import { makeProject, testEnv } from './testing/project.ts';
import type { Fixture } from './testing/project.ts';

const PACKAGES = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const fixtures: Fixture[] = [];
const running: Running[] = [];
afterEach(async () => {
  for (const one of running.splice(0)) await one.stop();
  for (const fixture of fixtures.splice(0)) fixture.cleanup();
});

/** An entity with a bulk route, and a route of the test that gives the caller the permissions of it. */
const ITEMS = `import { defineModule, requestContext } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';
import { assignRole, createRole } from '@bieberkit/auth';

const Item = defineEntity({
  name: 'stock.Item',
  table: 'stock_items',
  fields: { id: f.id(), name: f.string({ min: 1, max: 50 }) },
  permissions: { read: 'stock.item.read', update: 'stock.item.update', delete: 'stock.item.delete' },
  api: { list: true, update: true, delete: true },
});

const grant = {
  method: 'GET',
  url: '/api/v1/stock/grant',
  public: true,
  schema: { response: { 200: { type: 'object', additionalProperties: true } } },
  // Outside the context of the request, as a seeder does: in it nobody gives a permission that they do not hold.
  handler: async ({ principal, services }) => {
    await requestContext.run({ requestId: 'grant' }, async () => {
      const roleId = await createRole(services.database, {
        name: 'stock',
        permissions: ['stock.item.read', 'stock.item.update', 'stock.item.delete'],
      });
      await assignRole(services.database, { roleId, userId: principal.id });
    });
    return { granted: true };
  },
};

export default defineModule({ name: 'stock', entities: [Item], routes: [grant] });
`;

describe('API-14 a bulk call above 100 rows on a booted server', () => {
  it('API-14 is taken as a job, whose state its owner reads', async () => {
    const fixture = makeProject({ 'apps/server/src/modules/stock/module.ts': ITEMS });
    fixtures.push(fixture);
    symlinkSync(join(PACKAGES, 'auth'), join(fixture.root, 'node_modules/@bieberkit/auth'), 'dir');
    const env = await testEnv(fixture.root);
    const one = await boot({ role: 'dev', cwd: fixture.root, env });
    running.push(one);
    const base = `http://127.0.0.1:${String(one.port)}`;
    const headers = {
      'content-type': 'application/json',
      origin: env['APP_URL'] ?? base,
      'sec-fetch-site': 'same-origin',
    };
    const body = JSON.stringify({ email: 'ann@example.com', password: 'correct horse battery staple', name: 'Ann' });
    expect((await fetch(`${base}/api/auth/sign-up/email`, { method: 'POST', headers, body })).status).toBe(200);
    const inn = await fetch(`${base}/api/auth/sign-in/email`, { method: 'POST', headers, body });
    const cookie =
      inn.headers
        .getSetCookie()
        .find((line) => line.startsWith('__Host-bk_session='))
        ?.split(';')[0] ?? '';
    const signed = { ...headers, cookie };
    const granted = await fetch(`${base}/api/v1/stock/grant`, { headers: signed });
    expect([granted.status, await granted.text()]).toEqual([200, '{"granted":true}']);

    // 101 rows that are not there: each is answered as not found, which needs no data.
    const items = Array.from({ length: 101 }, (_, index) => ({
      id: `01900000-0000-7000-8000-${String(index).padStart(12, '0')}`,
      version: 1,
    }));
    const queued = await fetch(`${base}/api/v1/stock/items/bulk`, {
      method: 'POST',
      headers: signed,
      body: JSON.stringify({ operation: 'delete', items }),
    });
    const answer: unknown = await queued.json();
    expect([queued.status, answer]).toEqual([202, { data: { jobId: expect.any(String), status: 'queued' } }]);
    const location = String(queued.headers.get('location'));
    expect(location).toMatch(/^\/api\/v1\/_jobs\//);
    await expect
      .poll(async () => Object(await (await fetch(`${base}${location}`, { headers: signed })).json())?.data?.status)
      .toBe('done');
    expect((await fetch(`${base}${location}`)).status).toBe(401);
  }, 60_000);
});
