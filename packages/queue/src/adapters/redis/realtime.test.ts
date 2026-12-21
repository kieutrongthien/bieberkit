/**
 * BieberKit
 *
 * @file        packages/queue/src/adapters/redis/realtime.test.ts
 * @description Tests of the Valkey transport of realtime signals: the sender never fails the dispatcher, the source says when signals were lost (RT-02).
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

import { EventEmitter } from 'node:events';
import type { Logger } from '@bieberkit/core';
import type { RealtimeSignal } from '@bieberkit/data/orm';
import { describe, expect, it, vi } from 'vitest';
import { describeQueueRedis } from '../../testing/redis.ts';
import { createValkeyRealtime } from './realtime.ts';
import type { ValkeyLink } from './realtime.ts';

const SIGNAL: RealtimeSignal = { kind: 'record', event: 'crm.deal.won', entity: 'crm.Deal', id: 'd1', version: 2 };

/** One in-memory Valkey: what a link publishes goes to every link that subscribed. */
class Bus {
  failing = false;
  /** The next `subscribe` calls are refused, as ioredis does while the server cannot be reached. */
  refusing = 0;
  readonly subscribers = new Set<FakeLink>();
  readonly links: FakeLink[] = [];
}

class FakeLink extends EventEmitter implements ValkeyLink {
  quit_calls = 0;
  readonly bus: Bus;

  constructor(bus: Bus) {
    super();
    this.bus = bus;
    bus.links.push(this);
    // A real connection is ready a moment after it is made.
    queueMicrotask(() => this.emit('ready'));
  }

  publish(channel: string, message: string): Promise<number> {
    if (this.bus.failing) return Promise.reject(new Error('Connection is closed.'));
    for (const link of this.bus.subscribers) link.emit('message', channel, message);
    return Promise.resolve(this.bus.subscribers.size);
  }

  subscribe(): Promise<number> {
    if (this.bus.refusing > 0) {
      this.bus.refusing -= 1;
      return Promise.reject(new Error('Reached the max retries per request limit (which is 1).'));
    }
    this.bus.subscribers.add(this);
    return Promise.resolve(1);
  }

  quit(): Promise<string> {
    this.quit_calls += 1;
    this.bus.subscribers.delete(this);
    return Promise.resolve('OK');
  }

  drop(): void {
    this.emit('close');
  }

  restore(): void {
    this.emit('ready');
  }
}

function logs(): { logger: Logger; warnings: string[] } {
  const warnings: string[] = [];
  const logger: Logger = {
    level: 'warn',
    fatal: () => undefined,
    error: () => undefined,
    warn: (message) => {
      warnings.push(message);
    },
    info: () => undefined,
    debug: () => undefined,
    trace: () => undefined,
    child: () => logger,
  };
  return { logger, warnings };
}

const settle = async (): Promise<void> => {
  for (let n = 0; n < 5; n += 1) await Promise.resolve();
};

function made(bus: Bus) {
  const { logger, warnings } = logs();
  const realtime = createValkeyRealtime({ url: 'redis://fake', logger, connect: () => new FakeLink(bus) });
  return { ...realtime, warnings };
}

