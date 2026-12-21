/**
 * BieberKit
 *
 * @file        packages/mcp/src/protocol.ts
 * @description The MCP protocol over JSON-RPC 2.0: initialize, ping, tools/list and tools/call, with the arguments of a tool checked against its schema.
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

import { BkError } from '@bieberkit/core';

/** The subset of JSON Schema that a tool uses for its arguments: an object whose properties are text, numbers, booleans or one of a list. */
export interface ToolSchema {
  readonly type: 'object';
  readonly properties: Readonly<
    Record<
      string,
      {
        readonly type: 'string' | 'number' | 'boolean';
        readonly description?: string;
        readonly enum?: readonly string[];
      }
    >
  >;
  readonly required?: readonly string[];
}

/** One thing that an agent can ask. A tool reads, and it never writes to the project or the database (MCP-04). */
export interface McpTool {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: ToolSchema;
  run(args: Readonly<Record<string, unknown>>): unknown;
}

export interface McpServerOptions {
  readonly name: string;
  readonly version: string;
  readonly tools: readonly McpTool[];
  /** The longest answer of a tool, in characters. Longer is cut and says so. Default 100 000. */
  readonly maxOutput?: number;
  /** What the server tells a client about itself. */
  readonly instructions?: string;
}

export interface JsonRpcResponse {
  readonly jsonrpc: '2.0';
  readonly id: number | string | null;
  readonly result?: unknown;
  readonly error?: { readonly code: number; readonly message: string };
}

export interface McpServer {
  /** Answers one message, or `undefined` for a notification. */
  handle(message: unknown): Promise<JsonRpcResponse | undefined>;
}

/** The versions of the protocol that this server speaks, the latest first. */
export const PROTOCOL_VERSIONS: readonly string[] = ['2025-06-18', '2025-03-26', '2024-11-05'];

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const reply = (id: number | string | null, result: unknown): JsonRpcResponse => ({ jsonrpc: '2.0', id, result });
const failure = (id: number | string | null, code: number, message: string): JsonRpcResponse => ({
  jsonrpc: '2.0',
  id,
  error: { code, message },
});

/** What is wrong with the arguments, or `undefined` when the schema allows them. */
export function problemWith(schema: ToolSchema, args: Readonly<Record<string, unknown>>): string | undefined {
  for (const name of schema.required ?? []) {
    if (args[name] === undefined) return `The argument ${name} is required.`;
  }
  for (const [name, value] of Object.entries(args)) {
    const property = schema.properties[name];
    if (property === undefined) {
      return `The argument ${name} is not one of: ${Object.keys(schema.properties).join(', ') || 'none'}.`;
    }
    if (typeof value !== property.type) return `The argument ${name} must be ${property.type}.`;
    if (property.enum !== undefined && !property.enum.includes(String(value))) {
      return `The argument ${name} must be one of: ${property.enum.join(', ')}.`;
    }
  }
  return undefined;
}

const DEFAULT_MAX = 100_000;

function textOf(value: unknown, max: number): string {
  const text = typeof value === 'string' ? value : (JSON.stringify(value, null, 2) ?? 'null');
  return text.length <= max ? text : `${text.slice(0, max)}\n[The answer was cut at ${max} characters. Ask for less.]`;
}

function describeError(error: unknown): string {
  if (error instanceof BkError)
    return `${error.code}: ${error.safeMessage}${error.fix === '' ? '' : ` Fix: ${error.fix}`}`;
  return error instanceof Error ? error.message : String(error);
}

export function createMcpServer(options: McpServerOptions): McpServer {
  const tools = new Map(options.tools.map((tool) => [tool.name, tool]));
  const max = options.maxOutput ?? DEFAULT_MAX;

  async function call(id: number | string | null, params: unknown): Promise<JsonRpcResponse> {
    const name = isObject(params) ? params['name'] : undefined;
    const tool = typeof name === 'string' ? tools.get(name) : undefined;
    if (tool === undefined) {
      return failure(id, -32602, `There is no tool ${String(name)}. tools/list names them.`);
    }
    const args = isObject(params) && isObject(params['arguments']) ? params['arguments'] : {};
    const problem = problemWith(tool.inputSchema, args);
    if (problem !== undefined) return failure(id, -32602, problem);
    try {
      return reply(id, { content: [{ type: 'text', text: textOf(await tool.run(args), max) }] });
    } catch (error) {
      return reply(id, { isError: true, content: [{ type: 'text', text: describeError(error) }] });
    }
  }

  return {
    async handle(message) {
      if (!isObject(message) || message['jsonrpc'] !== '2.0' || typeof message['method'] !== 'string') {
        return failure(null, -32600, 'The message is not a JSON-RPC 2.0 request. A batch is not accepted.');
      }
      const id = message['id'];
      if (id === undefined) return undefined;
      if (typeof id !== 'string' && typeof id !== 'number')
        return failure(null, -32600, 'The id is a string or a number.');
      switch (message['method']) {
        case 'initialize': {
          const asked = isObject(message['params']) ? message['params']['protocolVersion'] : undefined;
          return reply(id, {
            protocolVersion: PROTOCOL_VERSIONS.find((version) => version === asked) ?? PROTOCOL_VERSIONS[0],
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: options.name, version: options.version },
            instructions:
              options.instructions ??
              'Tools that read the definitions of this project. They never change files or data.',
          });
        }
        case 'ping':
          return reply(id, {});
        case 'tools/list':
          return reply(id, {
            tools: options.tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
          });
        case 'tools/call':
          return call(id, message['params']);
        default:
          return failure(id, -32601, `The method ${message['method']} is not supported.`);
      }
    },
  };
}
