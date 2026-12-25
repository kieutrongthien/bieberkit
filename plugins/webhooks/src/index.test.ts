/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/index.test.ts
 * @description Tests of the webhooks plugin on three dialects: signed deliveries to a real receiver, the schedule, the log, tenants, SSRF, redirects, timeouts and the secret (WH-01 to WH-04).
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

import { createServer } from 'node:http';
import type { IncomingMessage, Server } from 'node:http';
import { afterEach, expect, it, vi } from 'vitest';
import { emitEvent, runAsTenant, runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import { createTestApp, describeDialects } from '@bieberkit/testing';
import type { Client, TestApp, TestAppOptions } from '@bieberkit/testing';
import plugin, { backoffMs, deliverJob, Delivery, MAX_ATTEMPTS, pruneJob, verifySignature } from './index.ts';

const ENDPOINTS = '/api/v1/webhooks/endpoints';
const DELIVERIES = '/api/v1/webhooks/deliveries';
const OTHER_TENANT = '0190f6b2-7c4e-7000-8000-0000000000b2';

interface Received {
  readonly headers: IncomingMessage['headers'];
  readonly body: string;
}

interface Receiver {
  readonly url: string;
  readonly port: number;
  readonly received: Received[];
}

const servers: Server[] = [];

/** A real receiver on this machine. `answer` gives the status of each call, or `'hang'` to never answer. */
async function receiver(answer: (call: number) => number | 'hang' | { status: number; location: string } = () => 200) {
  const received: Received[] = [];
  const server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      received.push({ headers: request.headers, body: Buffer.concat(chunks).toString('utf8') });
      const result = answer(received.length);
      if (result === 'hang') return;
      if (typeof result === 'number') response.writeHead(result).end('ok');
      else response.writeHead(result.status, { location: result.location }).end();
    });
  });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  const found: Receiver = { url: `http://127.0.0.1:${String(port)}/hook`, port, received };
  return found;
}

