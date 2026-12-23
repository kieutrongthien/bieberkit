<!--
  BieberKit

  @file        skills/README.md
  @description Placeholder for Agent Skills shipped into generated projects.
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

# Skills for generated projects

Agent Skills that `create-bieberkit` copies into every new project's `.agents/skills/`, and mirrors to `.claude/skills/` for Claude Code (spec section 22.1): `bieberkit-start-here`, `bieberkit-add-entity`, `bieberkit-add-module`, `bieberkit-add-workflow`, `bieberkit-add-job`, `bieberkit-permissions`, `bieberkit-services-and-events`, `bieberkit-migrations`, `bieberkit-api-and-client`, `bieberkit-plugins`, `bieberkit-settings-and-config`, `bieberkit-write-tests`, `bieberkit-debug`, `bieberkit-upgrade`.

Each skill is a folder: a short `SKILL.md` (under 80 lines) that says when to use it, the steps and the rules, and a `references/` folder with the detail (field list, options, examples, error codes). Every skill ends with a `## References` section that links its reference files and names the docs that ship in `node_modules/@bieberkit/<package>/docs/`. `bieberkit-start-here` is the entry: it maps a task to a skill.

`create-bieberkit` carries them in `dist/skills` and writes each file with the header of the new project (front matter first in `SKILL.md`). Two tests keep them true: `tools/shipped-skills.test.ts` holds the shape (names, size, links, doc paths, commands that `bieberkit` has) and `tools/shipped-skills-examples.test.ts` compiles every ` ```ts title="..." ` example against the real packages and runs the tests among them. Skills for working on this repository are in `/.agents/skills/` instead.
