/**
 * BieberKit
 *
 * @file        packages/http/src/stream.test.ts
 * @description Tests of the streaming route: headers at once, chunks over time, a problem before the stream opens, the client leaving, back pressure and shutdown (RT-01, RT-04, RT-05).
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

import { get } from 'node:http';
import { describe, expect, it } from 'vitest';
import { HttpError } from './problem.ts';
import type { StreamWriter } from './stream.ts';
import { okRoute, testServer } from './testing.ts';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('RT-04 a streaming route', () => {
  it('RT-04 sends the headers when it opens and the first chunk before the stream ends', async () => {
    const { server } = testServer();
    const writers: StreamWriter[] = [];
    server.stream({
      url: '/api/v1/events',
      handler: (ctx) => {
        writers.push(ctx.open());
      },
    });
    const { port } = await server.listen({ port: 0, host: '127.0.0.1' });
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/events`);
    // The headers are here while the stream is still open: nothing was written and nothing ended.
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/event-stream');
    expect(response.headers.get('cache-control')).toBe('no-cache, no-transform');
    expect(response.headers.get('x-accel-buffering')).toBe('no');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('x-request-id')).not.toBeNull();
    const reader = response.body?.getReader();
    writers[0]?.write('data: one\n\n');
    const first = await reader?.read();
    expect(new TextDecoder().decode(first?.value)).toBe('data: one\n\n');
    writers[0]?.end();
    expect((await reader?.read())?.done).toBe(true);
    await server.stop({ drainMs: 0, timeoutMs: 2000 });
  });

  it('RT-01 serves the exact path, and a path under it is a 404', async () => {
    const { server } = testServer();
    server.stream({ url: '/api/v1/events', handler: (ctx) => ctx.open().end() });
    const exact = await server.inject({ method: 'GET', url: '/api/v1/events' });
    expect(exact.statusCode).toBe(200);
    const under = await server.inject({ method: 'GET', url: '/api/v1/events/other' });
    expect(under.statusCode).toBe(404);
  });

  it('RT-01 a handler that throws before open answers a problem with its status', async () => {
    const { server } = testServer();
    server.stream({
      url: '/api/v1/events',
      handler: () => {
        throw new HttpError('HTTP_UNAUTHENTICATED', 401, 'Sign in to do this.', 'Send a valid session.');
      },
    });
    const response = await server.inject({ method: 'GET', url: '/api/v1/events' });
    expect(response.statusCode).toBe(401);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(JSON.parse(response.body)).toMatchObject({ code: 'HTTP_UNAUTHENTICATED' });
  });

  it('RT-04 gives the handler the principal and the request of the pipeline, and is not in routes()', async () => {
    const { server } = testServer({
      authenticator: { authenticate: async () => ({ id: 'u1', kind: 'user' }) },
    });
    const seen: string[] = [];
    server.stream({
      url: '/api/v1/events',
      handler: (ctx) => {
        seen.push(ctx.principal?.id ?? 'none', ctx.request.path, ctx.requestId);
        ctx.open().end();
      },
    });
    await server.inject({ method: 'GET', url: '/api/v1/events?x=1' });
    expect(seen[0]).toBe('u1');
    expect(seen[1]).toBe('/api/v1/events');
    expect(seen[2]).not.toBe('');
    expect(server.routes()).toEqual([]);
  });

  it('RT-04 a client that leaves aborts ctx.signal and settles writer.closed', async () => {
    const { server } = testServer();
    const seen = { aborted: false, closed: false };
    server.stream({
      url: '/api/v1/events',
      handler: (ctx) => {
        const writer = ctx.open();
        ctx.signal.addEventListener('abort', () => {
          seen.aborted = true;
        });
        void (async () => {
          await writer.closed;
          seen.closed = true;
        })();
      },
    });
    const { port } = await server.listen({ port: 0, host: '127.0.0.1' });
    const controller = new AbortController();
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/events`, { signal: controller.signal });
    expect(response.status).toBe(200);
    controller.abort();
    for (let waited = 0; !(seen.aborted && seen.closed) && waited < 2000; waited += 20) await wait(20);
    expect(seen).toEqual({ aborted: true, closed: true });
    await server.stop({ drainMs: 0, timeoutMs: 2000 });
  });

  it('RT-04 write answers false when the client is not reading', async () => {
    const { server } = testServer();
    const writers: StreamWriter[] = [];
    server.stream({ url: '/api/v1/events', handler: (ctx) => void writers.push(ctx.open()) });
    const { port } = await server.listen({ port: 0, host: '127.0.0.1' });
    const request = get(`http://127.0.0.1:${port}/api/v1/events`, (response) => response.pause());
    for (let waited = 0; writers.length === 0 && waited < 2000; waited += 20) await wait(20);
    const chunk = 'x'.repeat(64 * 1024);
    let full = false;
    for (let n = 0; n < 400 && !full; n += 1) full = writers[0]?.write(chunk) === false;
    expect(full).toBe(true);
    request.destroy();
    await server.stop({ drainMs: 0, timeoutMs: 2000 });
  });

  it('RT-05 stop() aborts ctx.signal of an open stream and does not wait for the timeout when the handler ends it', async () => {
    const { server } = testServer();
    server.stream({
      url: '/api/v1/events',
      handler: (ctx) => {
        const writer = ctx.open();
        ctx.signal.addEventListener('abort', () => writer.end());
      },
    });
    const { port } = await server.listen({ port: 0, host: '127.0.0.1' });
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/events`);
    const reader = response.body?.getReader();
    const started = Date.now();
    const stopped = await server.stop({ drainMs: 0, timeoutMs: 10_000 });
    expect(stopped).toEqual({ timedOut: false });
    expect(Date.now() - started).toBeLessThan(3000);
    expect((await reader?.read())?.done).toBe(true);
  });

  it('RT-04 the other routes of the server are not changed by a stream', async () => {
    const { server } = testServer();
    server.stream({ url: '/api/v1/events', handler: (ctx) => ctx.open().end() });
    server.route(okRoute());
    const response = await server.inject({ method: 'GET', url: '/api/v1/test/ok' });
    expect(response.statusCode).toBe(200);
    expect(response.headers['etag']).toBeDefined();
  });
});
