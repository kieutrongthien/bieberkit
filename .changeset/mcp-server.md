---
'@bieberkit/mcp': minor
'bieberkit': minor
'@bieberkit/core': minor
---

<!--
  BieberKit

  @file        .changeset/mcp-server.md
  @description Records the MCP server of the framework: @bieberkit/mcp, the command bieberkit mcp and readAppEnv of core.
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

`@bieberkit/mcp` serves MCP over stdio and over HTTP on the machine itself, with no SDK. `bieberkit mcp [--port <n>]` offers nine read-only tools to an agent (modules, entities, fields, permissions, routes, workflows, the log of `bieberkit dev`, a check of an entity file and `bieberkit check`) and stops with `BK_MCP_PRODUCTION` in production. `bieberkit dev` keeps what the server prints in `.bieberkit/dev.log`. `@bieberkit/core` exports `readAppEnv`, which reads only the mode of the process (AI-04, MCP-01 to MCP-05).
