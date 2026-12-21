/**
 * BieberKit
 *
 * @file        packages/queue/src/adapters/redis/realtime.ts
 * @description The Valkey transport of realtime signals: one pub/sub channel, a sender that never fails the dispatcher, a source that says when signals were lost (RT-02).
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

import { Redis } from 'ioredis';
import type { Logger } from '@bieberkit/core';
import type { RealtimeSignal } from '@bieberkit/data/orm';
import type { SignalSender, SignalSource } from '../../realtime.ts';

/** The part of a connection that this transport uses. A test gives one that lives in memory. */
export interface ValkeyLink {
  on(event: 'ready' | 'close', listener: () => void): unknown;
  on(event: 'error', listener: (error: Error) => void): unknown;
  on(event: 'message', listener: (channel: string, message: string) => void): unknown;
  publish(channel: string, message: string): Promise<number>;
  subscribe(channel: string): Promise<unknown>;
  quit(): Promise<unknown>;
}

export interface ValkeyRealtimeOptions {
  /** The Valkey of the queue (`REDIS_URL`). Pub/sub keeps nothing in memory, so `noeviction` is not a concern here. */
  readonly url: string;
  /** Isolates apps that share one Valkey. The channel is `<prefix>:rt`. Defaults to `bk`, as the queue does. */
  readonly prefix?: string;
  readonly logger?: Logger;
  /** Makes a connection. For tests. */
  readonly connect?: (url: string, role: 'sender' | 'source') => ValkeyLink;
}

/** Signals that wait to be sent at most. A burst above it is dropped, because a signal that is late is of no use. */
const MAX_PENDING = 1000;
const COMMAND_TIMEOUT_MS = 2000;
const retryAfter = (times: number): number => Math.min(times * 500, 30_000);

const connectTo = (url: string): ValkeyLink =>
  new Redis(url, { maxRetriesPerRequest: 1, commandTimeout: COMMAND_TIMEOUT_MS, retryStrategy: retryAfter });

const text = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined);

/** A signal from the wire, copied field by field, or `undefined` for anything else. */
function parseSignal(raw: string): RealtimeSignal | undefined {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (typeof value !== 'object' || value === null) return undefined;
  const kind: unknown = Reflect.get(value, 'kind');
  const event = text(Reflect.get(value, 'event'));
  if ((kind !== 'record' && kind !== 'person') || event === undefined) return undefined;
  const tenantId = text(Reflect.get(value, 'tenantId'));
  const entity = text(Reflect.get(value, 'entity'));
  const id = text(Reflect.get(value, 'id'));
  const toUser = text(Reflect.get(value, 'toUser'));
  const version: unknown = Reflect.get(value, 'version');
  return {
    kind,
    event,
    ...(tenantId === undefined ? {} : { tenantId }),
    ...(entity === undefined ? {} : { entity }),
    ...(id === undefined ? {} : { id }),
    ...(typeof version === 'number' && Number.isFinite(version) ? { version } : {}),
    ...(toUser === undefined ? {} : { toUser }),
  };
}

/**
 * The sender for the worker role and the source for the web role, on one pub/sub channel of Valkey. The connections are made when they
 * are first used, so a role that needs one of them opens one.
 */
export function createValkeyRealtime(options: ValkeyRealtimeOptions): { sender: SignalSender; source: SignalSource } {
  const channel = `${options.prefix ?? 'bk'}:rt`;
  const connect = options.connect ?? ((url: string) => connectTo(url));

  let publisher: ValkeyLink | undefined;
  let pending = 0;
  let down = false;
  let closed = false;

  const lost = (reason: string): void => {
    if (down) return;
    down = true;
    options.logger?.warn('realtime signals are not sent: Valkey cannot be reached', { reason });
  };

  const publishOne = async (link: ValkeyLink, message: string): Promise<void> => {
    pending += 1;
    try {
      await link.publish(channel, message);
      down = false;
    } catch (error) {
      lost(error instanceof Error ? error.message : 'the signal was refused');
    } finally {
      pending -= 1;
    }
  };

  const sender: SignalSender = {
    send(signal) {
      if (closed) return;
      if (pending >= MAX_PENDING) {
        lost('too many signals are waiting');
        return;
      }
      try {
        if (publisher === undefined) {
          publisher = connect(options.url, 'sender');
          publisher.on('error', (error) => lost(error.message));
        }
        void publishOne(publisher, JSON.stringify(signal));
      } catch (error) {
        lost(error instanceof Error ? error.message : 'the signal was refused');
      }
    },
    async close() {
      closed = true;
      const link = publisher;
      publisher = undefined;
      if (link !== undefined) await link.quit().catch(() => undefined);
    },
  };

  const source: SignalSource = {
    async subscribe(onSignal, onLost) {
      const link = connect(options.url, 'source');
      let wasReady = false;
      let away = false;
      let warnedBad = false;
      let subscribed = false;
      let subscribing = false;
      let refused = false;
      // ioredis refuses a command after one retry while Valkey cannot be reached. The web role must still start, so a refusal is a
      // warning and the subscription is made again when the connection is ready (RT-02).
      const join = async (): Promise<void> => {
        if (subscribed || subscribing) return;
        subscribing = true;
        try {
          await link.subscribe(channel);
          subscribed = true;
          // What was sent while it was not subscribed is gone.
          if (refused) {
            refused = false;
            onLost();
          }
        } catch (error) {
          refused = true;
          options.logger?.warn('realtime signals are not received', {
            reason: error instanceof Error ? error.message : String(error),
          });
        } finally {
          subscribing = false;
        }
      };
      link.on('error', (error) => options.logger?.warn('realtime signals are not received', { reason: error.message }));
      link.on('close', () => {
        if (wasReady) away = true;
      });
      link.on('ready', () => {
        wasReady = true;
        void join();
        if (!away) return;
        away = false;
        onLost();
      });
      link.on('message', (from, raw) => {
        if (from !== channel) return;
        const signal = parseSignal(raw);
        if (signal === undefined) {
          if (!warnedBad) options.logger?.warn('a message of the realtime channel was ignored', { channel });
          warnedBad = true;
          return;
        }
        warnedBad = false;
        onSignal(signal);
      });
      await join();
      return async () => {
        await link.quit().catch(() => undefined);
      };
    },
  };

  return { sender, source };
}