afterEach(async () => {
  for (const server of servers.splice(0)) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

const dataOf = (body: Readonly<Record<string, unknown>>): Record<string, unknown> => Object(body['data']);
const listOf = (body: Readonly<Record<string, unknown>>): Record<string, unknown>[] => {
  const data = body['data'];
  return Array.isArray(data) ? data : [];
};

/** Emits an event in a transaction of `tenant`, as code of a request does, and runs the outbox and the jobs that it starts. */
async function emit(app: TestApp, name: string, payload: unknown = {}, tenant = app.tenant): Promise<void> {
  await runAsTenant(tenant, () =>
    runInTransaction(app.db, async (em) => {
      emitEvent(em, { name, payload });
      await em.flush();
    }),
  );
  await app.runOutbox();
  await app.queue.settle();
}

const make = async (manager: Client, url: string, events: string[] = ['*'], extra: object = {}) => {
  const made = await manager.post(ENDPOINTS, { name: 'Billing', url, events, ...extra });
  expect(made.status).toBe(201);
  return { id: String(dataOf(made.body)['id']), secret: String(dataOf(made.body)['secret']) };
};

const rows = async (manager: Client, query = ''): Promise<Record<string, unknown>[]> =>
  listOf((await manager.get(`${DELIVERIES}${query}`)).body);

const attempts = async (app: TestApp): Promise<number> => {
  const found: { n: number | string }[] = await app.db.orm.em
    .getConnection()
    .execute('select count(*) as n from bk_webhook_deliveries');
  return Number(found[0]?.n);
};

/**
 * Runs the delivery job as the code of a request does, with the wait between two attempts cut to a millisecond so that the case does
 * not sleep. The schedule itself is checked on its own, from `backoffMs`.
 */
async function deliverAll(app: TestApp, input: { endpointId: string; eventId: string }): Promise<void> {
  const wait = vi.spyOn(deliverJob, 'backoffMs').mockReturnValue(1);
  try {
    await runAsTenant(app.tenant, () =>
      app.queue.dispatch(
        deliverJob,
        { ...input, event: 'crm.deal.won', body: '{"a":1}' },
        { jobId: `wh-${input.eventId}` },
      ),
    );
  } finally {
    wait.mockRestore();
  }
}

/** The rows of the log of one endpoint, in the order of the attempts. */
const log = async (manager: Client): Promise<Record<string, unknown>[]> =>
  (await rows(manager)).toSorted((a, b) => Number(a['attempt']) - Number(b['attempt']));

describeDialects('WH the webhooks plugin', ({ open }) => {
  async function world(options: Partial<TestAppOptions> = {}) {
    const app = await createTestApp({
      modules: [plugin.module],
      open,
      roles: { reader: ['webhooks.read'], manager: ['webhooks.read', 'webhooks.manage'] },
      pluginEnv: { WEBHOOKS_ALLOW_HOSTS: ['127.0.0.1'], WEBHOOKS_TIMEOUT_MS: 1000 },
      ...options,
    });
    const manager = await app.actingAs(app.newUser(), ['manager']);
    const reader = await app.actingAs(app.newUser(), ['reader']);
    return { app, manager, reader };
  }

  it('WH-01 a new endpoint answers its secret once, and no read, audit entry or log line has it again', async () => {
    const { app, manager } = await world();
    const hook = await receiver();
    const { id, secret } = await make(manager, hook.url, ['crm.*']);
    expect(secret).toMatch(/^whsec_[A-Za-z0-9_-]{43}$/);
    const seen = [
      JSON.stringify((await manager.get(`${ENDPOINTS}/${id}`)).body),
      JSON.stringify((await manager.get(ENDPOINTS)).body),
      JSON.stringify(await app.db.orm.em.getConnection().execute('select * from bk_audit_log')),
      JSON.stringify(app.logger.lines),
    ];
    for (const text of seen) expect(text).not.toContain(secret);
    expect(JSON.parse(seen[0] ?? '{}')).toMatchObject({
      data: { id, name: 'Billing', events: ['crm.*'], enabled: true },
    });
    const stored: { secret: string }[] = await app.db.orm.em
      .getConnection()
      .execute('select secret from bk_webhook_endpoints');
    expect(stored[0]?.secret).not.toContain(secret);
    await app.close();
  });

  it('WH-01 an event that matches is posted, signed, with the delivery id, and the attempt is in the log', async () => {
    const { app, manager } = await world();
    const hook = await receiver();
    const { id, secret } = await make(manager, hook.url, ['crm.deal.*']);
    await emit(app, 'crm.deal.won', { amount: 5 });
    expect(hook.received).toHaveLength(1);
    const call = hook.received[0];
    expect(call?.headers['x-bieberkit-event']).toBe('crm.deal.won');
    expect(call?.headers['content-type']).toBe('application/json');
    const delivery = String(call?.headers['x-bieberkit-delivery']);
    expect(delivery).toMatch(/^wh-.+-/);
    expect(
      verifySignature({ secret, header: String(call?.headers['x-bieberkit-signature']), body: call?.body ?? '' }),
    ).toBe(true);
    expect(JSON.parse(call?.body ?? '{}')).toMatchObject({
      event: 'crm.deal.won',
      tenantId: app.tenant,
      data: { amount: 5 },
    });
    expect(await rows(manager)).toMatchObject([
      { endpointId: id, event: 'crm.deal.won', attempt: 1, status: 'success', statusCode: 200 },
    ]);
    await app.close();
  });

  it('WH-01 an event that matches no pattern, and an endpoint that is off, get no call and no row', async () => {
    const { app, manager } = await world();
    const hook = await receiver();
    const { id } = await make(manager, hook.url, ['crm.deal.*']);
    await emit(app, 'hr.leave.approved');
    await emit(app, 'crm.dealer.created');
    expect(hook.received).toHaveLength(0);
    expect((await manager.patch(`${ENDPOINTS}/${id}`, { enabled: false }, 1)).status).toBe(200);
    await emit(app, 'crm.deal.won');
    expect(hook.received).toHaveLength(0);
    expect(await rows(manager)).toEqual([]);
    await app.close();
  });

  it('DATA-09 an event of one tenant does not reach the endpoint of another, and the log is of its own tenant', async () => {
    const { app, manager } = await world();
    const other = app.withTenant(OTHER_TENANT);
    const otherManager = await other.actingAs(other.newUser(), ['manager']);
    const mine = await receiver();
    const theirs = await receiver();
    await make(manager, mine.url);
    await make(otherManager, theirs.url);
    await emit(app, 'crm.deal.won');
    expect(mine.received).toHaveLength(1);
    expect(theirs.received).toHaveLength(0);
    expect(await rows(otherManager)).toEqual([]);
    expect(listOf((await otherManager.get(ENDPOINTS)).body)).toHaveLength(1);
    await app.close();
  });

  it('WH-01 a deleted endpoint stops at once, also for a delivery that was already queued', async () => {
    const { app, manager } = await world();
    const hook = await receiver();
    const { id } = await make(manager, hook.url);
    await emit(app, 'crm.deal.won');
    expect(hook.received).toHaveLength(1);
    expect((await manager.delete(`${ENDPOINTS}/${id}`, 1)).status).toBe(204);
    await runAsTenant(app.tenant, () =>
      app.queue.dispatch(
        deliverJob,
        { endpointId: id, eventId: 'late', event: 'crm.deal.won', body: '{}' },
        { jobId: 'wh-late' },
      ),
    );
    expect(hook.received).toHaveLength(1);
    await emit(app, 'crm.deal.won');
    expect(hook.received).toHaveLength(1);
    await app.close();
  });

  it('WH-01 the schedule is 10 s doubling to one hour, 8 attempts, and the job has it', () => {
    expect([1, 2, 3, 4, 8, 9, 20].map(backoffMs)).toEqual([
      10_000, 20_000, 40_000, 80_000, 1_280_000, 2_560_000, 3_600_000,
    ]);
    expect(MAX_ATTEMPTS).toBe(8);
    expect(deliverJob.attempts).toBe(8);
    expect([1, 2, 3].map((attempt) => deliverJob.backoffMs(attempt))).toEqual([10_000, 20_000, 40_000]);
  });

  it('WH-01 a failed call is tried again with the same delivery id, a row for each attempt, and the third is a success', async () => {
    const { app, manager } = await world();
    const hook = await receiver((call) => (call < 3 ? 500 : 200));
    const { id } = await make(manager, hook.url);
    await deliverAll(app, { endpointId: id, eventId: 'e1' });
    expect(hook.received.map((call) => call.headers['x-bieberkit-delivery'])).toEqual(['wh-e1', 'wh-e1', 'wh-e1']);
    expect((await log(manager)).map((row) => [row['attempt'], row['status'], row['statusCode']])).toEqual([
      [1, 'failed', 500],
      [2, 'failed', 500],
      [3, 'success', 200],
    ]);
    await app.close();
  });

  it('WH-05 the log is kept for thirty days, or as long as the administrator says, in every tenant', async () => {
    const settingValues: Record<string, unknown> = {};
    const { app, manager } = await world({ settingValues });
    const hook = await receiver();
    const { id } = await make(manager, hook.url);
    const other = app.withTenant(OTHER_TENANT);
    const theirs = await other.actingAs(other.newUser(), ['manager']);
    await make(theirs, hook.url);
    const age = async (event: string, days: number): Promise<void> => {
      await runInUnitOfWork(app.db, (em) =>
        app.db.asSystem('test: age a delivery', () =>
          em.nativeUpdate(
            em.getMetadata().getByClassName(Delivery.name).class,
            { event },
            { createdAt: new Date(Date.now() - days * 86_400_000) },
          ),
        ),
      );
    };
    for (const event of ['crm.old', 'crm.new']) await emit(app, event);
    await emit(app, 'crm.theirs', {}, OTHER_TENANT);
    await age('crm.old', 31);
    await age('crm.new', 29);
    await age('crm.theirs', 31);
    await app.queue.dispatch(pruneJob, {});
    expect((await rows(manager)).map((row) => row['event'])).toEqual(['crm.new']);
    expect(await rows(theirs)).toEqual([]);

    settingValues['webhooks.retention-days'] = 7;
    await app.queue.dispatch(pruneJob, {});
    expect(await rows(manager)).toEqual([]);
    expect((await manager.get(`${ENDPOINTS}/${id}`)).status).toBe(200);
    expect(plugin.module.contributions['schedules']).toEqual([{ job: pruneJob, cron: '23 4 * * *' }]);
    await app.close();
  });

  it('Q-16 a delivery that is told to stop leaves the call, and is in the log as failed', async () => {
    const { app, manager } = await world({
      pluginEnv: { WEBHOOKS_ALLOW_HOSTS: ['127.0.0.1'], WEBHOOKS_TIMEOUT_MS: 5000 },
    });
    const hook = await receiver(() => 'hang');
    const { id } = await make(manager, hook.url);
    const started = performance.now();
    await expect(
      runAsTenant(app.tenant, async () =>
        deliverJob.handler(
          { endpointId: id, eventId: 'e-stop', event: 'crm.deal.won', body: '{}' },
          { jobId: 'wh-stop', attempt: 1, requestId: 'r-1', log: app.logger, signal: AbortSignal.timeout(80) },
        ),
      ),
    ).rejects.toMatchObject({ code: 'WEBHOOK_DELIVERY_FAILED' });
    expect(performance.now() - started).toBeLessThan(2500);
    expect(await rows(manager)).toMatchObject([{ status: 'failed', attempt: 1 }]);
    await app.close();
  });

  it('WH-01 the eighth failure is dead, in the log and in the dead letters', async () => {
    const { app, manager } = await world();
    const hook = await receiver(() => 503);
    const { id } = await make(manager, hook.url);
    await deliverAll(app, { endpointId: id, eventId: 'e2' });
    // The circuit of the host opens after five failures in a row: the later attempts fail at once, and are rows all the same.
    expect(hook.received.length).toBeGreaterThanOrEqual(5);
    expect((await log(manager)).map((row) => row['status'])).toEqual([...Array<string>(7).fill('failed'), 'dead']);
    expect((await app.queue.deadLetters()).jobs.map((job) => job.id)).toContain('wh-e2');
    await app.close();
  });

  it('WH-02 a private address is refused unless the operator listed it, and the refusal is a failed attempt', async () => {
    const { app, manager } = await world({ pluginEnv: {} });
    const hook = await receiver();
    const refused = await manager.post(ENDPOINTS, { name: 'Local', url: hook.url, events: ['*'] });
    expect(refused.status).toBe(400);
    expect(refused.body).toMatchObject({ code: 'WEBHOOK_INVALID' });
    const { id } = await make(manager, `https://127.0.0.1:${String(hook.port)}/hook`);
    await deliverAll(app, { endpointId: id, eventId: 'e3' });
    expect(hook.received).toHaveLength(0);
    expect((await log(manager))[0]).toMatchObject({
      attempt: 1,
      status: 'failed',
      statusCode: null,
      error: expect.stringMatching(/./),
    });
    await app.close();
  });

  it('WH-02 a redirect is not followed: it is a failed attempt, and the place it points to is not called', async () => {
    const { app, manager } = await world();
    const elsewhere = await receiver();
    const hook = await receiver(() => ({ status: 302, location: elsewhere.url }));
    const { id } = await make(manager, hook.url);
    await deliverAll(app, { endpointId: id, eventId: 'e4' });
    expect((await log(manager))[0]).toMatchObject({ attempt: 1, status: 'failed', statusCode: 302 });
    expect(hook.received.length).toBeGreaterThanOrEqual(1);
    expect(elsewhere.received).toHaveLength(0);
    await app.close();
  });

  it('WH-04 a call that never answers is a failed attempt after the timeout of the plugin', async () => {
    const { app, manager } = await world({
      pluginEnv: { WEBHOOKS_ALLOW_HOSTS: ['127.0.0.1'], WEBHOOKS_TIMEOUT_MS: 300 },
    });
    const slow = await receiver(() => 'hang');
    const { id } = await make(manager, slow.url);
    await deliverAll(app, { endpointId: id, eventId: 'e5' });
    expect((await log(manager))[0]).toMatchObject({ attempt: 1, status: 'failed', statusCode: null });
    expect(slow.received.length).toBeGreaterThanOrEqual(1);
    expect(await attempts(app)).toBe(MAX_ATTEMPTS);
    await app.close();
  });

  it('WH-01 the endpoints past the first hundred are on the next page', async () => {
    const { app, manager, reader } = await world();
    const made: string[] = [];
    for (let n = 0; n < 101; n += 1) made.push((await make(manager, 'https://example.com/hook')).id);
    const first = await reader.get(ENDPOINTS);
    expect(listOf(first.body)).toHaveLength(100);
    const { nextCursor, ...meta }: Record<string, unknown> = Object(first.body['meta']);
    expect(meta).toEqual({ pageSize: 100 });
    const second = await reader.get(`${ENDPOINTS}?cursor=${String(nextCursor)}`);
    expect(second.body['meta']).toEqual({ pageSize: 100, nextCursor: null });
    const seen = [...listOf(first.body), ...listOf(second.body)].map((row) => row['id']);
    // The newest first, each of them once.
    expect(seen).toEqual(made.toReversed());

    const small = await reader.get(`${ENDPOINTS}?pageSize=2`);
    expect(listOf(small.body).map((row) => row['id'])).toEqual(seen.slice(0, 2));
    expect(small.body['meta']).toEqual({ pageSize: 2, nextCursor: seen[1] });
    const bad = await reader.get(`${ENDPOINTS}?cursor=nowhere`);
    expect([bad.status, bad.body['code']]).toEqual([400, 'WEBHOOK_INVALID']);
    expect((await reader.get(`${ENDPOINTS}?pageSize=101`)).status).toBe(400);
    await app.close();
  });

  it('WH-01 a new secret replaces the old one at once, and is shown once', async () => {
    const { app, manager } = await world();
    const hook = await receiver();
    const { id, secret } = await make(manager, hook.url);
    const rotated = await manager.post(`${ENDPOINTS}/${id}/rotate-secret`, {});
    expect(rotated.status).toBe(200);
    const next = String(dataOf(rotated.body)['secret']);
    expect(next).not.toBe(secret);
    await emit(app, 'crm.deal.won');
    const call = hook.received[0];
    const header = String(call?.headers['x-bieberkit-signature']);
    expect(verifySignature({ secret: next, header, body: call?.body ?? '' })).toBe(true);
    expect(verifySignature({ secret, header, body: call?.body ?? '' })).toBe(false);
    expect(JSON.stringify((await manager.get(`${ENDPOINTS}/${id}`)).body)).not.toContain(next);
    await app.close();
  });

  it('WH-01 an endpoint needs an https URL without a sign-in, 1 to 20 event patterns that are names, and a permission', async () => {
    const { app, manager, reader } = await world();
    const bad = (body: object) =>
      manager.post(ENDPOINTS, { name: 'x', url: 'https://example.com/h', events: ['*'], ...body });
    expect((await bad({})).status).toBe(201);
    for (const body of [
      { url: 'http://example.com/h' },
      { url: 'https://user:pw@example.com/h' },
      { url: 'not a url' },
      { events: [] },
      { events: ['crm.*.x'] },
      { events: ['has space'] },
      { name: '   ' },
    ])
      expect({ body, status: (await bad(body)).status }).toEqual({ body, status: 400 });
    expect((await reader.post(ENDPOINTS, { name: 'x', url: 'https://example.com/h', events: ['*'] })).status).toBe(403);
    expect((await reader.get(ENDPOINTS)).status).toBe(200);
    await app.close();
  });
});
