/**
 * BieberKit
 *
 * @file        registry/tests/approvals.test.ts
 * @description Tests of the module recipe server/approvals, run in a test app as a project would run it: the states, who may move them, and the totals of the dashboard (REG-01, MOD-06, MOD-07, API-15).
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

import { createTestApp } from '@bieberkit/testing';
import type { TestApp } from '@bieberkit/testing';
import { DEFAULT_TENANT } from '@bieberkit/data/orm';
import { describe, expect, it } from 'vitest';
import approvals from '../server/src/modules/approvals/module.ts';

const BASE = '/api/v1/approvals/requests';

type Person = Awaited<ReturnType<TestApp['actingAs']>>;

function app(): Promise<TestApp> {
  return createTestApp({
    modules: [approvals],
    tenant: DEFAULT_TENANT,
    roles: {
      asker: ['approvals.request.read', 'approvals.request.create'],
      boss: ['approvals.request.read', 'approvals.request.decide'],
      viewer: ['approvals.request.read'],
    },
  });
}

const dataOf = (body: unknown): Record<string, unknown> => Object(Object(body)['data']);

async function ask(person: Person, title: string): Promise<string> {
  const made = await person.post(BASE, { title });
  expect(made.status).toBe(201);
  return String(dataOf(made.body)['id']);
}

/** An action is sent with the version that the caller read, as `If-Match` (API-13). */
async function act(person: Person, id: string, action: string, payload: object = {}) {
  const row = dataOf((await person.get(`${BASE}/${id}`)).body);
  return person.post(`${BASE}/${id}/actions/${action}`, payload, { 'if-match': String(row['version']) });
}

describe('MOD-06 the module recipe server/approvals', () => {
  it('MOD-06 a request starts pending, and the person who decides approves it', async () => {
    const test = await app();
    try {
      const asker = await test.actingAs(test.newUser(), ['asker']);
      const boss = await test.actingAs(test.newUser(), ['boss']);
      const made = await asker.post(BASE, { title: 'Buy a laptop', subject: 'crm.Deal 8c1f' });
      expect(made.status).toBe(201);
      expect(dataOf(made.body)['status']).toBe('pending');
      const approved = await act(boss, String(dataOf(made.body)['id']), 'approve');
      expect(approved.status).toBe(200);
      expect(dataOf(approved.body)['status']).toBe('approved');
    } finally {
      await test.close();
    }
  });

  it('MOD-06 rejecting asks for a reason of at least 3 characters', async () => {
    const test = await app();
    try {
      const asker = await test.actingAs(test.newUser(), ['asker']);
      const boss = await test.actingAs(test.newUser(), ['boss']);
      const id = await ask(asker, 'Hire');
      expect((await act(boss, id, 'reject', { reason: 'no' })).status).toBe(422);
      const rejected = await act(boss, id, 'reject', { reason: 'Over the budget' });
      expect(rejected.status).toBe(200);
      expect(dataOf(rejected.body)['status']).toBe('rejected');
    } finally {
      await test.close();
    }
  });

  it('MOD-07 a request that was decided cannot be decided again, and the person who asked cannot decide', async () => {
    const test = await app();
    try {
      const asker = await test.actingAs(test.newUser(), ['asker']);
      const boss = await test.actingAs(test.newUser(), ['boss']);
      const id = await ask(asker, 'Travel');
      expect((await act(asker, id, 'approve')).status).toBe(403);
      expect((await act(boss, id, 'approve')).status).toBe(200);
      const again = await act(boss, id, 'reject', { reason: 'Too late' });
      expect(again.status).toBeGreaterThanOrEqual(400);
      expect(again.status).toBeLessThan(500);
      expect((await act(asker, id, 'withdraw')).status).toBeGreaterThanOrEqual(400);
      expect(dataOf((await asker.get(`${BASE}/${id}`)).body)['status']).toBe('approved');
    } finally {
      await test.close();
    }
  });

  it('MOD-06 the person who asked may withdraw a request that waits', async () => {
    const test = await app();
    try {
      const asker = await test.actingAs(test.newUser(), ['asker']);
      const id = await ask(asker, 'Withdrawn one');
      const withdrawn = await act(asker, id, 'withdraw');
      expect(withdrawn.status).toBe(200);
      expect(dataOf(withdrawn.body)['status']).toBe('withdrawn');
    } finally {
      await test.close();
    }
  });

  it('MOD-07 the state cannot be set by an update', async () => {
    const test = await app();
    try {
      const asker = await test.actingAs(test.newUser(), ['asker']);
      const id = await ask(asker, 'Sneaky');
      const row = dataOf((await asker.get(`${BASE}/${id}`)).body);
      const patched = await asker.patch(`${BASE}/${id}`, { status: 'approved' }, Number(row['version']));
      expect(patched.status).toBeGreaterThanOrEqual(400);
      expect(dataOf((await asker.get(`${BASE}/${id}`)).body)['status']).toBe('pending');
    } finally {
      await test.close();
    }
  });

  it('API-15 gives the totals by status that the dashboard block reads', async () => {
    const test = await app();
    try {
      const asker = await test.actingAs(test.newUser(), ['asker']);
      const viewer = await test.actingAs(test.newUser(), ['viewer']);
      await ask(asker, 'One');
      await ask(asker, 'Two');
      const totals = await viewer.get(`${BASE}/aggregate?groupBy=status&count=true`);
      expect(totals.status).toBe(200);
      expect(Object(totals.body)['data']).toEqual([{ group: { status: 'pending' }, count: 2 }]);
      expect((await viewer.post(BASE, { title: 'Three' })).status).toBe(403);
    } finally {
      await test.close();
    }
  });
});
