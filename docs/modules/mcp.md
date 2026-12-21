<!--
  BieberKit

  @file        docs/modules/mcp.md
  @description Module spec of @bieberkit/mcp and bieberkit mcp: the MCP protocol, the stdio and local HTTP transports, the tools, and why it is off in production.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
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

# @bieberkit/mcp and `bieberkit mcp`

- Package: `@bieberkit/mcp` (tools layer, depends on `@bieberkit/core` only) and `bieberkit` (the command and the tools)
- Spec sections: 22.1, AI-04, AI-05, MCP-01 to MCP-05
- Status: **Implemented on 2026-12-22.** No SDK: the protocol is JSON-RPC 2.0 with four methods, so a dependency (P9) would be larger than the code it saves.

## Purpose

Lets an AI agent ask a project what it declares, instead of reading every file: the modules, entities, fields, permissions, routes and workflows, what `bieberkit dev` printed lately, whether an entity file is valid, and what `bieberkit check` says.

## Public API

```ts
// @bieberkit/mcp
createMcpServer({ name, version, tools, maxOutput?, instructions? }): { handle(message): Promise<JsonRpcResponse | undefined> }
interface McpTool { name; description; inputSchema: ToolSchema; run(args): unknown | Promise<unknown> }
serveStdio({ server, input, output }): Promise<void>        // one JSON-RPC message for each line
serveHttp({ server, port, host? }): Promise<{ host, port, close() }>   // POST /mcp, on the machine itself
McpError                                                      // BkError, codes BK_MCP_*
// bieberkit
bieberkit mcp [--port <n>]        // stdio, or HTTP on 127.0.0.1:<n>
```

## Behavior

1. **MCP-01 The protocol.** JSON-RPC 2.0, one message and one answer, no batch. `initialize` answers the version that the client asks for when it is one of 2025-06-18, 2025-03-26 and 2024-11-05, and the first of them otherwise, with the capability `tools`. `ping`, `tools/list` and `tools/call` are answered, a notification gets no answer, and any other method is `-32601`. The server offers no resources and no prompts.
2. **MCP-02 Two transports.** Stdio reads a message on each line and writes an answer on each line, and a line that is not JSON is `-32700`. HTTP answers `POST /mcp` with `application/json`: `202` for a notification, `400` for a body that is not JSON, `404` for another path, `405` for another method and `413` above 1 MB.
3. **AI-04 Only the machine itself.** HTTP listens on `127.0.0.1`, `::1` or `localhost` and refuses another `host` with `BK_MCP_HOST_NOT_LOCAL`; the command has no `--host`. A request whose `Host` or `Origin` names another host is `403`, so a page on another site cannot reach the server through the browser of the person (DNS rebinding). To use it from elsewhere, tunnel the port.
4. **AI-04 Off in production.** `bieberkit mcp` reads `APP_ENV` as the project does (the real variable, then `.env`), and a value that is `production` or is not a mode stops it with `BK_MCP_PRODUCTION`. The `bieberkit` package is a development dependency of a project, so a production image does not carry it.
5. **MCP-04 Tools.** `list_modules`, `list_entities`, `describe_entity`, `list_permissions`, `list_routes`, `list_workflows`, `recent_logs`, `validate_entity` and `run_check`. The arguments are checked against the schema of the tool (a missing, unknown or mistyped argument is `-32602`). A tool that fails answers `isError` with the code and the fix, and never a stack. The tools read: none writes a file or a row.
6. **MCP-04 What runs.** The definitions come from loading the project as `bieberkit routes` does, so the code of the project runs, in memory and with no data. `validate_entity` imports one file of the project (a source file below the root, never in `node_modules`, `BK_MCP_PATH` otherwise) and compiles its entities. `run_check` runs `bieberkit check --json` in the process.
7. **MCP-04 The log.** `bieberkit dev` keeps what the server prints in `.bieberkit/dev.log`, which starts empty at each run. `recent_logs` answers its last lines (at most 500), or only the lines of level error with `errors_only`. A project that was not started with `bieberkit dev` has none, and the tool says so.
8. **MCP-05 Size.** An answer is cut at 100 000 characters and says so, so one call cannot fill the context of an agent.

## Errors

| Code                    | When                                                                      |
| ----------------------- | ------------------------------------------------------------------------- |
| `BK_MCP_PRODUCTION`     | `bieberkit mcp` with `APP_ENV=production` or a value that is not a mode   |
| `BK_MCP_HOST_NOT_LOCAL` | `serveHttp` with a host that is not the machine itself                    |
| `BK_MCP_UNKNOWN_ENTITY` | `describe_entity` for a name that is not an entity; the fix lists them    |
| `BK_MCP_PATH`           | `validate_entity` for a file that is outside the project or is not source |
| `BK_USAGE_MCP_PORT`     | `--port` that is not a port (exit 2)                                      |

## Configuration

An agent starts it with a command, for example in `.mcp.json`: `{ "mcpServers": { "bieberkit": { "command": "pnpm", "args": ["exec", "bieberkit", "mcp"] } } }`.

## Tests

`packages/mcp/src/protocol.test.ts`, `packages/mcp/src/transports.test.ts`, `packages/cli/src/mcp.test.ts` (the tools on a throwaway project and the refusal in production), `packages/cli/src/processes.test.ts` (the dev log) and `packages/core/src/config/load-env.test.ts` (`readAppEnv`).
