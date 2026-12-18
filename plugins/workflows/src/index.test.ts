/**
 * BieberKit
 *
 * @file        plugins/workflows/src/index.test.ts
 * @description Tests of the routes of the workflows plugin on the three dialects: the list and its filters, a run with its history, retry, cancel, permissions and tenants (WF-06).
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

import * as z from 'zod/mini';
import { expect, it } from 'vitest';
import { defineModule } from '@bieberkit/core';
import { runAsTenant } from '@bieberkit/data/orm';
import { defineWorkflow, waitForTimer } from '@bieberkit/workflows';
import type { WorkflowEngine } from '@bieberkit/workflows';
import { createTestApp, describeDialects } from '@bieberkit/testing';
import type { Client, Reply, TestApp } from '@bieberkit/testing';
import plugin from './index.ts';

const RUNS = '/api/v1/workflows/runs';
const OTHER_TENANT = '01900000-0000-7000-8000-0000000000bb';
const NoInput = z.object({});
const HOUR = 3_600_000;

/** What a person with the call of the error would read: the status and the body of a reply. */
const seen = (reply: Reply): string => `it answered ${String(reply.status)} ${JSON.stringify(reply.body)}`;
const dataOf = (reply: Reply): Record<string, unknown> => Object(reply.body['data']);
const listOf = (reply: Reply): Record<string, unknown>[] => {
  const data = reply.body['data'];
  return Array.isArray(data) ? data : [];
};

let unlocked = false;

// One workflow that completes, one that waits, one that fails and cannot undo its first step until `unlocked`.
const quick = defineWorkflow({
  name: 'shop.quick',
  input: NoInput,
  steps: [{ name: 'only', run: () => 'secret-output' }],
});
const slow = defineWorkflow({
  name: 'shop.slow',
  input: z.object({ card: z.string() }),
  steps: [{ name: 'first', run: () => 1 }, waitForTimer({ name: 'pause', ms: HOUR })],
});
const broken = defineWorkflow({
  name: 'shop.broken',
  input: NoInput,
  steps: [
    {
      name: 'charge',
      attempts: 1,
      run: () => 'charged',
      compensate: () => {
        if (!unlocked) throw new Error('the bank refuses');
      },
    },
    {
      name: 'ship',
      attempts: 1,
      run: () => {
        throw new Error('no stock');
      },
    },
  ],
});
const shop = defineModule({ name: 'shop', workflows: [quick, slow, broken] });

/** Starts a run in a tenant and lets the jobs that it starts finish. */
async function begin(
  app: TestApp,
  start: (engine: WorkflowEngine) => Promise<{ readonly runId: string }>,
  tenant = app.tenant,
): Promise<string> {
  const { runId } = await runAsTenant(tenant, () => start(app.services.workflows));
  await app.queue.settle();
  return runId;
}

