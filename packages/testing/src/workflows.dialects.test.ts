/**
 * BieberKit
 *
 * @file        packages/testing/src/workflows.dialects.test.ts
 * @description Tests of the workflow engine on the three dialects: state kept after each step, retry, compensation, cancel, waits for a timer or an event, and tenants (WF-02 to WF-05).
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
import { expect, it, vi } from 'vitest';
import { defineModule, requestContext } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';
import {
  DEFAULT_TENANT,
  emitEvent,
  entityEventName,
  entityOfSchema,
  runAsTenant,
  runInTransaction,
  setDefaultTenant,
  transition,
} from '@bieberkit/data/orm';
import {
  createWorkflowEngine,
  defineWorkflow,
  waitForEvent,
  waitForTimer,
  waitForTransition,
} from '@bieberkit/workflows';
import type { WorkflowDef, WorkflowEngine, WorkflowRun } from '@bieberkit/workflows';
import { createTestApp, describeDialects } from './index.ts';
import type { TestApp } from './index.ts';

const Order = defineEntity({
  name: 'shop.Order',
  table: 'shop_orders',
  tenant: true,
  fields: {
    id: f.id(),
    title: f.string({ max: 50 }),
    status: f.state({
      initial: 'draft',
      transitions: {
        submit: { from: ['draft'], to: 'submitted', permission: 'shop.order.submit' },
        approve: { from: ['submitted'], to: 'approved', permission: 'shop.order.approve' },
      },
    }),
  },
});

const APPROVED = entityEventName('shop.Order', 'approve');
const OTHER_TENANT = '01900000-0000-7000-8000-0000000000bb';
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const TERMINAL = new Set(['completed', 'compensated', 'failed', 'cancelled']);

/** What the steps of one test did, in order, so that a test reads the order and the count of runs and compensations. */
const calls: string[] = [];
const note = (text: string) => (): void => {
  calls.push(text);
};

/** A step that records its run and its compensation, and gives its own name as the output. */
const stepOf = (name: string, extra: Record<string, unknown> = {}) => ({
  name,
  run: (): string => {
    calls.push(`run:${name}`);
    return name;
  },
  compensate: note(`undo:${name}`),
  ...extra,
});

const InputOf = z.object({ orderId: z.string() });
const InvoiceInput = z.object({ invoice: z.string() });
const NoInput = z.object({});

const inTenant = <T>(app: TestApp, fn: () => Promise<T>): Promise<T> => runAsTenant(app.tenant, fn);

const wf = (app: TestApp): WorkflowEngine => app.services.workflows;

/** Starts a run and lets the jobs run to the point where it ends, waits, or has to wait for a time. */
async function start<Input>(app: TestApp, workflow: WorkflowDef<Input>, input: Input): Promise<string> {
  const { runId } = await inTenant(app, () => wf(app).start(workflow, input));
  await app.queue.settle();
  return runId;
}

const get = (app: TestApp, runId: string): Promise<WorkflowRun> => inTenant(app, () => wf(app).get(runId));

/** Moves the clock to `now` for the sweep, and lets the jobs it starts run. */
async function sweep(app: TestApp, now: number): Promise<void> {
  await wf(app).sweep({ now });
  await app.queue.settle();
}

/** Sweeps with a far-away clock until the run ends or stops changing, which is a wait for an event. */
async function drive(app: TestApp, runId: string): Promise<WorkflowRun> {
  let run = await get(app, runId);
  for (let turn = 0; turn < 40 && !TERMINAL.has(run.status); turn += 1) {
    await sweep(app, Date.now() + 30 * DAY);
    const next = await get(app, runId);
    if (next.status === run.status && next.stepIndex === run.stepIndex && next.attempt === run.attempt) return next;
    run = next;
  }
  return run;
}

const phases = (run: WorkflowRun): string[] => run.steps.map((one) => `${one.phase}:${one.step}:${one.outcome}`);

