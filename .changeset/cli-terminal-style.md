---
'bieberkit': minor
'create-bieberkit': minor
---

<!--
  BieberKit

  @file        .changeset/cli-terminal-style.md
  @description The CLI paints its text on a terminal with colour, groups the help by what the commands are for, and wraps it to the width of the terminal.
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

The help lists the commands under Project, Develop, Database, Make, Plugins and Tools. Errors, `check`, `doctor`, `plugins`, `generate` and `make:*` use colour when stdout and stderr are terminals that have it (`NO_COLOR` and `FORCE_COLOR` are followed). A pipe, a log and `--json` get the same words with no escape codes. `create-bieberkit/kit` exports `createStyle` and `Style`, `CommandContext` has `style`, `Command` has `group`, and `Io` has `color` and `columns`.
