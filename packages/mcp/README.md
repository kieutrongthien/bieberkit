<!--
  BieberKit

  @file        packages/mcp/README.md
  @description Overview of the @bieberkit/mcp package.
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

# @bieberkit/mcp

Development-only MCP server for AI agents.

- Tools layer. Acts on projects and is never imported by them.
- Workspace dependencies: `@bieberkit/core`.
- Status: implemented. It speaks MCP over stdio and over HTTP on the machine itself, with no SDK. Projects use it through `bieberkit mcp`. The design is in [the module spec](../../docs/modules/mcp.md).

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
