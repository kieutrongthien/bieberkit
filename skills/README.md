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

Agent Skills that `create-bieberkit` copies into every new project's `.agents/skills/` (spec section 22.1): `bieberkit-add-entity`, `bieberkit-add-module`, `bieberkit-add-workflow`, `bieberkit-write-tests`, `bieberkit-upgrade`.

`create-bieberkit` carries them in `dist/skills` and writes each with the header of the new project after its front matter. `tools/shipped-skills.test.ts` keeps the list to these five, and each file short and to commands that `bieberkit` has. Skills for working on this repository are in `/.agents/skills/` instead.
