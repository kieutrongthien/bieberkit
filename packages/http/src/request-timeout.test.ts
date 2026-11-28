/**
 * BieberKit
 *
 * @file        packages/http/src/request-timeout.test.ts
 * @description Tests of the time that a request has to arrive: that of the API, the longer one of a mount that takes files, and what does not count (API-05).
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

import { request as send } from 'node:http';
import { connect } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import type { HttpServer } from './server.ts';
import { okRoute, testServer } from './testing.ts';

const running: HttpServer[] = [];
afterEach(async () => {
  for (const server of running.splice(0)) await server.stop({ drainMs: 0 });
});

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** The server cuts a request that takes more than 300 ms to arrive; `/api/files` gives a file `bytesMs`. */
async function listening(bytesMs: number): Promise<number> {
  const { server } = testServer({ requestTimeoutMs: 300 });
  server.route({
    ...okRoute('/api/v1/t/slow-work'),
    method: 'POST',
    handler: async () => {
      await wait(600);
      return { ok: true };
    },
  });
  server.mount({
    prefix: '/api/files',
    bytes: { limit: 1024, timeoutMs: bytesMs },
    handler: async (request) =>
      request.headers.get('x-refuse') === null
        ? new Response(String((await request.arrayBuffer()).byteLength), { status: 200 })
        : new Response('no', { status: 403 }),
  });
  running.push(server);
  return (await server.listen({ port: 0, host: '127.0.0.1' })).port;
}

interface Sent {
  /** The status of the answer, or `undefined` when the connection ended without one. */
  readonly status: number | undefined;
  readonly body: string;
  /** How long until the connection of the request was done with. */
  readonly closedAfter: number;
}

/** A client that sends `parts` bytes one at a time, `gapMs` apart, as a slow line does. */
function slowly(
  port: number,
  path: string,
  options: { readonly parts: number; readonly gapMs: number; readonly headers?: Record<string, string> },
): Promise<Sent> {
  return new Promise((resolve) => {
    const started = Date.now();
    let status: number | undefined;
    let body = '';
    const request = send({
      host: '127.0.0.1',
      port,
      path,
      method: path.startsWith('/api/files') ? 'PUT' : 'POST',
      agent: false,
      headers: { 'content-type': 'application/json', 'content-length': String(options.parts), ...options.headers },
    });
    // A JSON object of as many bytes as there are parts.
    const payload = `{${' '.repeat(Math.max(0, options.parts - 2))}}`;
    let written = 0;
    const timer = setInterval(() => {
      if (written < options.parts) request.write(payload.charAt(written));
      written += 1;
      if (written >= options.parts) {
        clearInterval(timer);
        request.end();
      }
    }, options.gapMs);
    request.on('response', (response) => {
      status = response.statusCode;
      response.on('data', (chunk) => (body += String(chunk)));
    });
    request.on('error', () => undefined);
    request.on('close', () => {
      clearInterval(timer);
      resolve({ status, body, closedAfter: Date.now() - started });
    });
  });
}

/**
 * A client on a plain socket that goes on sending after it was answered, as an HTTP client of Node would not. It says when the
 * server ended the connection, or `limitMs` when it did not.
 */
function trickling(port: number, limitMs: number): Promise<{ answer: string; closedByServerAfter: number }> {
  return new Promise((resolve) => {
    const started = Date.now();
    let answer = '';
    const socket = connect({ host: '127.0.0.1', port });
    const done = (closedByServerAfter: number): void => {
      clearInterval(timer);
      clearTimeout(limit);
      socket.destroy();
      resolve({ answer, closedByServerAfter });
    };
    socket.write(
      'PUT /api/files/a HTTP/1.1\r\nhost: x\r\ncontent-type: image/png\r\ncontent-length: 1000\r\nx-refuse: yes\r\n\r\n',
    );
    const timer = setInterval(() => socket.write('a'), 100);
    const limit = setTimeout(() => done(limitMs), limitMs);
    socket.on('data', (chunk) => (answer += String(chunk)));
    socket.on('error', () => undefined);
    socket.once('close', () => done(Date.now() - started));
  });
}

describe('API-05 the time that a request has to arrive', () => {
  it('API-05 cuts a request of the API that takes longer, with a problem that says so', async () => {
    const port = await listening(5000);
    const sent = await slowly(port, '/api/v1/t/slow-work', { parts: 20, gapMs: 100 });
    expect(sent.status).toBe(408);
    expect(sent.body).toContain('HTTP_REQUEST_TIMEOUT');
    expect(sent.closedAfter).toBeLessThan(1500);
  });

  it('API-05 does not count what the handler takes once the request is there', async () => {
    const port = await listening(5000);
    expect((await slowly(port, '/api/v1/t/slow-work', { parts: 2, gapMs: 10 })).status).toBe(200);
  });

  it('S-01 gives a file the time of its mount, longer than that of the API, and no more', async () => {
    const port = await listening(3000);
    const sent = await slowly(port, '/api/files/a', { parts: 8, gapMs: 100 });
    expect([sent.status, sent.body]).toEqual([200, '8']);
    const short = await listening(400);
    const cut = await slowly(short, '/api/files/a', { parts: 20, gapMs: 100 });
    expect(cut.status).toBe(408);
    expect(cut.closedAfter).toBeLessThan(1500);
  });

  it('API-05 a file that is refused does not keep its connection for the time of a file', async () => {
    const port = await listening(60_000);
    const seen = await trickling(port, 3000);
    expect(seen.answer).toContain('403');
    expect(seen.closedByServerAfter).toBeLessThan(1500);
  }, 15_000);
});
