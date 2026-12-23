<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-23-shipped-skills-with-references.md
  @description Plan of the 14 shipped skills with references, examples that compile and a mirror in .claude/skills (ADR 0070).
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

# Plan: shipped skills with references (ADR 0070)

- Status: Done on 2026-12-23

> **For agentic workers:** Use `superpowers:executing-plans` inline. Work in the current checkout. Stage files by name.

**Goal:** an agent that works in a generated project finds, in the skill of the task, the steps, the rules, the error codes, a compiled example and the path of the bundled doc. ADR 0070 is Proposed: the maintainer asked for the work on 2026-12-23 and changes its status.

| #   | Task                                                                                                                                                                                              | Proof                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 1   | The scaffolder reads folders of skills and writes each file to `.agents/skills/` and `.claude/skills/`; AGENTS.md names `bieberkit-start-here`                                                    | `packages/create/src/create.test.ts` |
| 2   | `tools/shipped-skills.test.ts`: names, size, `## References`, links, doc paths, commands, no ADR numbers                                                                                          | the test                             |
| 3   | `tools/shipped-skills-examples.test.ts`: every `ts title=` block compiles with the real packages, and the tests among them pass                                                                   | the test                             |
| 4   | The 14 skills: start-here, add-entity, permissions, services-and-events, add-job, migrations, add-workflow, write-tests, api-and-client, settings-and-config, plugins, add-module, debug, upgrade | tests 2 and 3                        |
| 5   | Spec 22.1 and AI-07, `skills/README.md`, the roadmap line, the changeset, `pnpm gate`                                                                                                             | gate                                 |

Follow-ups, not in this plan: skills for the admin and the site apps, and for deployment; a check that the two mirrors agree in an existing project.
