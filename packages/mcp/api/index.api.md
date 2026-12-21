<!--
  BieberKit

  @file        packages/mcp/api/index.api.md
  @description API report of @bieberkit/mcp: its public surface, checked in CI and reviewed in pull requests.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm api:update
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# API report: @bieberkit/mcp

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
import { BkError } from "@bieberkit/core";
import { Readable, Writable } from "node:stream";
interface ToolSchema {
  readonly type: "object";
  readonly properties: Readonly<Record<string, {
    readonly type: "string" | "number" | "boolean";
    readonly description?: string;
    readonly enum?: readonly string[];
  }>>;
  readonly required?: readonly string[];
}
interface McpTool {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: ToolSchema;
  run(args: Readonly<Record<string, unknown>>): unknown;
}
interface McpServerOptions {
  readonly name: string;
  readonly version: string;
  readonly tools: readonly McpTool[];
  readonly maxOutput?: number;
  readonly instructions?: string;
}
interface JsonRpcResponse {
  readonly jsonrpc: "2.0";
  readonly id: number | string | null;
  readonly result?: unknown;
  readonly error?: {
    readonly code: number;
    readonly message: string;
  };
}
interface McpServer {
  handle(message: unknown): Promise<JsonRpcResponse | undefined>;
}
export declare const PROTOCOL_VERSIONS: readonly string[];
export declare function problemWith(schema: ToolSchema, args: Readonly<Record<string, unknown>>): string | undefined;
export declare function createMcpServer(options: McpServerOptions): McpServer;
export declare class McpError extends BkError {}
interface StdioOptions {
  readonly server: McpServer;
  readonly input: Readable;
  readonly output: Writable;
}
export declare function serveStdio(options: StdioOptions): Promise<void>;
interface HttpOptions {
  readonly server: McpServer;
  readonly port: number;
  readonly host?: string;
}
interface McpHttp {
  readonly host: string;
  readonly port: number;
  close(): Promise<void>;
}
export declare function serveHttp(options: HttpOptions): Promise<McpHttp>;
export declare const packageName = "@bieberkit/mcp";
export type { HttpOptions, JsonRpcResponse, McpHttp, McpServer, McpServerOptions, McpTool, StdioOptions, ToolSchema };
```