describeDialects('WF-06 the routes of the workflows plugin', ({ open }) => {
  async function boot(): Promise<{ app: TestApp; ops: Client; viewer: Client }> {
    unlocked = false;
    const app = await createTestApp({
      modules: [plugin.module, shop],
      open,
      roles: { viewer: ['workflows.read'], ops: ['workflows.read', 'workflows.manage'] },
    });
    return {
      app,
      ops: await app.actingAs(app.newUser(), ['ops']),
      viewer: await app.actingAs(app.newUser(), ['viewer']),
    };
  }

  it('WF-06 the list shows the runs of the tenant, newest first, and filters by status and by workflow', async () => {
    const { app, ops } = await boot();
    const done = await begin(app, (engine) => engine.start(quick, {}));
    const waiting = await begin(app, (engine) => engine.start(slow, { card: '4111' }));
    const failed = await begin(app, (engine) => engine.start(broken, {}));
    expect(listOf(await ops.get(RUNS)).map((run) => run['id'])).toEqual([failed, waiting, done]);
    expect(listOf(await ops.get(`${RUNS}?status=waiting`)).map((run) => run['id'])).toEqual([waiting]);
    expect(listOf(await ops.get(`${RUNS}?status=failed`)).map((run) => run['id'])).toEqual([failed]);
    expect(listOf(await ops.get(`${RUNS}?workflow=shop.quick`)).map((run) => run['id'])).toEqual([done]);
    expect((await ops.get(`${RUNS}?status=nonsense`)).status).toBe(400);
    await app.close();
  });

  it('WF-06 the list is read a page at a time', async () => {
    const { app, ops } = await boot();
    const ids = [
      await begin(app, (engine) => engine.start(quick, {})),
      await begin(app, (engine) => engine.start(quick, {})),
      await begin(app, (engine) => engine.start(quick, {})),
    ];
    const first = await ops.get(`${RUNS}?pageSize=2`);
    expect(listOf(first).map((run) => run['id'])).toEqual([ids[2], ids[1]]);
    const cursor = String(Object(first.body['meta'])['nextCursor']);
    const second = await ops.get(`${RUNS}?pageSize=2&cursor=${cursor}`);
    expect(listOf(second).map((run) => run['id'])).toEqual([ids[0]]);
    expect(Object(second.body['meta'])['nextCursor']).toBeNull();
    await app.close();
  });

  it('WF-06 a run shows its status, its step and the history of every try, and never the input or the outputs', async () => {
    const { app, ops } = await boot();
    const id = await begin(app, (engine) => engine.start(slow, { card: '4111-1111-1111-1111' }));
    const reply = await ops.get(`${RUNS}/${id}`);
    expect(seen(reply)).toMatch(/^it answered 200 /);
    expect(dataOf(reply)).toMatchObject({
      id,
      workflow: 'shop.slow',
      status: 'waiting',
      stepIndex: 1,
      waitEvent: null,
    });
    expect(dataOf(reply)['steps']).toMatchObject([{ step: 'first', phase: 'run', outcome: 'ok', attempt: 1 }]);
    expect(JSON.stringify(reply.body)).not.toContain('4111');
    expect(Object.keys(dataOf(reply))).not.toContain('input');
    expect(Object.keys(dataOf(reply))).not.toContain('outputs');
    await app.close();
  });

  it('WF-06 a run that does not exist, or that belongs to another tenant, is not found', async () => {
    const { app, ops } = await boot();
    const other = await begin(app, (engine) => engine.start(quick, {}), OTHER_TENANT);
    expect((await ops.get(`${RUNS}/${other}`)).status).toBe(404);
    expect((await ops.get(`${RUNS}/0190f6b2-7c4e-7000-8000-000000000000`)).body).toMatchObject({
      code: 'WORKFLOW_RUN_NOT_FOUND',
    });
    expect(listOf(await ops.get(RUNS))).toEqual([]);
    await app.close();
  });

  it('WF-06 retry puts a failed run back at the compensation that failed, and refuses a run that did not fail', async () => {
    const { app, ops } = await boot();
    const failed = await begin(app, (engine) => engine.start(broken, {}));
    expect(dataOf(await ops.get(`${RUNS}/${failed}`))['status']).toBe('failed');
    unlocked = true;
    const retried = await ops.post(`${RUNS}/${failed}/retry`, {});
    expect(seen(retried)).toMatch(/^it answered 200 /);
    await app.queue.settle();
    expect(dataOf(await ops.get(`${RUNS}/${failed}`))['status']).toBe('compensated');
    const again = await ops.post(`${RUNS}/${failed}/retry`, {});
    expect(again.status).toBe(409);
    expect(again.body).toMatchObject({ code: 'WORKFLOW_RUN_STATE' });
    await app.close();
  });

  it('WF-06 cancel ends a waiting run as cancelled, and refuses a run that has ended', async () => {
    const { app, ops } = await boot();
    const waiting = await begin(app, (engine) => engine.start(slow, { card: 'x' }));
    const cancelled = await ops.post(`${RUNS}/${waiting}/cancel`, {});
    expect(seen(cancelled)).toMatch(/^it answered 200 /);
    await app.queue.settle();
    expect(dataOf(await ops.get(`${RUNS}/${waiting}`))['status']).toBe('cancelled');
    expect((await ops.post(`${RUNS}/${waiting}/cancel`, {})).status).toBe(409);
    const done = await begin(app, (engine) => engine.start(quick, {}));
    expect((await ops.post(`${RUNS}/${done}/cancel`, {})).body).toMatchObject({
      code: 'WORKFLOW_RUN_STATE',
    });
    await app.close();
  });

  it('WF-06 reading needs workflows.read and changing needs workflows.manage', async () => {
    const { app, viewer, ops } = await boot();
    const waiting = await begin(app, (engine) => engine.start(slow, { card: 'x' }));
    expect((await viewer.get(RUNS)).status).toBe(200);
    expect((await viewer.get(`${RUNS}/${waiting}`)).status).toBe(200);
    expect((await viewer.post(`${RUNS}/${waiting}/cancel`, {})).status).toBe(403);
    expect((await viewer.post(`${RUNS}/${waiting}/retry`, {})).status).toBe(403);
    expect((await app.anonymous().get(RUNS)).status).toBe(401);
    const nobody = await app.actingAs(app.newUser(), []);
    expect((await nobody.get(RUNS)).status).toBe(403);
    expect(dataOf(await ops.get(`${RUNS}/${waiting}`))['status']).toBe('waiting');
    await app.close();
  });
});
