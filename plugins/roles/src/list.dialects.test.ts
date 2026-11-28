/**
 * BieberKit
 *
 * @file        plugins/roles/src/list.dialects.test.ts
 * @description Tests of the list of roles: each role says how many hold it, counted in its own tenant (UI-28, ROL-01).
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

import { expect, it } from 'vitest';
import { assignRole, AuthUser, createRole } from '@bieberkit/auth';
import { uuid7 } from '@bieberkit/data';
import { runInUnitOfWork } from '@bieberkit/data/orm';
import { createTestApp, describeDialects } from '@bieberkit/testing';
import type { TestApp } from '@bieberkit/testing';
import plugin from './index.ts';

const TENANT = '01900000-0000-7000-8000-0000000000aa';
const OTHER = '01900000-0000-7000-8000-0000000000bb';

/** An account as the database holds it, so that a role can be given to it. */
async function account(app: TestApp): Promise<string> {
  const id = uuid7();
  await runInUnitOfWork(app.db, async (em) => {
    const now = new Date();
    em.create(AuthUser, {
      id,
      email: `${id}@example.test`,
      name: 'Person',
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    await em.flush();
  });
  return id;
}

describeDialects('UI-28 the list of roles', ({ open }) => {
  it('ROL-01 says of each role how many hold it, and nothing of another tenant', async () => {
    const app = await createTestApp({
      open,
      modules: [plugin.module],
      tenant: TENANT,
      roles: { manager: ['roles.read'] },
    });
    const admin = await app.actingAs(app.newUser(), ['manager']);
    const two = await createRole(app.db, { tenantId: TENANT, name: 'a two', permissions: ['roles.read'] });
    const one = await createRole(app.db, { tenantId: TENANT, name: 'b one', permissions: [] });
    const nobody = await createRole(app.db, { tenantId: TENANT, name: 'c nobody', permissions: [] });
    const foreign = await createRole(app.db, { tenantId: OTHER, name: 'a two', permissions: [] });
    const [first, second] = [await account(app), await account(app)];
    for (const [userId, roleId, tenantId] of [
      [first, two, TENANT],
      [second, two, TENANT],
      [first, one, TENANT],
      [first, foreign, OTHER],
    ] as const)
      await assignRole(app.db, { userId, roleId, tenantId });
    const listed = await admin.get('/api/v1/roles/roles');
    const rows: { id: string; memberCount: number; permissions: string[] }[] = Array.isArray(listed.body['data'])
      ? listed.body['data']
      : [];
    // The list also has the role of the caller, which the test app makes.
    const counts = Object.fromEntries(rows.map((row) => [row.id, row.memberCount]));
    expect(counts).toMatchObject({ [two]: 2, [one]: 1, [nobody]: 0 });
    expect(Object.keys(counts)).not.toContain(foreign);
    expect(rows.find((row) => row.id === two)?.permissions).toEqual(['roles.read']);
    await app.close();
  });
});
