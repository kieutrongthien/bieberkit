/**
 * BieberKit
 *
 * @file        packages/mcp/src/index.ts
 * @description Public entry point of @bieberkit/mcp.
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

// Public API of @bieberkit/mcp: the MCP protocol, and the stdio and local HTTP transports (AI-04, docs/modules/mcp.md).

/** npm name of this package. */
export const packageName = '@bieberkit/mcp';

export { createMcpServer, PROTOCOL_VERSIONS, problemWith } from './protocol.ts';
export type { JsonRpcResponse, McpServer, McpServerOptions, McpTool, ToolSchema } from './protocol.ts';
export { McpError, serveHttp, serveStdio } from './transports.ts';
export type { HttpOptions, McpHttp, StdioOptions } from './transports.ts';
