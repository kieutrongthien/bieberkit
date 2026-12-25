/**
 * BieberKit
 *
 * @file        packages/http/src/realtime.ts
 * @description The realtime hub: the streams of /api/v1/events and the rule of who gets which signal, with the right checked again for each one (RT-01 to RT-05, ADR 0059).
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
import type { Logger } from '@bieberkit/core';
import type { RealtimeSignal } from '@bieberkit/data/orm';
import { HttpError } from './problem.ts';
import type { AccessAnswer, Authenticator, Authorizer, Principal, RequestInfo } from './ports.ts';
import type { HttpServer } from './server.ts';
import type { StreamContext, StreamWriter } from './stream.ts';

/** Where the signals come from: the Valkey source of `@bieberkit/queue/redis`, seen through a port so that this package holds no driver. */
export interface RealtimeSource {
  subscribe(onSignal: (signal: RealtimeSignal) => void, onLost: () => void): Promise<() => Promise<void>>;
}

export interface RealtimeLimits {
  /** Streams for each person. Defaults to 10. */
  readonly perPerson?: number;
  /** Streams for the process. Defaults to 2,000. */
  readonly perProcess?: number;
  /** Signals that wait for a stream before it is given one `reset`. Defaults to 200. */
  readonly queued?: number;
  /** The same event, entity and id inside this window is one signal. Defaults to 250 ms. */
  readonly coalesceMs?: number;
  /** A quiet stream gets a ping after this time. Defaults to 25 s. */
  readonly heartbeatMs?: number;
}

export interface RealtimeHubOptions {
  /** `undefined` when realtime is off (no Valkey): the route then answers `REALTIME_OFF` and the admin polls (RT-02). */
  readonly source: RealtimeSource | undefined;
  readonly authorizer: Authorizer;
  /** Asked again at each ping, so that a session that ended closes its stream. */
  readonly authenticator?: Authenticator;
  /**
   * The tenant of a project with one tenant (CFG-11). It is that of an event that has none, and a stream that names none gets its
   * signals; the rights of such a stream are still asked with no tenant. Without it, such an event reaches only those streams that
   * have no tenant either.
   */
  readonly defaultTenant?: () => string | undefined;
  readonly limits?: RealtimeLimits;
  readonly now?: () => number;
  readonly random?: () => number;
  readonly logger?: Logger;
}

export interface RealtimeHub {
  /** Adds `GET /api/v1/events` and starts to listen for signals. */
  mount(server: Pick<HttpServer, 'stream'>): void;
  /** Resolves when the subscription to the source is made. */
  readonly ready: Promise<void>;
  /** Tells every stream to go, with a retry hint, and ends it (RT-05). Streams that open afterwards are told the same. */
  closeStreams(): void;
  readonly streams: number;
  close(): Promise<void>;
}

/** What a stream is sent for a signal. It never holds the payload, the tenant or who it is for. */
interface Frame {
  readonly event: string;
  readonly entity?: string;
  readonly id?: string;
  readonly version?: number;
}

interface Stream {
  readonly principal: Principal;
  /** Which signals the stream gets: those of the tenant that its request named, else of the default one. */
  readonly tenantId: string | undefined;
  /** The tenant that the request named. The rights are asked in it, as a route asks them, so none in a project with one tenant. */
  readonly requestTenantId: string | undefined;
  readonly request: RequestInfo;
  readonly writer: StreamWriter;
  readonly pending: Map<string, Frame>;
  overflow: boolean;
  flushTimer: ReturnType<typeof setTimeout> | undefined;
  lastWrite: number;
  /** When the authenticator was last asked about the session of the stream, or is being asked. */
  checkedAt: number;
  strikes: number;
  closed: boolean;
}

const URL_OF_EVENTS = '/api/v1/events';
const DEFAULTS = { perPerson: 10, perProcess: 2000, queued: 200, coalesceMs: 250, heartbeatMs: 25_000 } as const;
const RETRY_FROM_MS = 1000;
const RETRY_SPREAD_MS = 3000;
/** A stream that refuses this many flushes in a row is not reading, and is closed. */
const MAX_STRIKES = 2;

const sse = (event: string, data: unknown, retry?: number): string =>
  `event: ${event}\n${retry === undefined ? '' : `retry: ${retry}\n`}data: ${JSON.stringify(data)}\n\n`;

/** `whole`: the record. `entity`: only which entity changed, for a reader that may see some rows. `none`: only the event. */
function frameOf(signal: RealtimeSignal, show: 'whole' | 'entity' | 'none'): Frame {
  return {
    event: signal.event,
    ...(show !== 'none' && signal.entity !== undefined ? { entity: signal.entity } : {}),
    ...(show === 'whole' && signal.id !== undefined ? { id: signal.id } : {}),
    ...(show === 'whole' && signal.version !== undefined ? { version: signal.version } : {}),
  };
}