describe('RT-02 the Valkey transport of realtime signals', () => {
  it('RT-02 a signal sent by one sender reaches a source on another connection', async () => {
    const bus = new Bus();
    const a = made(bus);
    const b = made(bus);
    const seen: RealtimeSignal[] = [];
    await b.source.subscribe(
      (signal) => seen.push(signal),
      () => undefined,
    );
    a.sender.send(SIGNAL);
    await settle();
    expect(seen).toEqual([SIGNAL]);
  });

  it('RT-02 a sender never throws when Valkey is down and logs one warning for a loss', async () => {
    const bus = new Bus();
    const { sender, warnings } = made(bus);
    bus.failing = true;
    expect(() => {
      sender.send(SIGNAL);
      sender.send(SIGNAL);
      sender.send(SIGNAL);
    }).not.toThrow();
    await settle();
    expect(warnings).toHaveLength(1);
    // It comes back, and the next loss is a new warning.
    bus.failing = false;
    sender.send(SIGNAL);
    await settle();
    bus.failing = true;
    sender.send(SIGNAL);
    await settle();
    expect(warnings).toHaveLength(2);
  });

  it('RT-02 onLost is called once after the connection comes back, and not for the first connection', async () => {
    const bus = new Bus();
    const { source } = made(bus);
    const onLost = vi.fn<() => void>();
    await source.subscribe(() => undefined, onLost);
    await settle();
    expect(onLost).not.toHaveBeenCalled();
    const link = bus.links.find((item) => bus.subscribers.has(item));
    expect(link).toBeDefined();
    link?.drop();
    expect(onLost).not.toHaveBeenCalled();
    link?.restore();
    expect(onLost).toHaveBeenCalledTimes(1);
  });

  it('RT-02 a subscription that is refused while Valkey is down is made when the connection is ready, and then onLost says that signals may be missed', async () => {
    const bus = new Bus();
    bus.refusing = 1;
    const a = made(bus);
    const b = made(bus);
    const seen: RealtimeSignal[] = [];
    const onLost = vi.fn<() => void>();
    // It does not reject: the web role starts and the subscription is made later.
    await b.source.subscribe((signal) => seen.push(signal), onLost);
    const link = bus.links[0];
    a.sender.send(SIGNAL);
    await settle();
    expect(seen).toEqual([]);
    expect(b.warnings).toHaveLength(1);
    link?.restore();
    await settle();
    expect(onLost).toHaveBeenCalledTimes(1);
    a.sender.send(SIGNAL);
    await settle();
    expect(seen).toEqual([SIGNAL]);
  });

  it('RT-02 a message that is not JSON or lacks an event name is ignored with one warning', async () => {
    const bus = new Bus();
    const { source, warnings } = made(bus);
    const seen: RealtimeSignal[] = [];
    await source.subscribe(
      (signal) => seen.push(signal),
      () => undefined,
    );
    const link = bus.links.find((item) => bus.subscribers.has(item));
    link?.emit('message', 'bk:rt', 'not json');
    link?.emit('message', 'bk:rt', JSON.stringify({ kind: 'record' }));
    link?.emit('message', 'bk:rt', JSON.stringify({ kind: 'other', event: 'x.y' }));
    expect(seen).toEqual([]);
    expect(warnings).toHaveLength(1);
    link?.emit('message', 'bk:rt', JSON.stringify(SIGNAL));
    expect(seen).toEqual([SIGNAL]);
  });

  it('RT-02 the stop function of a source and close of the sender quit their connections, and a send after close does not throw', async () => {
    const bus = new Bus();
    const { sender, source } = made(bus);
    const stop = await source.subscribe(
      () => undefined,
      () => undefined,
    );
    await stop();
    await sender.close();
    expect(bus.links.every((link) => link.quit_calls >= 1 || !bus.subscribers.has(link))).toBe(true);
    expect(() => sender.send(SIGNAL)).not.toThrow();
    expect(bus.subscribers.size).toBe(0);
  });
});

describeQueueRedis('RT-02 the Valkey transport against a real Valkey', ({ url, prefix, clean }) => {
  it('RT-02 a signal sent through Valkey reaches a source of another connection', async () => {
    const shared = prefix();
    const sender = createValkeyRealtime({ url, prefix: shared }).sender;
    const receiver = createValkeyRealtime({ url, prefix: shared });
    const seen: RealtimeSignal[] = [];
    const stop = await receiver.source.subscribe(
      (signal) => seen.push(signal),
      () => undefined,
    );
    try {
      // The subscription is made when `subscribe` answers, so the first signal is not lost.
      sender.send(SIGNAL);
      for (let waited = 0; seen.length === 0 && waited < 3000; waited += 20)
        await new Promise((r) => setTimeout(r, 20));
      expect(seen).toEqual([SIGNAL]);
    } finally {
      await stop();
      await sender.close();
      await receiver.sender.close();
      await clean();
    }
  });
});
