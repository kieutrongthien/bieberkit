/**
 * BieberKit
 *
 * @file        packages/admin-core/src/realtime.ts
 * @description The client of realtime signals over Server-Sent Events: which queries a signal makes stale, and a stream that tells when it is up or down (RT-02, RT-03).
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

/** What the server tells (ADR 0059): which kind of change and, for a record, which one. Never the data of it. */
export interface Signal {
  readonly event: string;
  readonly entity?: string;
  readonly id?: string;
  readonly version?: number;
}

/** What a stream gives the client: the part of `EventSource` that it uses, so that a test or another runtime can stand in. */
export interface SignalStream {
  readonly readyState: number;
  addEventListener(type: string, listener: (event: { readonly data?: unknown }) => void): void;
  close(): void;
}

export type SignalStreamConstructor = new (url: string, init?: { readonly withCredentials?: boolean }) => SignalStream;

export interface SignalOptions {
  readonly url: string;
  /** Defaults to the `EventSource` of the browser. A browser without one leaves the polls on. */
  readonly eventSource?: SignalStreamConstructor | undefined;
  onSignal(signal: Signal): void;
  /**
   * The stream is open. `first` is `true` for the first time. It is `false` after the stream was lost and after a `reset`, when signals
   * may have been missed: what is on the screen must be read again.
   */
  onUp(first: boolean): void;
  /** The stream is not open: lost (the browser tries again by itself) or refused (it does not). The polls of the screens run meanwhile. */
  onDown(): void;
}

/** Reads one signal; a frame that is not one is ignored. */
function parse(data: unknown): Signal | undefined {
  if (typeof data !== 'string') return undefined;
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    return undefined;
  }
  if (typeof value !== 'object' || value === null) return undefined;
  const field = (key: string): unknown => Object.getOwnPropertyDescriptor(value, key)?.value;
  const [event, entity, id, version] = [field('event'), field('entity'), field('id'), field('version')];
  if (typeof event !== 'string' || event === '') return undefined;
  return {
    event,
    ...(typeof entity === 'string' ? { entity } : {}),
    ...(typeof id === 'string' ? { id } : {}),
    ...(typeof version === 'number' ? { version } : {}),
  };
}

/**
 * Opens the stream of signals and answers the function that closes it. After it is closed nothing is told. The browser reconnects by
 * itself after a loss, with the pause that the server asked for; after an answer that is not a stream (404 when realtime is off, 401)
 * it does not, and this client does not open another, so the polls stay on.
 */
export function openSignals(options: SignalOptions): () => void {
  const Stream: SignalStreamConstructor | undefined =
    'eventSource' in options
      ? options.eventSource
      : (globalThis as { EventSource?: SignalStreamConstructor }).EventSource;
  if (Stream === undefined) {
    options.onDown();
    return () => undefined;
  }
  const stream = new Stream(options.url, { withCredentials: true });
  let closed = false;
  let state: 'connecting' | 'up' | 'down' = 'connecting';
  let lost = false;
  stream.addEventListener('ready', () => {
    if (closed) return;
    const first = !lost;
    state = 'up';
    options.onUp(first);
  });
  stream.addEventListener('signal', (event) => {
    if (closed) return;
    const signal = parse(event.data);
    if (signal !== undefined) options.onSignal(signal);
  });
  // The server says that its queue for this stream overflowed: the client does not know what it missed.
  stream.addEventListener('reset', () => {
    if (!closed) options.onUp(false);
  });
  stream.addEventListener('error', () => {
    if (closed) return;
    lost = true;
    if (state === 'down') return;
    state = 'down';
    options.onDown();
  });
  return () => {
    closed = true;
    stream.close();
  };
}

/** Opens the stream only when the metadata says that the server has one (RT-02, RT-03). */
export function openSignalsFor(meta: { readonly realtime?: boolean }, options: SignalOptions): () => void {
  if (meta.realtime !== true) return () => undefined;
  return openSignals(options);
}

/**
 * The queries that a signal makes stale: the lists of the entity and the row that it names, or every row of the entity when it names
 * none. A signal for a person, with no entity, makes none stale: a screen that listens for it reads again (RT-03).
 */
export function keysOf(signal: Signal): readonly (readonly unknown[])[] {
  if (signal.entity === undefined) return [];
  return signal.id === undefined
    ? [
        ['list', signal.entity],
        ['row', signal.entity],
      ]
    : [
        ['list', signal.entity],
        ['row', signal.entity, signal.id],
      ];
}
