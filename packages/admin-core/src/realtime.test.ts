/**
 * BieberKit
 *
 * @file        packages/admin-core/src/realtime.test.ts
 * @description Tests of the client of realtime signals: what a signal makes stale, a reset, a lost stream, a stream that is off and the close (RT-02, RT-03).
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

import { describe, expect, it, vi } from 'vitest';
import { keysOf, openSignals, openSignalsFor } from './realtime.ts';
import type { Signal } from './realtime.ts';

type Listener = (event: { readonly data?: string }) => void;

/** A stand-in for `EventSource`: the test says what the server sent, and when the connection went away. */
class FakeSource {
  static made: FakeSource[] = [];
  readyState = 0;
  closed = false;
  readonly url: string;
  readonly withCredentials: boolean;
  private readonly listeners = new Map<string, Listener[]>();

  constructor(url: string, init?: { readonly withCredentials?: boolean }) {
    this.url = url;
    this.withCredentials = init?.withCredentials === true;
    FakeSource.made.push(this);
  }

  addEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  close(): void {
    this.closed = true;
    this.readyState = 2;
  }

  send(type: string, data?: string): void {
    if (type === 'ready') this.readyState = 1;
    for (const listener of this.listeners.get(type) ?? []) listener(data === undefined ? {} : { data });
  }

  /** The browser retries by itself after a loss (state 0), and not after an answer that is not a stream (state 2). */
  fail(permanent: boolean): void {
    this.readyState = permanent ? 2 : 0;
    this.send('error');
  }
}

function open(overrides: { realtime?: boolean } = {}) {
  FakeSource.made = [];
  const seen = { signals: [] as Signal[], up: [] as boolean[], down: 0 };
  const options = {
    url: '/api/v1/events',
    eventSource: FakeSource,
    onSignal: (signal: Signal) => void seen.signals.push(signal),
    onUp: (first: boolean) => void seen.up.push(first),
    onDown: () => void (seen.down += 1),
  };
  const close = openSignalsFor({ realtime: overrides.realtime ?? true }, options);
  return { seen, close, source: () => FakeSource.made.at(-1) };
}

describe('RT-03 what a signal makes stale', () => {
  it('RT-03 a record signal makes the list and the row of that entity stale, and no other', () => {
    expect(keysOf({ event: 'crm.deal.won', entity: 'crm.Deal', id: 'd1', version: 2 })).toEqual([
      ['list', 'crm.Deal'],
      ['row', 'crm.Deal', 'd1'],
    ]);
  });

  it('RT-03 a signal with no id makes every query of the entity stale', () => {
    expect(keysOf({ event: 'crm.deal.won', entity: 'crm.Deal' })).toEqual([
      ['list', 'crm.Deal'],
      ['row', 'crm.Deal'],
    ]);
  });

  it('RT-03 a signal that names no entity makes nothing stale: it is for a screen that listens', () => {
    expect(keysOf({ event: 'notifications.created' })).toEqual([]);
  });
});

describe('RT-03 the stream', () => {
  it('RT-03 gives each signal to the listener, ignores a frame that is not a signal and says first or after a loss', () => {
    const { seen, source } = open();
    expect(source()?.url).toBe('/api/v1/events');
    expect(source()?.withCredentials).toBe(true);
    source()?.send('ready');
    source()?.send('signal', JSON.stringify({ event: 'crm.deal.won', entity: 'crm.Deal', id: 'd1', version: 2 }));
    source()?.send('signal', 'not json');
    source()?.send('signal', JSON.stringify({ entity: 'crm.Deal' }));
    expect(seen.signals).toEqual([{ event: 'crm.deal.won', entity: 'crm.Deal', id: 'd1', version: 2 }]);
    expect(seen.up).toEqual([true]);
    // The browser reconnects by itself: the server may have sent signals meanwhile, so the next `ready` is not the first.
    source()?.fail(false);
    expect(seen.down).toBe(1);
    source()?.fail(false);
    expect(seen.down).toBe(1);
    source()?.send('ready');
    expect(seen.up).toEqual([true, false]);
  });

  it('RT-03 reset and a reconnect make every active query stale: both say that it is not the first connection', () => {
    const { seen, source } = open();
    source()?.send('ready');
    source()?.send('reset');
    expect(seen.up).toEqual([true, false]);
  });

  it('RT-02 the stream is not opened when the metadata says realtime is false', () => {
    const { seen, source, close } = open({ realtime: false });
    expect(source()).toBeUndefined();
    expect(seen.down).toBe(0);
    expect(() => close()).not.toThrow();
  });

  it('RT-02 after a 404 the client does not retry and the polls stay on', () => {
    const { seen, source } = open();
    source()?.fail(true);
    expect(seen.down).toBe(1);
    expect(seen.up).toEqual([]);
    expect(FakeSource.made).toHaveLength(1);
  });

  it('RT-02 a browser with no EventSource leaves the polls on', () => {
    const onDown = vi.fn<() => void>();
    const close = openSignals({
      url: '/x',
      onSignal: () => undefined,
      onUp: () => undefined,
      onDown,
      eventSource: undefined,
    });
    expect(onDown).toHaveBeenCalledTimes(1);
    expect(() => close()).not.toThrow();
  });

  it('RT-03 the client closes its stream when the provider unmounts, and tells nothing after', () => {
    const { seen, source, close } = open();
    source()?.send('ready');
    close();
    expect(source()?.closed).toBe(true);
    source()?.send('signal', JSON.stringify({ event: 'crm.deal.won' }));
    source()?.fail(false);
    expect(seen.signals).toEqual([]);
    expect(seen.down).toBe(0);
  });
});