export function createRealtimeHub(options: RealtimeHubOptions): RealtimeHub {
  const limits = { ...DEFAULTS, ...options.limits };
  const now = options.now ?? Date.now;
  const random = options.random ?? Math.random;
  const streams = new Set<Stream>();
  const byPerson = new Map<string, Set<Stream>>();
  let tick: ReturnType<typeof setInterval> | undefined;
  let closing = false;
  let ready: Promise<void> = Promise.resolve();
  let unsubscribe: (() => Promise<void>) | undefined;
  let checks = 0;

  const drop = (stream: Stream): void => {
    if (stream.closed) return;
    stream.closed = true;
    if (stream.flushTimer !== undefined) clearTimeout(stream.flushTimer);
    stream.flushTimer = undefined;
    stream.pending.clear();
    streams.delete(stream);
    const own = byPerson.get(stream.principal.id);
    own?.delete(stream);
    if (own?.size === 0) byPerson.delete(stream.principal.id);
    if (streams.size === 0 && tick !== undefined) {
      clearInterval(tick);
      tick = undefined;
    }
    stream.writer.end();
  };

  /** One write. A client that is not reading answers `false`, and the data waits in its connection. */
  const write = (stream: Stream, text: string): boolean => {
    stream.lastWrite = now();
    return stream.writer.write(text);
  };

  const bye = (stream: Stream): void => {
    const retry = RETRY_FROM_MS + Math.floor(random() * RETRY_SPREAD_MS);
    write(stream, sse('bye', {}, retry));
    drop(stream);
  };

  const flush = (stream: Stream): void => {
    stream.flushTimer = undefined;
    if (stream.closed) return;
    let kept = true;
    if (stream.overflow) {
      stream.overflow = false;
      stream.pending.clear();
      kept = write(stream, sse('reset', {}));
    } else {
      const frames = [...stream.pending.values()];
      stream.pending.clear();
      for (const frame of frames) kept = write(stream, sse('signal', frame)) && kept;
    }
    stream.strikes = kept ? 0 : stream.strikes + 1;
    if (stream.strikes >= MAX_STRIKES) drop(stream);
  };

  const enqueue = (stream: Stream, frame: Frame): void => {
    if (stream.closed || stream.overflow) return;
    const key = `${frame.event}|${frame.entity ?? ''}|${frame.id ?? ''}`;
    const known = stream.pending.get(key);
    if (known !== undefined) {
      // The same thing changed again inside the window: the newest version stands, where the first one was.
      if ((frame.version ?? 0) >= (known.version ?? 0)) stream.pending.set(key, frame);
    } else if (stream.pending.size >= limits.queued) {
      stream.overflow = true;
      stream.pending.clear();
    } else {
      stream.pending.set(key, frame);
    }
    stream.flushTimer ??= setTimeout(() => flush(stream), limits.coalesceMs);
  };

  /** The right to read `entity`, asked on a request context of its own: the authorizer keeps an ability for the life of a request id. */
  const mayRead = async (stream: Stream, entity: string): Promise<AccessAnswer | undefined> => {
    const authorizer = options.authorizer;
    if (authorizer.access === undefined) return undefined;
    checks += 1;
    const context = {
      requestId: `realtime-${checks}`,
      userId: stream.principal.id,
      ...(stream.requestTenantId === undefined ? {} : { tenantId: stream.requestTenantId }),
    };
    try {
      return await requestContext.run(context, () =>
        authorizer.access?.(stream.principal, entity, 'read', stream.request),
      );
    } catch (error) {
      options.logger?.warn('the right to a realtime signal could not be checked', {
        reason: error instanceof Error ? error.message : String(error),
      });
      return undefined;
    }
  };

  const dispatch = async (signal: RealtimeSignal): Promise<void> => {
    const tenant = signal.tenantId ?? options.defaultTenant?.();
    if (signal.kind === 'person') {
      if (signal.toUser === undefined) return;
      const whole = signal.entity !== undefined && signal.id !== undefined;
      for (const stream of byPerson.get(signal.toUser) ?? []) {
        if (stream.tenantId === tenant) enqueue(stream, frameOf(signal, whole ? 'whole' : 'none'));
      }
      return;
    }
    if (signal.entity === undefined || signal.id === undefined) return;
    const entity = signal.entity;
    // One question for a person and a tenant of the rights and an entity, for every stream that the person has open.
    const asked = new Map<string, Promise<AccessAnswer | undefined>>();
    await Promise.all(
      [...streams]
        .filter((stream) => stream.tenantId === tenant)
        .map(async (stream) => {
          const key = `${stream.principal.id}|${stream.requestTenantId ?? ''}`;
          let answer = asked.get(key);
          if (answer === undefined) {
            answer = mayRead(stream, entity);
            asked.set(key, answer);
          }
          const found = await answer;
          if (found?.allowed !== true) return;
          // A right that holds only for some rows must not say which row changed: the stream learns that the entity did.
          enqueue(stream, frameOf(signal, found.scope === undefined ? 'whole' : 'entity'));
        }),
    );
  };

  const lostAll = (): void => {
    for (const stream of streams) {
      stream.pending.clear();
      stream.overflow = false;
      if (!write(stream, sse('reset', {}))) stream.strikes += 1;
      if (stream.strikes >= MAX_STRIKES) drop(stream);
    }
  };

  /** Whether the session of the stream still stands. It closes a stream whose session ended (RT-01). */
  const stillSignedIn = async (stream: Stream): Promise<boolean> => {
    if (options.authenticator === undefined) return true;
    let who: Principal | undefined;
    try {
      who = await options.authenticator.authenticate(stream.request);
    } catch {
      // The session store may be busy: the stream stays until the next check.
      return true;
    }
    if (who !== undefined && who.id === stream.principal.id) return true;
    if (!stream.closed) bye(stream);
    return false;
  };

  /** The session is asked for at every heartbeat, on a busy stream too. Only a quiet stream gets a ping. */
  const beat = async (stream: Stream): Promise<void> => {
    if (now() - stream.checkedAt >= limits.heartbeatMs) {
      stream.checkedAt = now();
      if (!(await stillSignedIn(stream))) return;
    }
    if (stream.closed || now() - stream.lastWrite < limits.heartbeatMs) return;
    if (!write(stream, ': ping\n\n')) stream.strikes += 1;
    if (stream.strikes >= MAX_STRIKES) drop(stream);
  };

  const ensureTick = (): void => {
    if (tick !== undefined) return;
    // Both are measured against the heartbeat, and looked at often, so that a ping is at most a few seconds late.
    tick = setInterval(
      () => {
        for (const stream of streams) void beat(stream);
      },
      Math.min(limits.heartbeatMs, 5000),
    );
    tick.unref();
  };

  const open = (context: StreamContext): void => {
    if (options.source === undefined) {
      throw new HttpError(
        'REALTIME_OFF',
        404,
        'Realtime is off.',
        'Set REDIS_URL for the web and worker roles, or let the admin poll.',
      );
    }
    const principal = context.principal;
    if (principal === undefined)
      throw new HttpError('HTTP_UNAUTHENTICATED', 401, 'Sign in to do this.', 'Send a valid session.');
    if (principal.kind !== 'user') {
      throw new HttpError(
        'HTTP_FORBIDDEN',
        403,
        'A stream of events is for a person with a session.',
        'Use the API to read, with a key.',
      );
    }
    if ((byPerson.get(principal.id)?.size ?? 0) >= limits.perPerson || streams.size >= limits.perProcess) {
      throw new HttpError(
        'REALTIME_TOO_MANY',
        429,
        'There are too many streams open.',
        `Close another tab; at most ${limits.perPerson} streams for each person.`,
        { 'retry-after': '5' },
      );
    }
    const writer = context.open();
    const stream: Stream = {
      principal,
      // A project with one tenant names none on a request. Its records are of the default tenant, so its streams get that one's
      // signals, while its roles are those of a request with no tenant (CFG-11, ADR 0041).
      tenantId: context.tenantId ?? options.defaultTenant?.(),
      requestTenantId: context.tenantId,
      request: context.request,
      writer,
      pending: new Map(),
      overflow: false,
      flushTimer: undefined,
      lastWrite: now(),
      checkedAt: now(),
      strikes: 0,
      closed: false,
    };
    streams.add(stream);
    const own = byPerson.get(principal.id) ?? new Set<Stream>();
    own.add(stream);
    byPerson.set(principal.id, own);
    context.signal.addEventListener('abort', () => drop(stream), { once: true });
    void (async () => {
      await writer.closed;
      drop(stream);
    })();
    if (closing) {
      bye(stream);
      return;
    }
    write(stream, sse('ready', {}));
    ensureTick();
  };

  return {
    mount(server) {
      server.stream({ url: URL_OF_EVENTS, handler: (context) => open(context) });
      if (options.source === undefined) return;
      const source = options.source;
      ready = (async () => {
        try {
          unsubscribe = await source.subscribe((signal) => void dispatch(signal), lostAll);
        } catch (error) {
          options.logger?.warn('realtime signals are not received', {
            reason: error instanceof Error ? error.message : String(error),
          });
        }
      })();
    },
    get ready() {
      return ready;
    },
    closeStreams() {
      closing = true;
      for (const stream of streams) bye(stream);
    },
    get streams() {
      return streams.size;
    },
    async close() {
      closing = true;
      for (const stream of streams) bye(stream);
      // A subscription that is still being made is stopped when it is made, or its connection would keep the process alive.
      await ready;
      await unsubscribe?.();
    },
  };
}
