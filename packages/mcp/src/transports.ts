/**
 * BieberKit
 *
 * @file        packages/mcp/src/transports.ts
 * @description The two ways to reach the MCP server: lines on stdio, and HTTP on the machine itself that refuses any other Host or Origin.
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

import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import type { Readable, Writable } from 'node:stream';
import { BkError } from '@bieberkit/core';
import type { JsonRpcResponse, McpServer } from './protocol.ts';

/** A problem with how the server is reached. Its code starts with `BK_MCP_`. */
export class McpError extends BkError {}

export interface StdioOptions {
  readonly server: McpServer;
  readonly input: Readable;
  readonly output: Writable;
}

const parseError: JsonRpcResponse = {
  jsonrpc: '2.0',
  id: null,
  error: { code: -32700, message: 'The line is not JSON.' },
};

/** One message for each line of `input`, one answer for each line of `output`. Ends when `input` ends. */
export async function serveStdio(options: StdioOptions): Promise<void> {
  const lines = createInterface({ input: options.input, crlfDelay: Infinity });
  for await (const line of lines) {
    if (line.trim() === '') continue;
    let message: unknown;
    try {
      message = JSON.parse(line);
    } catch {
      options.output.write(`${JSON.stringify(parseError)}\n`);
      continue;
    }
    const answer = await options.server.handle(message);
    if (answer !== undefined) options.output.write(`${JSON.stringify(answer)}\n`);
  }
}

const LOCAL_HOSTS: readonly string[] = ['127.0.0.1', '::1', 'localhost'];
const MAX_BODY = 1_000_000;

/** The host name of a `Host` header or of an origin, without the port or the brackets of an IPv6 address. */
function hostnameOf(value: string): string {
  try {
    return new URL(value.includes('://') ? value : `http://${value}`).hostname.replace(/^\[|\]$/g, '');
  } catch {
    return '';
  }
}

export interface HttpOptions {
  readonly server: McpServer;
  /** `0` lets the system choose. */
  readonly port: number;
  /** The machine itself: `127.0.0.1` (default), `::1` or `localhost`. Nothing else is listened on (AI-04). */
  readonly host?: string;
}

export interface McpHttp {
  readonly host: string;
  readonly port: number;
  close(): Promise<void>;
}

/** MCP over HTTP at `POST /mcp`, one JSON message in and one JSON answer out, for the machine itself only (AI-04). */
export async function serveHttp(options: HttpOptions): Promise<McpHttp> {
  const host = options.host ?? '127.0.0.1';
  if (!LOCAL_HOSTS.includes(host)) {
    throw new McpError(`The MCP server listens only on the machine itself, not on ${host}.`, {
      code: 'BK_MCP_HOST_NOT_LOCAL',
      fix: 'Leave the host out, or use 127.0.0.1. To reach it from elsewhere, tunnel the port with ssh.',
    });
  }
  const http = createServer((req, res) => {
    const send = (status: number, body = '', headers: Record<string, string> = {}): void => {
      res.writeHead(status, { 'content-type': 'application/json', ...headers });
      res.end(body);
    };
    // A page on another site must not be able to reach the server through the browser of the person (DNS rebinding).
    const origin = req.headers.origin;
    if (
      !LOCAL_HOSTS.includes(hostnameOf(req.headers.host ?? '')) ||
      (origin !== undefined && !LOCAL_HOSTS.includes(hostnameOf(origin)))
    ) {
      send(403, JSON.stringify({ error: 'Only the machine itself may call this server.' }));
      return;
    }
    if (new URL(req.url ?? '/', 'http://localhost').pathname !== '/mcp') {
      send(404, JSON.stringify({ error: 'The only address is /mcp.' }));
      return;
    }
    if (req.method !== 'POST') {
      send(405, JSON.stringify({ error: 'Use POST.' }), { allow: 'POST' });
      return;
    }
    const chunks: Buffer[] = [];
    let size = 0;
    let refused = false;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        if (!refused) send(413, JSON.stringify({ error: 'The message is too large.' }));
        refused = true;
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (refused) return;
      let message: unknown;
      try {
        message = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        send(400, JSON.stringify(parseError));
        return;
      }
      options.server.handle(message).then(
        (answer) => (answer === undefined ? send(202) : send(200, JSON.stringify(answer))),
        () => send(500, JSON.stringify({ error: 'The server failed.' })),
      );
    });
  });
  await new Promise<void>((resolve, reject) => {
    http.once('error', reject);
    http.listen(options.port, host, () => resolve());
  });
  const address = http.address();
  if (address === null || typeof address === 'string')
    throw new McpError('The server has no port.', { code: 'BK_MCP_LISTEN' });
  return {
    host,
    port: address.port,
    close: () =>
      new Promise<void>((resolve) => {
        http.closeAllConnections();
        http.close(() => resolve());
      }),
  };
}
