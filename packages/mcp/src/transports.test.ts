/**
 * BieberKit
 *
 * @file        packages/mcp/src/transports.test.ts
 * @description Tests of the transports of @bieberkit/mcp: stdio, and HTTP that serves only the machine that it runs on.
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

import { request } from 'node:http';
import { PassThrough } from 'node:stream';
import { afterEach, describe, expect, it } from 'vitest';
import { createMcpServer } from './protocol.ts';
import { serveHttp, serveStdio } from './transports.ts';
import type { McpHttp } from './transports.ts';

const server = createMcpServer({
  name: 'demo',
  version: '1.0.0',
  tools: [{ name: 'one', description: 'One.', inputSchema: { type: 'object', properties: {} }, run: () => 1 }],
});

const open: McpHttp[] = [];
afterEach(async () => {
  for (const http of open.splice(0)) await http.close();
});

describe('MCP-02 stdio', () => {
  it('MCP-02 answers one line for each request, none for a notification, and -32700 for a line that is not JSON', async () => {
    const input = new PassThrough();
    const output = new PassThrough();
    const done = serveStdio({ server, input, output });
    input.write('{"jsonrpc":"2.0","id":1,"method":"ping"}\n');
    input.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
    input.write('not json\n');
    input.write('{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"one","arguments":{}}}\n');
    input.end();
    await done;
    output.end();
    const lines = (await output.toArray())
      .join('')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    expect(lines).toHaveLength(3);
    expect(lines[0]).toEqual({ jsonrpc: '2.0', id: 1, result: {} });
    expect(lines[1].error.code).toBe(-32700);
    expect(lines[2].result.content[0].text).toBe('1');
  });
});

interface Reply {
  readonly status: number;
  readonly body: string;
}

function post(
  port: number,
  headers: Record<string, string>,
  body = '{"jsonrpc":"2.0","id":1,"method":"ping"}',
  method = 'POST',
  path = '/mcp',
): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const req = request(
      { host: '127.0.0.1', port, path, method, headers: { 'content-type': 'application/json', ...headers } },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') }));
      },
    );
    req.on('error', reject);
    req.end(method === 'POST' ? body : undefined);
  });
}

describe('AI-04 HTTP binds only to the machine that it runs on', () => {
  it('AI-04 answers a request on 127.0.0.1', async () => {
    const http = await serveHttp({ server, port: 0 });
    open.push(http);
    expect(http.host).toBe('127.0.0.1');
    const reply = await post(http.port, {});
    expect(reply.status).toBe(200);
    expect(JSON.parse(reply.body)).toEqual({ jsonrpc: '2.0', id: 1, result: {} });
  });

  it('AI-04 refuses to listen on an address that is not the machine itself, with BK_MCP_HOST_NOT_LOCAL', async () => {
    for (const host of ['0.0.0.0', '::', '192.168.1.5', 'example.com']) {
      await expect(serveHttp({ server, port: 0, host })).rejects.toMatchObject({ code: 'BK_MCP_HOST_NOT_LOCAL' });
    }
  });

  it('AI-04 refuses a request whose Host or Origin is not local (DNS rebinding)', async () => {
    const http = await serveHttp({ server, port: 0 });
    open.push(http);
    expect((await post(http.port, { host: 'evil.example' })).status).toBe(403);
    expect((await post(http.port, { host: `localhost:${http.port}`, origin: 'https://evil.example' })).status).toBe(
      403,
    );
    expect((await post(http.port, { host: `localhost:${http.port}`, origin: 'http://localhost:3000' })).status).toBe(
      200,
    );
  });

  it('MCP-02 serves only POST /mcp, answers a notification with 202, and refuses a body that is too large', async () => {
    const http = await serveHttp({ server, port: 0 });
    open.push(http);
    expect((await post(http.port, {}, '', 'GET')).status).toBe(405);
    expect((await post(http.port, {}, undefined, 'POST', '/other')).status).toBe(404);
    expect((await post(http.port, {}, '{"jsonrpc":"2.0","method":"notifications/initialized"}')).status).toBe(202);
    expect((await post(http.port, {}, 'x'.repeat(2_000_000))).status).toBe(413);
    expect((await post(http.port, {}, 'not json')).status).toBe(400);
  });
});
