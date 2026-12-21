/**
 * BieberKit
 *
 * @file        packages/queue/src/realtime.ts
 * @description The ports of realtime signals (a sender and a source) and the publisher of the outbox that sends a signal for each row (RT-02, ADR 0059).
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

import { signalOf } from '@bieberkit/data/orm';
import type { OutboxPublisher, RealtimeSignal } from '@bieberkit/data/orm';

/** Sends the signals of the worker role to the web roles. A driver on Valkey is `createValkeyRealtime` of `@bieberkit/queue/redis`. */
export interface SignalSender {
  /** Never throws and never waits for the network: a signal that cannot be sent is lost, and a client reads again after a connect. */
  send(signal: RealtimeSignal): void;
  close(): Promise<void>;
}

/** Gives the web role the signals that the workers send. */
export interface SignalSource {
  /**
   * Calls `onSignal` for each valid signal, and `onLost` after the connection was lost and came back, because the signals of the time
   * away are gone. It answers when the subscription is made, and then the function that stops it.
   */
  subscribe(onSignal: (signal: RealtimeSignal) => void, onLost: () => void): Promise<() => Promise<void>>;
}

/**
 * The publisher of the outbox that also sends a signal for each row that makes one, after the queue took the row. A row that no job asked
 * for sends its signal too. A publisher that fails sends none, and its error stays: the row is delivered again, and so is its signal.
 */
export function withSignals(publisher: OutboxPublisher, sender: SignalSender): OutboxPublisher {
  return {
    async publish(message, trx) {
      await publisher.publish(message, trx);
      const signal = signalOf(message);
      if (signal !== undefined) sender.send(signal);
    },
  };
}