async function move(app: TestApp, orderId: string, name: 'submit' | 'approve'): Promise<void> {
  const schema = app.schemas.find((candidate) => entityOfSchema(candidate).name === 'shop.Order');
  if (schema === undefined) throw new Error('No Order schema.');
  await inTenant(app, () =>
    runInTransaction(app.db, async (em) => {
      const row = await em.findOneOrFail(schema, { id: orderId });
      await transition(em, schema, row, name);
      await em.flush();
    }),
  );
}

async function orderOf(app: TestApp): Promise<string> {
  return String((await app.factory(Order).create())['id']);
}

/** A workflow of one step, which keeps the tenant of its request and that of its context. */
function whereAmI(seen: unknown[]) {
  return defineWorkflow({
    name: 'shop.where',
    input: NoInput,
    steps: [
      {
        name: 'look',
        run: (context) => {
          seen.push({ request: requestContext.get()?.tenantId, context: context.tenantId });
          return null;
        },
      },
    ],
  });
}

describeDialects('WF-02 to WF-05 the workflow engine', ({ open }) => {
  async function boot(...workflows: WorkflowDef<never>[]): Promise<TestApp> {
    calls.length = 0;
    return createTestApp({ modules: [defineModule({ name: 'shop', entities: [Order], workflows })], open });
  }

  // ---- WF-02: the state is saved after each step

  it('WF-02 the steps run in order, a step reads the output of the earlier ones, and the run is completed with its history', async () => {
    const seen: unknown[] = [];
    const flow = defineWorkflow({
      name: 'shop.fulfil',
      input: InputOf,
      steps: [
        stepOf('reserve'),
        {
          name: 'ship',
          run: (ctx) => {
            seen.push(ctx.outputs['reserve'], ctx.input.orderId, ctx.runId, ctx.idempotencyKey);
            return 'shipped';
          },
        },
      ],
    });
    const app = await boot(flow);
    const runId = await start(app, flow, { orderId: 'o-1' });
    const run = await get(app, runId);
    expect(run).toMatchObject({
      status: 'completed',
      workflow: 'shop.fulfil',
      outputs: { reserve: 'reserve', ship: 'shipped' },
    });
    expect(seen).toEqual(['reserve', 'o-1', runId, `${runId}:ship`]);
    expect(phases(run)).toEqual(['run:reserve:ok', 'run:ship:ok']);
    await app.close();
  });

  it('WF-02 an input that the workflow does not declare is refused, and so is a workflow that no module contributed', async () => {
    const flow = defineWorkflow({ name: 'shop.checked', input: InputOf, steps: [stepOf('a')] });
    const stranger = defineWorkflow({ name: 'shop.stranger', input: NoInput, steps: [stepOf('a')] });
    const app = await boot(flow);
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion, typescript/no-unnecessary-type-assertion
    await expect(inTenant(app, () => wf(app).start(flow, { orderId: 7 } as never))).rejects.toMatchObject({
      code: 'WORKFLOW_INPUT_INVALID',
      status: 400,
    });
    await expect(inTenant(app, () => wf(app).start(stranger, {}))).rejects.toMatchObject({
      code: 'WORKFLOW_UNKNOWN',
      status: 404,
    });
    expect(calls).toEqual([]);
    await app.close();
  });

  it('WF-02 a crash after step 2 resumes at step 3 on a new engine, and the finished steps do not run again', async () => {
    const flow = defineWorkflow({
      name: 'shop.crashy',
      input: NoInput,
      steps: [stepOf('a'), stepOf('b'), stepOf('c')],
    });
    const app = await boot(flow);
    // The first engine loses the job that would run step 3: its process died between the save of step 2 and that job.
    let dispatched = 0;
    const first = createWorkflowEngine({
      db: app.db,
      workflows: [flow],
      logger: app.logger,
      dispatch: async (runId) => {
        dispatched += 1;
        if (dispatched <= 2) await first.advance(runId);
      },
    });
    const { runId } = await inTenant(app, () => first.start(flow, {}));
    expect(calls).toEqual(['run:a', 'run:b']);
    expect((await get(app, runId)).status).toBe('running');
    // A second engine over the same database, as a restarted process is, finds the run by its sweep.
    const second = createWorkflowEngine({
      db: app.db,
      workflows: [flow],
      logger: app.logger,
      dispatch: async (id) => {
        await second.advance(id);
      },
    });
    await second.sweep({ now: Date.now() + DAY });
    expect(calls).toEqual(['run:a', 'run:b', 'run:c']);
    expect((await get(app, runId)).status).toBe('completed');
    await app.close();
  });

  it('WF-02 two workers that meet on one run run each step once, and the run completes once', async () => {
    // A step that takes a moment, so that the two turns overlap.
    const slow = (name: string) =>
      stepOf(name, {
        run: async (): Promise<string> => {
          await new Promise((resolve) => setTimeout(resolve, 20));
          calls.push(`run:${name}`);
          return name;
        },
      });
    const flow = defineWorkflow({
      name: 'shop.raced',
      input: NoInput,
      steps: [slow('a'), slow('b'), slow('c')],
    });
    const app = await boot(flow);
    const engine = createWorkflowEngine({
      db: app.db,
      workflows: [flow],
      logger: app.logger,
      dispatch: async () => {},
    });
    const { runId } = await inTenant(app, () => engine.start(flow, {}));
    await Promise.all([inTenant(app, () => engine.advance(runId)), inTenant(app, () => engine.advance(runId))]);
    while (!TERMINAL.has((await get(app, runId)).status)) await inTenant(app, () => engine.advance(runId));
    const run = await get(app, runId);
    expect(run.status).toBe('completed');
    // The worker that claims a step runs it, and the other one leaves it (the lease), so no step runs twice.
    expect(calls).toEqual(['run:a', 'run:b', 'run:c']);
    expect(phases(run)).toEqual(['run:a:ok', 'run:b:ok', 'run:c:ok']);
    await app.close();
  });

  it('WF-02 a step that a worker holds is not run by another, and runs again once its lease has passed', async () => {
    let entered = 0;
    const gate = Promise.withResolvers<void>();
    const flow = defineWorkflow({
      name: 'shop.leased',
      input: NoInput,
      steps: [
        {
          name: 'a',
          timeoutMs: 60_000,
          run: async (): Promise<string> => {
            entered += 1;
            // The first worker never comes back until the end of the test, as one that died would not.
            if (entered === 1) await gate.promise;
            return 'a';
          },
        },
      ],
    });
    const app = await boot(flow);
    const logger = app.logger;
    const engine = createWorkflowEngine({ db: app.db, workflows: [flow], logger, dispatch: async () => {} });
    const { runId } = await inTenant(app, () => engine.start(flow, {}));
    const first = inTenant(app, () => engine.advance(runId));
    await vi.waitFor(() => expect(entered).toBe(1));
    // Another worker meets the lease, so it does nothing, and the sweep of a minute later finds nothing due.
    await inTenant(app, () => engine.advance(runId));
    await engine.sweep({ now: Date.now() + 60_000 });
    expect(entered).toBe(1);
    // The lease is the time of a try and a margin. After it the worker is taken for dead, and the step runs again.
    const later: WorkflowEngine = createWorkflowEngine({
      db: app.db,
      workflows: [flow],
      logger,
      dispatch: (id) => later.advance(id),
    });
    await later.sweep({ now: Date.now() + 5 * 60_000 });
    expect(entered).toBe(2);
    expect((await get(app, runId)).status).toBe('completed');
    // The first worker ends at last. Its result is not saved over the run that moved on.
    gate.resolve();
    await first;
    const run = await get(app, runId);
    expect(run.status).toBe('completed');
    expect(phases(run)).toEqual(['run:a:ok']);
    await app.close();
  });

  it('WF-03 a try that takes longer than the time of its step fails as a try, is told to stop, and is tried again', async () => {
    const signals: AbortSignal[] = [];
    const flow = defineWorkflow({
      name: 'shop.hung',
      input: NoInput,
      steps: [
        {
          name: 'a',
          timeoutMs: 40,
          attempts: 2,
          backoffMs: () => 1,
          run: (context): Promise<never> => {
            signals.push(context.signal);
            return new Promise<never>(() => undefined);
          },
        },
      ],
    });
    const app = await boot(flow);
    const runId = await start(app, flow, {});
    const run = await drive(app, runId);
    expect(run.status).toBe('compensated');
    expect(signals).toHaveLength(2);
    expect(signals.every((signal) => signal.aborted)).toBe(true);
    expect(phases(run)).toEqual(['run:a:error', 'run:a:error']);
    expect(run.steps.map((one) => one.error)).toEqual([
      expect.stringContaining('timed out'),
      expect.stringContaining('timed out'),
    ]);
    await app.close();
  });

  it('WF-03 a step that ends in time has a signal that is not aborted', async () => {
    const seen: boolean[] = [];
    const flow = defineWorkflow({
      name: 'shop.prompt',
      input: NoInput,
      steps: [
        {
          name: 'a',
          timeoutMs: 5000,
          run: (context): string => {
            seen.push(context.signal.aborted);
            return 'a';
          },
        },
      ],
    });
    const app = await boot(flow);
    const run = await drive(app, await start(app, flow, {}));
    expect(run.status).toBe('completed');
    expect(seen).toEqual([false]);
    await app.close();
  });

  // ---- WF-03: retry, compensation, cancel

  it('WF-03 a step that fails is retried after its backoff and not before, and the history keeps each attempt', async () => {
    let failures = 2;
    const flow = defineWorkflow({
      name: 'shop.flaky',
      input: NoInput,
      steps: [
        stepOf('a'),
        {
          name: 'b',
          attempts: 3,
          backoffMs: () => 1000,
          run: () => {
            calls.push('run:b');
            if (failures > 0) {
              failures -= 1;
              throw new Error('the mail server is down');
            }
            return 'sent';
          },
        },
      ],
    });
    const app = await boot(flow);
    const runId = await start(app, flow, {});
    let run = await get(app, runId);
    expect(run).toMatchObject({ status: 'running', attempt: 1 });
    expect(run.wakeAt).not.toBeNull();
    await sweep(app, Date.now());
    expect(calls.filter((call) => call === 'run:b')).toHaveLength(1);
    await sweep(app, Date.now() + 5000);
    run = await get(app, runId);
    expect(calls.filter((call) => call === 'run:b')).toHaveLength(2);
    expect(run.attempt).toBe(2);
    await sweep(app, Date.now() + 10_000);
    run = await get(app, runId);
    expect(run.status).toBe('completed');
    expect(phases(run)).toEqual(['run:a:ok', 'run:b:error', 'run:b:error', 'run:b:ok']);
    expect(run.steps[1]?.error).toContain('the mail server is down');
    await app.close();
  });

  it('WF-03 a step that fails on its last attempt runs the compensations of the finished steps in reverse, and the run is compensated', async () => {
    const flow = defineWorkflow({
      name: 'shop.undone',
      input: NoInput,
      steps: [
        stepOf('a'),
        stepOf('b'),
        {
          name: 'c',
          attempts: 1,
          run: () => {
            calls.push('run:c');
            throw new Error('no stock');
          },
          compensate: note('undo:c'),
        },
      ],
    });
    const app = await boot(flow);
    const runId = await start(app, flow, {});
    const run = await drive(app, runId);
    expect(run).toMatchObject({ status: 'compensated' });
    expect(run.error).toContain('no stock');
    // The step that failed has nothing to undo, and a step with no compensation is skipped.
    expect(calls).toEqual(['run:a', 'run:b', 'run:c', 'undo:b', 'undo:a']);
    expect(phases(run)).toEqual(['run:a:ok', 'run:b:ok', 'run:c:error', 'compensate:b:ok', 'compensate:a:ok']);
    await app.close();
  });

  it('WF-03 a compensation that fails for good ends the run as failed, and stops there for a person to look at', async () => {
    const flow = defineWorkflow({
      name: 'shop.stuck',
      input: NoInput,
      steps: [
        stepOf('a'),
        {
          ...stepOf('b'),
          compensate: () => {
            calls.push('undo:b');
            throw new Error('the bank refuses');
          },
          attempts: 2,
          backoffMs: () => 1,
        },
        {
          name: 'c',
          attempts: 1,
          run: () => {
            throw new Error('no stock');
          },
        },
      ],
    });
    const app = await boot(flow);
    const runId = await start(app, flow, {});
    const run = await drive(app, runId);
    expect(run.status).toBe('failed');
    expect(run.error).toContain('the bank refuses');
    // The compensation of b was tried by its attempts, and a is left for the person who retries.
    expect(calls.filter((call) => call === 'undo:b')).toHaveLength(2);
    expect(calls).not.toContain('undo:a');
    await app.close();
  });

  it('WF-03 retry puts a failed run back at the compensation that failed, and it ends compensated when that works', async () => {
    let unlocked = false;
    const flow = defineWorkflow({
      name: 'shop.mended',
      input: NoInput,
      steps: [
        {
          ...stepOf('a'),
          attempts: 1,
          compensate: () => {
            calls.push('undo:a');
            if (!unlocked) throw new Error('locked');
          },
        },
        {
          name: 'b',
          attempts: 1,
          run: () => {
            throw new Error('no stock');
          },
        },
      ],
    });
    const app = await boot(flow);
    const runId = await start(app, flow, {});
    expect((await drive(app, runId)).status).toBe('failed');
    unlocked = true;
    await inTenant(app, () => wf(app).retry(runId));
    await app.queue.settle();
    expect((await drive(app, runId)).status).toBe('compensated');
    // Only a failed run may be retried.
    await expect(inTenant(app, () => wf(app).retry(runId))).rejects.toMatchObject({
      code: 'WORKFLOW_RUN_STATE',
      status: 409,
    });
    await app.close();
  });

  it('WF-03 cancel of a waiting run runs the compensations and ends cancelled, and a run that ended cannot be cancelled', async () => {
    const flow = defineWorkflow({
      name: 'shop.cancelled',
      input: NoInput,
      steps: [stepOf('a'), stepOf('b'), waitForTimer({ name: 'pause', ms: HOUR }), stepOf('c')],
    });
    const app = await boot(flow);
    const runId = await start(app, flow, {});
    expect((await get(app, runId)).status).toBe('waiting');
    await inTenant(app, () => wf(app).cancel(runId));
    await app.queue.settle();
    const run = await drive(app, runId);
    expect(run.status).toBe('cancelled');
    expect(calls).toEqual(['run:a', 'run:b', 'undo:b', 'undo:a']);
    await expect(inTenant(app, () => wf(app).cancel(runId))).rejects.toMatchObject({ code: 'WORKFLOW_RUN_STATE' });
    await expect(inTenant(app, () => wf(app).cancel('0190f6b2-7c4e-7000-8000-000000000000'))).rejects.toMatchObject({
      code: 'WORKFLOW_RUN_NOT_FOUND',
      status: 404,
    });
    await app.close();
  });

  it('WF-03 a cancel that arrives while a step runs waits for that step, and the step is undone with the ones before it', async () => {
    const { promise: gate, resolve: release } = Promise.withResolvers<void>();
    const flow = defineWorkflow({
      name: 'shop.midway',
      input: NoInput,
      steps: [
        stepOf('a'),
        {
          name: 'b',
          run: async () => {
            calls.push('run:b');
            await gate;
            return 'b';
          },
          compensate: note('undo:b'),
        },
        stepOf('c'),
      ],
    });
    const app = await boot(flow);
    const engine = createWorkflowEngine({
      db: app.db,
      workflows: [flow],
      logger: app.logger,
      dispatch: async () => {},
    });
    const { runId } = await inTenant(app, () => engine.start(flow, {}));
    await inTenant(app, () => engine.advance(runId));
    const running = inTenant(app, () => engine.advance(runId));
    await vi.waitFor(() => expect(calls).toEqual(['run:a', 'run:b']));
    await inTenant(app, () => engine.cancel(runId));
    release();
    await running;
    while (!TERMINAL.has((await get(app, runId)).status)) await inTenant(app, () => engine.advance(runId));
    expect((await get(app, runId)).status).toBe('cancelled');
    expect(calls).toEqual(['run:a', 'run:b', 'undo:b', 'undo:a']);
    await app.close();
  });

  // ---- WF-04: waits that hold no worker

  it('WF-04 a timer wait stores the time and holds no worker, the sweep leaves it before the time, and it goes on after it', async () => {
    const flow = defineWorkflow({
      name: 'shop.delayed',
      input: NoInput,
      steps: [stepOf('a'), waitForTimer({ name: 'cool-off', ms: HOUR }), stepOf('b')],
    });
    const app = await boot(flow);
    const before = Date.now();
    const runId = await start(app, flow, {});
    const run = await get(app, runId);
    expect(run.status).toBe('waiting');
    expect(run.wakeAt).toBeGreaterThanOrEqual(before + HOUR);
    expect(Object.values(await app.queue.stats()).map((queue) => queue.active + queue.waiting)).toEqual([0, 0, 0]);
    await sweep(app, before + HOUR / 2);
    expect(calls).toEqual(['run:a']);
    await sweep(app, before + HOUR + 1000);
    expect(calls).toEqual(['run:a', 'run:b']);
    expect((await get(app, runId)).status).toBe('completed');
    await app.close();
  });

  it('WF-04 a wait survives a restart: a new engine over the same database wakes the run with nothing else remembered', async () => {
    const flow = defineWorkflow({
      name: 'shop.restarted',
      input: NoInput,
      steps: [stepOf('a'), waitForTimer({ name: 'cool-off', ms: HOUR }), stepOf('b')],
    });
    const app = await boot(flow);
    const first = createWorkflowEngine({ db: app.db, workflows: [flow], logger: app.logger, dispatch: async () => {} });
    const { runId } = await inTenant(app, () => first.start(flow, {}));
    await inTenant(app, () => first.advance(runId));
    await inTenant(app, () => first.advance(runId));
    expect((await get(app, runId)).status).toBe('waiting');
    const second = createWorkflowEngine({
      db: app.db,
      workflows: [flow],
      logger: app.logger,
      dispatch: async (id) => {
        await second.advance(id);
      },
    });
    await second.sweep({ now: Date.now() + 2 * HOUR });
    expect(calls).toEqual(['run:a', 'run:b']);
    expect((await get(app, runId)).status).toBe('completed');
    await app.close();
  });

  it('WF-04 an event wait is woken by its event, the payload is the output of the step, and a second delivery changes nothing', async () => {
    const flow = defineWorkflow({
      name: 'shop.payment',
      input: NoInput,
      steps: [
        stepOf('a'),
        waitForEvent({ name: 'paid', event: 'shop.payment.received' }),
        {
          name: 'b',
          run: (ctx) => {
            calls.push(`run:b:${JSON.stringify(ctx.outputs['paid'])}`);
          },
        },
      ],
    });
    const app = await boot(flow);
    const runId = await start(app, flow, {});
    const waiting = await get(app, runId);
    expect(waiting).toMatchObject({ status: 'waiting', waitEvent: 'shop.payment.received' });
    await emit(app, 'shop.payment.received', { amount: 5 });
    expect(calls).toEqual(['run:a', 'run:b:{"amount":5}']);
    expect((await get(app, runId)).status).toBe('completed');
    await emit(app, 'shop.payment.received', { amount: 5 });
    expect(calls).toHaveLength(2);
    await app.close();
  });

  it('WF-04 an event that does not match leaves the run waiting, and a wait that gets no event in time fails its step', async () => {
    const flow = defineWorkflow({
      name: 'shop.matched',
      input: InvoiceInput,
      steps: [
        stepOf('a'),
        // A wait helper takes the type of the input by name: the outer call has not fixed it yet when the helper is checked.
        waitForEvent<z.output<typeof InvoiceInput>>({
          name: 'paid',
          event: 'shop.payment.received',
          timeoutMs: HOUR,
          match: (payload, ctx) => Object(payload).invoice === ctx.input.invoice,
        }),
      ],
    });
    const app = await boot(flow);
    const runId = await start(app, flow, { invoice: 'inv-1' });
    await emit(app, 'shop.payment.received', { invoice: 'inv-2' });
    expect((await get(app, runId)).status).toBe('waiting');
    await sweep(app, Date.now() + 2 * HOUR);
    const run = await drive(app, runId);
    expect(run.status).toBe('compensated');
    expect(run.error).toMatch(/paid/);
    expect(calls).toEqual(['run:a', 'undo:a']);
    await app.close();
  });

  // ---- WF-05: approval is a transition of an entity

  it('WF-05 the transition of the record that the run waits for wakes it, and the transition of another record does not', async () => {
    const flow = defineWorkflow({
      name: 'shop.approval',
      input: InputOf,
      steps: [
        stepOf('draft'),
        waitForTransition<z.output<typeof InputOf>>({
          name: 'approval',
          entity: 'shop.Order',
          transition: 'approve',
          recordId: (ctx) => ctx.input.orderId,
        }),
        stepOf('ship'),
      ],
    });
    const app = await boot(flow);
    const mine = await orderOf(app);
    const other = await orderOf(app);
    const runId = await start(app, flow, { orderId: mine });
    expect(await get(app, runId)).toMatchObject({ status: 'waiting', waitEvent: APPROVED });
    await move(app, other, 'submit');
    await move(app, other, 'approve');
    await app.runOutbox();
    await app.queue.settle();
    expect((await get(app, runId)).status).toBe('waiting');
    await move(app, mine, 'submit');
    await move(app, mine, 'approve');
    await app.runOutbox();
    await app.queue.settle();
    expect((await get(app, runId)).status).toBe('completed');
    expect(calls).toEqual(['run:draft', 'run:ship']);
    await app.close();
  });

  // ---- DATA-09: tenants

  it('DATA-09 CFG-11 with a default tenant, a run of it names no tenant and a run of another runs as that one', async () => {
    const seen: unknown[] = [];
    const flow = whereAmI(seen);
    const app = await boot(flow);
    const restore = setDefaultTenant(DEFAULT_TENANT);
    try {
      // Named on purpose, so the job of the step carries the tenant: the step must not take it from there.
      await runAsTenant(DEFAULT_TENANT, () => wf(app).start(flow, {}));
      await app.queue.settle();
      await start(app, flow, {});
      expect(seen).toEqual([
        { request: undefined, context: undefined },
        { request: app.tenant, context: app.tenant },
      ]);
    } finally {
      restore();
      await app.close();
    }
  });

  it('DATA-09 with no default tenant, a run of the tenant that has that id runs as it', async () => {
    const seen: unknown[] = [];
    const flow = whereAmI(seen);
    const app = await boot(flow);
    await runAsTenant(DEFAULT_TENANT, () => wf(app).start(flow, {}));
    await app.queue.settle();
    expect(seen).toEqual([{ request: DEFAULT_TENANT, context: DEFAULT_TENANT }]);
    await app.close();
  });

  it('DATA-09 an event of another tenant wakes nothing, and another tenant does not see the run', async () => {
    const flow = defineWorkflow({
      name: 'shop.kept',
      input: NoInput,
      steps: [stepOf('a'), waitForEvent({ name: 'paid', event: 'shop.payment.received' }), stepOf('b')],
    });
    const app = await boot(flow);
    const runId = await start(app, flow, {});
    const stranger = app.withTenant(OTHER_TENANT);
    await emit(stranger, 'shop.payment.received', { amount: 1 });
    expect((await get(app, runId)).status).toBe('waiting');
    expect(calls).toEqual(['run:a']);
    await expect(get(stranger, runId)).rejects.toMatchObject({ code: 'WORKFLOW_RUN_NOT_FOUND' });
    expect(await inTenant(stranger, () => wf(stranger).list({}))).toMatchObject({ data: [] });
    await emit(app, 'shop.payment.received', { amount: 1 });
    expect((await get(app, runId)).status).toBe('completed');
    await app.close();
  });
});

/** Publishes an event of the tenant of `app` through the outbox, as a service of a module does after a write. */
async function emit(app: TestApp, name: string, payload: Record<string, unknown>): Promise<void> {
  await runAsTenant(app.tenant, () =>
    runInTransaction(app.db, async (em) => {
      emitEvent(em, { name, payload });
      await em.flush();
    }),
  );
  await app.runOutbox();
  await app.queue.settle();
}
