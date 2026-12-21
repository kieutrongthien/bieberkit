/**
 * BieberKit
 *
 * @file        packages/queue/src/realtime.test.ts
 * @description Tests of withSignals: the publisher of the outbox that also sends a realtime signal for each row (RT-02).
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

import type { OutboxMessage, OutboxPublisher, RealtimeSignal } from '@bieberkit/data/orm';
import { describe, expect, it } from 'vitest';
import { withSignals } from './realtime.ts';
import type { SignalSender } from './realtime.ts';

const RECORD = '0191a2b3-0000-7000-8000-000000000003';

function row(extra: Partial<OutboxMessage>): OutboxMessage {
  return {
    id: '0191a2b3-0000-7000-8000-000000000009',
    jobId: 'ob-1',
    name: 'crm.deal.won',
    version: 1,
    payload: {},
    createdAt: new Date(0),
    ...extra,
  };
}

function recorders(options: { innerFails?: boolean } = {}) {
  const order: string[] = [];
  const signals: RealtimeSignal[] = [];
  const inner: OutboxPublisher = {
    publish: async () => {
      order.push('inner');
      if (options.innerFails === true) throw new Error('queue is down');
    },
  };
  const sender: SignalSender = {
    send: (signal) => {
      order.push('signal');
      signals.push(signal);
    },
    close: async () => undefined,
  };
  return { order, signals, publisher: withSignals(inner, sender) };
}

// The wrapper passes the transaction on and never reads it, so the tests have none.
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const NO_TRX = undefined as never;

describe('RT-02 withSignals', () => {
  it('RT-02 hands the row to the inner publisher first, then sends the signal', async () => {
    const { order, signals, publisher } = recorders();
    await publisher.publish(row({ entity: 'crm.Deal', recordId: RECORD, recordVersion: 3 }), NO_TRX);
    expect(order).toEqual(['inner', 'signal']);
    expect(signals).toEqual([{ kind: 'record', event: 'crm.deal.won', entity: 'crm.Deal', id: RECORD, version: 3 }]);
  });

  it('RT-02 a failing inner publisher sends no signal and keeps its error', async () => {
    const { signals, publisher } = recorders({ innerFails: true });
    await expect(publisher.publish(row({ entity: 'crm.Deal', recordId: RECORD }), NO_TRX)).rejects.toThrow(
      'queue is down',
    );
    expect(signals).toEqual([]);
  });

  it('RT-02 a row that no job asked for still sends its signal, and a silent row sends none', async () => {
    const { signals, publisher } = recorders();
    await publisher.publish(row({ name: 'nobody.listens', entity: 'a.B', recordId: RECORD }), NO_TRX);
    await publisher.publish(row({ name: 'silent.event' }), NO_TRX);
    expect(signals.map((signal) => signal.event)).toEqual(['nobody.listens']);
  });
});
