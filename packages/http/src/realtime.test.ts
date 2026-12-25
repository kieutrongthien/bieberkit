/**
 * BieberKit
 *
 * @file        packages/http/src/realtime.test.ts
 * @description Tests of the realtime hub: who gets which signal, with the right checked again for each one, in the tenant of the stream (RT-01 to RT-05, ADR 0059).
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

import { requestContext } from '@bieberkit/core';
import type { RealtimeSignal } from '@bieberkit/data/orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccessAnswer, Authenticator, Authorizer, Principal, RequestInfo } from './ports.ts';
import { createRealtimeHub } from './realtime.ts';
import type { RealtimeHub, RealtimeSource } from './realtime.ts';
import type { StreamContext, StreamDef, StreamWriter } from './stream.ts';

const T1 = '0190f6b2-7c4e-7000-8000-0000000000a1';
const T2 = '0190f6b2-7c4e-7000-8000-0000000000a2';
const ALICE = '0190f6b2-7c4e-7000-8000-000000000001';
const BOB = '0190f6b2-7c4e-7000-8000-000000000002';
const CAROL = '0190f6b2-7c4e-7000-8000-000000000003';

const DEAL = 'crm.Deal';
const record = (id: string, version: number, extra: Partial<RealtimeSignal> = {}): RealtimeSignal => ({
  kind: 'record',
  event: 'crm.deal.updated',
  tenantId: T1,
  entity: DEAL,
  id,
  version,
  ...extra,
});

interface Frame {
  readonly event?: string;
  readonly data?: unknown;
  readonly retry?: number;
  readonly comment?: string;
}

function parse(chunks: readonly string[]): Frame[] {
  return chunks
    .join('')
    .split('\n\n')
    .filter((block) => block !== '')
    .map((block) => {
      const frame: { event?: string; data?: unknown; retry?: number; comment?: string } = {};
      for (const line of block.split('\n')) {
        if (line.startsWith(': ')) frame.comment = line.slice(2);
        else if (line.startsWith('event: ')) frame.event = line.slice(7);
        else if (line.startsWith('retry: ')) frame.retry = Number(line.slice(7));
        else if (line.startsWith('data: ')) frame.data = JSON.parse(line.slice(6));
      }
      return frame;
    });
}

const dataOf = (frame: Frame | undefined): Record<string, unknown> => {
  const data = frame?.data;
  return typeof data === 'object' && data !== null ? Object.fromEntries(Object.entries(data)) : {};
};

interface Client {
  readonly chunks: string[];
  readonly writer: StreamWriter & { ended: boolean };
  readonly controller: AbortController;
  frames(): Frame[];
  signals(): Frame[];
  leave(): void;
}

interface Harness {
  readonly hub: RealtimeHub;
  readonly emit: (signal: RealtimeSignal) => void;
  readonly lose: () => void;
  readonly rights: Map<string, AccessAnswer>;
  readonly checks: { person: string; tenant: string | undefined; requestId: string | undefined }[];
  readonly sessions: Set<string>;
  readonly open: (person: string, tenant: string | undefined, kind?: Principal['kind']) => Promise<Client>;
  readonly attempt: (principal: Principal | undefined, tenant?: string) => Promise<unknown>;
}

const NOT_ALLOWED: AccessAnswer = { allowed: false, reason: 'no-permission' };
const ALLOWED: AccessAnswer = { allowed: true };
const keyOf = (person: string, tenant: string | undefined, entity: string): string =>
  `${person}|${tenant ?? ''}|${entity}`;

async function harness(
  options: {
    source?: RealtimeSource | undefined;
    defaultTenant?: string;
    writes?: () => boolean;
    random?: () => number;
    throwing?: boolean;
  } = {},
): Promise<Harness> {
  const wired = { signal: (_signal: RealtimeSignal): void => undefined, lost: (): void => undefined };
  const source: RealtimeSource | undefined =
    'source' in options
      ? options.source
      : {
          subscribe: async (signal, lost) => {
            wired.signal = signal;
            wired.lost = lost;
            return async () => undefined;
          },
        };
  const rights = new Map<string, AccessAnswer>();
  const checks: Harness['checks'] = [];
  const sessions = new Set<string>([ALICE, BOB, CAROL]);
  const authorizer: Authorizer = {
    can: async () => true,
    access: async (principal, entity) => {
      const context = requestContext.get();
      checks.push({ person: principal.id, tenant: context?.tenantId, requestId: context?.requestId });
      if (options.throwing === true) throw new Error('the authorizer failed');
      return rights.get(keyOf(principal.id, context?.tenantId, entity)) ?? NOT_ALLOWED;
    },
  };
  const authenticator: Authenticator = {
    authenticate: async (info) => {
      const id = String(info.headers['x-test-person'] ?? '');
      return sessions.has(id) ? { id, kind: 'user' } : undefined;
    },
  };
  const hub = createRealtimeHub({
    source,
    authorizer,
    authenticator,
    ...(options.defaultTenant === undefined ? {} : { defaultTenant: () => options.defaultTenant }),
    ...(options.random === undefined ? {} : { random: options.random }),
  });
  const route: { handler: StreamDef['handler'] } = { handler: () => undefined };
  hub.mount({
    stream: (def) => {
      route.handler = (context) => def.handler(context);
    },
  });
  await hub.ready;
  let opens = 0;

  const context = (
    principal: Principal | undefined,
    tenant: string | undefined,
    writer: StreamWriter,
  ): StreamContext => {
    opens += 1;
    const info: RequestInfo = {
      method: 'GET',
      path: '/api/v1/events',
      headers: { 'x-test-person': principal?.id },
      ip: '127.0.0.1',
    };
    return {
      principal,
      tenantId: tenant,
      request: info,
      requestId: `open-${opens}`,
      signal: new AbortController().signal,
      open: () => writer,
    };
  };

  return {
    hub,
    emit: (signal) => wired.signal(signal),
    lose: () => wired.lost(),
    rights,
    checks,
    sessions,
    attempt: async (principal, tenant) => {
      const chunks: string[] = [];
      const writer = {
        write: (chunk: string) => chunks.push(chunk) > 0,
        end: () => undefined,
        closed: new Promise<void>(() => undefined),
      };
      try {
        await route.handler(context(principal, tenant, writer));
        return undefined;
      } catch (error) {
        return error;
      }
    },
    open: async (person, tenant, kind = 'user') => {
      const chunks: string[] = [];
      const controller = new AbortController();
      const state = { ended: false };
      const { promise: closed, resolve } = Promise.withResolvers<void>();
      const writer: Client['writer'] = {
        write: (chunk) => {
          if (state.ended) return false;
          chunks.push(chunk);
          return options.writes === undefined ? true : options.writes();
        },
        end: () => {
          if (state.ended) return;
          state.ended = true;
          resolve();
        },
        closed,
        get ended() {
          return state.ended;
        },
      };
      const opened = context({ id: person, kind }, tenant, writer);
      await route.handler({ ...opened, signal: controller.signal });
      return {
        chunks,
        writer,
        controller,
        frames: () => parse(chunks),
        signals: () => parse(chunks).filter((frame) => frame.event === 'signal'),
        leave: () => {
          controller.abort();
          writer.end();
        },
      };
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const flush = async (ms = 300): Promise<void> => {
  await vi.advanceTimersByTimeAsync(ms);
};

describe('RT-01 who gets which signal', () => {
  it('RT-01 a stream starts with a ready frame', async () => {
    const h = await harness();
    const alice = await h.open(ALICE, T1);
    expect(alice.frames()).toEqual([{ event: 'ready', data: {} }]);
  });

  it('RT-01 a person gets the signal of an entity they may read in their tenant and none of another tenant', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    h.rights.set(keyOf(BOB, T2, DEAL), ALLOWED);
    const alice = await h.open(ALICE, T1);
    const bob = await h.open(BOB, T2);
    const carol = await h.open(CAROL, T1);
    h.emit(record('d1', 2));
    await flush();
    expect(alice.signals()).toEqual([
      { event: 'signal', data: { event: 'crm.deal.updated', entity: DEAL, id: 'd1', version: 2 } },
    ]);
    // Bob may read deals, in a tenant that is not the one of the event. Carol is in the tenant and may not read them.
    expect(bob.signals()).toEqual([]);
    expect(carol.signals()).toEqual([]);
  });

  it('RT-01 the signal that a stream gets holds no tenant and nothing of the payload', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    const alice = await h.open(ALICE, T1);
    h.emit(record('d1', 2));
    await flush();
    expect(Object.keys(dataOf(alice.signals()[0])).toSorted()).toEqual(['entity', 'event', 'id', 'version']);
  });

  it('RT-01 an event with no tenant reaches only the streams of the default tenant', async () => {
    const h = await harness({ defaultTenant: T1 });
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    h.rights.set(keyOf(BOB, T2, DEAL), ALLOWED);
    const alice = await h.open(ALICE, T1);
    const bob = await h.open(BOB, T2);
    const { tenantId: _tenant, ...bare } = record('d1', 1);
    h.emit(bare);
    await flush();
    expect(alice.signals()).toHaveLength(1);
    expect(bob.signals()).toEqual([]);
  });

  it('RT-01 CFG-11 in a project with one tenant a stream that names none gets the signals of the default one, and its rights are asked with no tenant', async () => {
    const h = await harness({ defaultTenant: T1 });
    h.rights.set(keyOf(ALICE, undefined, DEAL), ALLOWED);
    const alice = await h.open(ALICE, undefined);
    const { tenantId: _tenant, ...bare } = record('d1', 1);
    h.emit(bare);
    h.emit({ kind: 'person', event: 'notifications.created', toUser: ALICE });
    await flush();
    expect(
      alice
        .signals()
        .map((frame) => String(dataOf(frame)['event']))
        .toSorted(),
    ).toEqual(['crm.deal.updated', 'notifications.created']);
    expect(h.checks.map((check) => check.tenant)).toEqual([undefined]);
  });

  it('RT-01 CFG-11 a stream that names the default tenant and one that names none are asked separately', async () => {
    const h = await harness({ defaultTenant: T1 });
    h.rights.set(keyOf(ALICE, undefined, DEAL), ALLOWED);
    const bare = await h.open(ALICE, undefined);
    const named = await h.open(ALICE, T1);
    h.emit(record('d1', 1));
    await flush();
    expect([bare.signals().length, named.signals().length]).toEqual([1, 0]);
    expect(h.checks.map((check) => check.tenant ?? 'none').toSorted()).toEqual([T1, 'none'].toSorted());
  });

  it('RT-05 close while the subscription is still being made waits for it and then stops it', async () => {
    const late = Promise.withResolvers<() => Promise<void>>();
    const stopped = { count: 0 };
    const hub = createRealtimeHub({
      source: { subscribe: () => late.promise },
      authorizer: { can: async () => true },
    });
    hub.mount({ stream: () => undefined });
    const closing = hub.close();
    late.resolve(async () => void (stopped.count += 1));
    await closing;
    expect(stopped.count).toBe(1);
  });

  it('RT-01 an event with no tenant reaches nobody when the project has no default tenant', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    const alice = await h.open(ALICE, T1);
    const { tenantId: _tenant, ...bare } = record('d1', 1);
    h.emit(bare);
    await flush();
    expect(alice.signals()).toEqual([]);
  });

  it('RT-01 a read right with a row condition gets the signal with no id and no version', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), { allowed: true, scope: { ownerId: ALICE } });
    const alice = await h.open(ALICE, T1);
    h.emit(record('d1', 5));
    await flush();
    expect(alice.signals()).toEqual([{ event: 'signal', data: { event: 'crm.deal.updated', entity: DEAL } }]);
  });

  it('RT-01 a person signal reaches only that person in the tenant of the event and is checked against no entity right', async () => {
    const h = await harness();
    const aliceHere = await h.open(ALICE, T1);
    const aliceElsewhere = await h.open(ALICE, T2);
    const bob = await h.open(BOB, T1);
    h.emit({ kind: 'person', event: 'notifications.created', tenantId: T1, toUser: ALICE });
    await flush();
    expect(aliceHere.signals()).toEqual([{ event: 'signal', data: { event: 'notifications.created' } }]);
    expect(aliceElsewhere.signals()).toEqual([]);
    expect(bob.signals()).toEqual([]);
    expect(h.checks).toEqual([]);
  });

  it('RT-01 a person signal that names a record carries it, and a person signal with no record carries none', async () => {
    const h = await harness();
    const alice = await h.open(ALICE, T1);
    h.emit({
      kind: 'person',
      event: 'transfer.progress',
      tenantId: T1,
      toUser: ALICE,
      entity: 'bk.Transfer',
      id: 't1',
      version: 4,
    });
    await flush();
    expect(alice.signals()[0]?.data).toEqual({
      event: 'transfer.progress',
      entity: 'bk.Transfer',
      id: 't1',
      version: 4,
    });
  });

  it('RT-01 a signal that is no record and has no target reaches no stream', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    const alice = await h.open(ALICE, T1);
    h.emit({ kind: 'record', event: 'crm.deal.updated', tenantId: T1 });
    h.emit({ kind: 'person', event: 'x.y', tenantId: T1 });
    await flush();
    expect(alice.signals()).toEqual([]);
  });

  it('RT-01 a right taken away between two signals stops the next one', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    const alice = await h.open(ALICE, T1);
    h.emit(record('d1', 1));
    await flush();
    h.rights.delete(keyOf(ALICE, T1, DEAL));
    h.emit(record('d2', 1));
    await flush();
    expect(alice.signals().map((frame) => dataOf(frame)['id'])).toEqual(['d1']);
    expect(alice.writer.ended).toBe(false);
  });

  it('RT-01 each check uses a request id of its own, in the tenant of the stream', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    await h.open(ALICE, T1);
    h.emit(record('d1', 1));
    await flush();
    h.emit(record('d2', 1));
    await flush();
    const ids = h.checks.map((check) => check.requestId);
    expect(h.checks).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    expect(ids.every((id) => id !== undefined && !id.startsWith('open-'))).toBe(true);
    expect(h.checks.every((check) => check.tenant === T1 && check.person === ALICE)).toBe(true);
  });

  it('RT-01 one check serves every stream of a person for one signal', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    const tabs = [await h.open(ALICE, T1), await h.open(ALICE, T1), await h.open(ALICE, T1)];
    h.emit(record('d1', 1));
    await flush();
    expect(tabs.map((tab) => tab.signals().length)).toEqual([1, 1, 1]);
    expect(h.checks).toHaveLength(1);
  });

  it('RT-01 a signal whose check fails is dropped, the stream stays and the others are served', async () => {
    const h = await harness({ throwing: true });
    const alice = await h.open(ALICE, T1);
    h.emit(record('d1', 1));
    await flush();
    expect(alice.signals()).toEqual([]);
    expect(alice.writer.ended).toBe(false);
  });

  it('RT-01 an ended session closes the stream at its next check', async () => {
    const h = await harness();
    const alice = await h.open(ALICE, T1);
    h.sessions.delete(ALICE);
    await flush(30_000);
    expect(alice.writer.ended).toBe(true);
    expect(alice.frames().at(-1)?.event).toBe('bye');
    expect(h.hub.streams).toBe(0);
  });

  it('RT-01 an ended session closes a stream that is busy too', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    const alice = await h.open(ALICE, T1);
    h.sessions.delete(ALICE);
    // A signal every ten seconds, so the stream is never quiet for the 25 seconds of a heartbeat.
    for (let n = 1; n <= 3; n += 1) {
      h.emit(record(`d${String(n)}`, n));
      await flush(10_000);
    }
    expect(alice.writer.ended).toBe(true);
    expect(alice.frames().at(-1)?.event).toBe('bye');
    expect(h.hub.streams).toBe(0);
  });

  it('RT-01 no principal is 401, and a machine key is refused', async () => {
    const h = await harness();
    expect(await h.attempt(undefined, T1)).toMatchObject({ status: 401 });
    expect(await h.attempt({ id: 'key-1', kind: 'apiKey' }, T1)).toMatchObject({ status: 403 });
  });
});

describe('RT-02 without Valkey and after a loss', () => {
  it('RT-02 without a source the route answers 404 REALTIME_OFF', async () => {
    const h = await harness({ source: undefined });
    expect(await h.attempt({ id: ALICE, kind: 'user' }, T1)).toMatchObject({ status: 404, code: 'REALTIME_OFF' });
  });

  it('RT-02 onLost sends one reset to every stream', async () => {
    const h = await harness();
    const alice = await h.open(ALICE, T1);
    const bob = await h.open(BOB, T1);
    h.lose();
    await flush();
    for (const client of [alice, bob])
      expect(client.frames().filter((frame) => frame.event === 'reset')).toHaveLength(1);
  });
});

describe('RT-04 heartbeat and limits', () => {
  it('RT-04 a ping every 25 s on a quiet stream and none right after a signal', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    const alice = await h.open(ALICE, T1);
    await flush(20_000);
    h.emit(record('d1', 1));
    await flush(300);
    await flush(4_700);
    expect(alice.frames().filter((frame) => frame.comment === 'ping')).toHaveLength(0);
    await flush(25_000);
    expect(alice.frames().filter((frame) => frame.comment === 'ping')).toHaveLength(1);
  });

  it('RT-04 the 11th stream of a person and the 2,001st of the process are 429 REALTIME_TOO_MANY', async () => {
    const h = await harness();
    for (let n = 0; n < 10; n += 1) await h.open(ALICE, T1);
    expect(await h.attempt({ id: ALICE, kind: 'user' }, T1)).toMatchObject({ status: 429, code: 'REALTIME_TOO_MANY' });
    const h2 = await harness();
    for (let n = 0; n < 2000; n += 1) {
      const person = `0190f6b2-7c4e-7000-8000-${String(100 + Math.floor(n / 10)).padStart(12, '0')}`;
      await h2.open(person, T1);
    }
    expect(h2.hub.streams).toBe(2000);
    expect(await h2.attempt({ id: BOB, kind: 'user' }, T1)).toMatchObject({ status: 429, code: 'REALTIME_TOO_MANY' });
  });

  it('RT-04 the same event, entity and id inside 250 ms is one signal with the highest version', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    const alice = await h.open(ALICE, T1);
    h.emit(record('d1', 2));
    h.emit(record('d1', 4));
    h.emit(record('d1', 3));
    h.emit(record('d2', 1));
    await flush();
    expect(alice.signals().map((frame) => frame.data)).toEqual([
      { event: 'crm.deal.updated', entity: DEAL, id: 'd1', version: 4 },
      { event: 'crm.deal.updated', entity: DEAL, id: 'd2', version: 1 },
    ]);
  });

  it('RT-04 a stream with more than 200 signals waiting is dropped to one reset', async () => {
    const h = await harness();
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    const alice = await h.open(ALICE, T1);
    for (let n = 0; n < 201; n += 1) h.emit(record(`d${n}`, 1));
    await flush();
    expect(alice.signals()).toEqual([]);
    expect(alice.frames().filter((frame) => frame.event === 'reset')).toHaveLength(1);
  });

  it('RT-04 a client that leaves frees its place in the limits and the timers when none is left', async () => {
    const h = await harness();
    const tabs = [];
    for (let n = 0; n < 10; n += 1) tabs.push(await h.open(ALICE, T1));
    tabs[0]?.leave();
    await flush(10);
    expect(h.hub.streams).toBe(9);
    tabs.push(await h.open(ALICE, T1));
    for (const tab of tabs) tab.leave();
    await flush(10);
    expect(h.hub.streams).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('RT-04 a client that does not read is closed after two refused flushes, and a reader that keeps up is not', async () => {
    const h = await harness({ writes: () => false });
    h.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    const alice = await h.open(ALICE, T1);
    for (let n = 0; n < 3; n += 1) {
      h.emit(record(`d${n}`, 1));
      await flush();
    }
    expect(alice.writer.ended).toBe(true);
    const fine = await harness();
    fine.rights.set(keyOf(ALICE, T1, DEAL), ALLOWED);
    const bob = await fine.open(ALICE, T1);
    for (let n = 0; n < 3; n += 1) {
      fine.emit(record(`d${n}`, 1));
      await flush();
    }
    expect(bob.writer.ended).toBe(false);
  });
});

describe('RT-05 shutdown', () => {
  it('RT-05 closeStreams sends bye and a retry between 1000 and 4000 ms and ends each stream', async () => {
    for (const [random, retry] of [
      [0, 1000],
      [0.5, 2500],
      [1, 4000],
    ] as const) {
      const h = await harness({ random: () => random });
      const alice = await h.open(ALICE, T1);
      const bob = await h.open(BOB, T1);
      h.hub.closeStreams();
      for (const client of [alice, bob]) {
        expect(client.writer.ended).toBe(true);
        expect(client.frames().at(-1)).toEqual({ event: 'bye', retry, data: {} });
      }
      expect(h.hub.streams).toBe(0);
    }
  });

  it('RT-05 a stream that opens while the hub is closing is told to go at once', async () => {
    const h = await harness();
    h.hub.closeStreams();
    const late = await h.open(ALICE, T1);
    expect(late.writer.ended).toBe(true);
    expect(late.frames().at(-1)?.event).toBe('bye');
  });
});
