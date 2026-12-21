/**
 * BieberKit
 *
 * @file        packages/cli/src/commands/mcp.ts
 * @description The mcp command: serves the development tools to an AI agent on stdio or on the local machine, and refuses in production (AI-04).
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

import { join } from 'node:path';
import type { Readable, Writable } from 'node:stream';
import { readAppEnv } from '@bieberkit/core';
import { createMcpServer, serveHttp, serveStdio } from '@bieberkit/mcp';
import type { Command } from '../command.ts';
import { CliError, usageError } from '../errors.ts';
import { findProjectRoot } from '../project.ts';
import { mcpTools } from '../mcp-tools.ts';

export interface McpDeps {
  /** Runs `bieberkit check [rule]` in the project and answers its `--json` document. */
  readonly check: (cwd: string, rule?: string) => Promise<unknown>;
  /** A test gives its own. Defaults to the streams of this process. */
  readonly input?: Readable;
  readonly output?: Writable;
  /** Ends the HTTP server when it aborts. A test gives its own; the process ends it on SIGINT and SIGTERM. */
  readonly signal?: AbortSignal;
}

const INSTRUCTIONS =
  'Tools that read the definitions of this BieberKit project: modules, entities, fields, permissions, routes and workflows, the log of bieberkit dev, a check of an entity file and bieberkit check. They never change files or data.';

/** `bieberkit mcp` (AI-04, MCP-01 to MCP-05): the MCP server of development. */
export function mcpCommand(deps: McpDeps): Command {
  return {
    name: 'mcp',
    summary: 'Serve the development tools to an AI agent over MCP, on stdio or on this machine (never in production).',
    flags: [
      {
        name: 'port',
        type: 'string',
        description: 'Serve HTTP on this port of 127.0.0.1 (POST /mcp) instead of stdio.',
      },
    ],
    async run(context) {
      const root = findProjectRoot(context.cwd);
      if (root === undefined) {
        throw new CliError(`There is no bieberkit.config.ts in ${context.cwd} or above it.`, {
          code: 'BK_PROJECT_NOT_FOUND',
          fix: 'Run the command in a BieberKit project, or pass --cwd <dir>.',
        });
      }
      const port = context.args.flags['port'];
      if (port !== undefined && (typeof port !== 'string' || !/^\d{1,5}$/.test(port) || Number(port) > 65535)) {
        throw usageError(
          'BK_USAGE_MCP_PORT',
          `"${String(port)}" is not a port.`,
          'Give a number from 0 to 65535 with --port.',
        );
      }
      // It reads the files of the project and runs its code, so it is a tool of the machine of the developer: off in production.
      const mode = readAppEnv({
        ...(context.env === undefined ? {} : { source: context.env }),
        envFile: join(root, '.env'),
      });
      if (mode === 'production') {
        throw new CliError('The MCP server does not run in production.', {
          code: 'BK_MCP_PRODUCTION',
          fix: 'Run it on the machine where you develop, with APP_ENV=development. A production image has no use for it.',
        });
      }
      const server = createMcpServer({
        name: 'bieberkit',
        version: '0.0.0',
        instructions: INSTRUCTIONS,
        tools: mcpTools({ root, check: (rule) => deps.check(root, rule) }),
      });
      if (port === undefined) {
        context.log('MCP on stdio. Each line is one JSON-RPC message.');
        await serveStdio({
          server,
          input: deps.input ?? process.stdin,
          output: deps.output ?? process.stdout,
        });
        return { data: { transport: 'stdio' }, text: '' };
      }
      const http = await serveHttp({ server, port: Number(port) });
      context.log(`MCP at http://${http.host}:${http.port}/mcp (this machine only). Ctrl+C stops it.`);
      await new Promise<void>((resolve) => {
        const stop = (): void => resolve();
        deps.signal?.addEventListener('abort', stop, { once: true });
        process.once('SIGINT', stop);
        process.once('SIGTERM', stop);
      });
      await http.close();
      return { data: { transport: 'http', host: http.host, port: http.port }, text: 'The MCP server stopped.' };
    },
  };
}
