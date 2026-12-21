/**
 * BieberKit
 *
 * @file        packages/mcp/src/protocol.test.ts
 * @description Tests of the MCP protocol of @bieberkit/mcp: initialize, ping, tools/list, tools/call and the errors of JSON-RPC.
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

import { describe, expect, it } from 'vitest';
import { BkError } from '@bieberkit/core';
import { createMcpServer } from './protocol.ts';
import type { McpTool } from './protocol.ts';

const echo: McpTool = {
  name: 'echo',
  description: 'Answers what it is given.',
  inputSchema: {
    type: 'object',
    properties: { text: { type: 'string' }, times: { type: 'number' }, mode: { type: 'string', enum: ['a', 'b'] } },
    required: ['text'],
  },
  run: (args) => ({ said: args['text'], times: args['times'] ?? 1 }),
};
const fails: McpTool = {
  name: 'fails',
  description: 'Always fails.',
  inputSchema: { type: 'object', properties: {} },
  run: () => {
    throw new BkError('It broke.', { code: 'BK_TEST', fix: 'Try again.' });
  },
};
const big: McpTool = {
  name: 'big',
  description: 'Answers a lot.',
  inputSchema: { type: 'object', properties: {} },
  run: () => 'x'.repeat(500),
};

const server = createMcpServer({ name: 'demo', version: '1.2.3', tools: [echo, fails, big], maxOutput: 200 });
const call = (method: string, params?: unknown, id: number | string = 1) =>
  server.handle({ jsonrpc: '2.0', id, method, ...(params === undefined ? {} : { params }) });

describe('MCP-01 the protocol', () => {
  it('MCP-01 initialize answers the version that it speaks, its tools capability and who it is', async () => {
    const reply = await call('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'x', version: '1' },
    });
    expect(reply).toEqual({
      jsonrpc: '2.0',
      id: 1,
      result: {
        protocolVersion: '2025-06-18',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'demo', version: '1.2.3' },
        instructions: expect.any(String),
      },
    });
  });

  it('MCP-01 initialize answers its latest version to a client that asks for one that it does not know', async () => {
    const reply = await call('initialize', { protocolVersion: '1999-01-01' });
    expect(Object(Object(reply).result).protocolVersion).toBe('2025-06-18');
  });

  it('MCP-01 answers ping, and a notification gets no answer', async () => {
    expect(await call('ping')).toEqual({ jsonrpc: '2.0', id: 1, result: {} });
    expect(await server.handle({ jsonrpc: '2.0', method: 'notifications/initialized' })).toBeUndefined();
  });

  it('MCP-01 tools/list gives the name, the description and the input schema of each tool', async () => {
    const reply = Object(await call('tools/list'));
    expect(reply.result.tools.map((tool: { name: string }) => tool.name)).toEqual(['echo', 'fails', 'big']);
    expect(reply.result.tools[0]).toEqual({
      name: 'echo',
      description: echo.description,
      inputSchema: echo.inputSchema,
    });
  });

  it('MCP-01 an unknown method is -32601, a message that is not JSON-RPC is -32600, and a batch is refused', async () => {
    expect(Object(await call('resources/list')).error.code).toBe(-32601);
    expect(Object(await server.handle({ hello: 1 })).error.code).toBe(-32600);
    expect(Object(await server.handle([{ jsonrpc: '2.0', id: 1, method: 'ping' }])).error.code).toBe(-32600);
  });
});

const text = (reply: unknown): string => Object(Object(reply).result).content[0].text;

describe('MCP-04 the tools', () => {
  it('MCP-04 tools/call runs the tool and answers its value as JSON text', async () => {
    const reply = await call('tools/call', { name: 'echo', arguments: { text: 'hi', times: 2 } });
    expect(JSON.parse(text(reply))).toEqual({ said: 'hi', times: 2 });
    expect(Object(Object(reply).result).isError).toBeUndefined();
  });

  it('MCP-04 refuses arguments that the schema does not allow, with -32602 and the reason', async () => {
    for (const args of [
      {},
      { text: 5 },
      { text: 'a', times: 'x' },
      { text: 'a', mode: 'c' },
      { text: 'a', other: 1 },
    ]) {
      const reply = Object(await call('tools/call', { name: 'echo', arguments: args }));
      expect(reply.error.code).toBe(-32602);
      expect(reply.error.message.length).toBeGreaterThan(10);
    }
  });

  it('MCP-04 an unknown tool is -32602', async () => {
    expect(Object(await call('tools/call', { name: 'nope' })).error.code).toBe(-32602);
  });

  it('MCP-04 a tool that throws answers isError with the code and the fix, and never the stack', async () => {
    const reply = Object(await call('tools/call', { name: 'fails', arguments: {} }));
    expect(reply.result.isError).toBe(true);
    expect(reply.result.content[0].text).toContain('BK_TEST');
    expect(reply.result.content[0].text).toContain('Try again.');
    expect(reply.result.content[0].text).not.toContain('at ');
  });

  it('MCP-04 cuts an answer above the limit and says so', async () => {
    const reply = await call('tools/call', { name: 'big', arguments: {} });
    expect(text(reply).length).toBeLessThan(400);
    expect(text(reply)).toContain('cut');
  });
});
