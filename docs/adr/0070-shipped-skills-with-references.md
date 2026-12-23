<!--
  BieberKit

  @file        docs/adr/0070-shipped-skills-with-references.md
  @description ADR 0070: the skills that ship into a project grow from five to fourteen, carry references and examples that a test holds, and are mirrored for Claude Code (AI-01, AI-02, AI-05, P1).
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

# 0070. The skills of a new project cover the whole framework, with references and examples that a test holds

- Status: Accepted
- Date: 2026-12-23
- Deciders: Bieber Kieu
- Requirements: AI-01, AI-02, AI-05, P1, spec section 22.1

## Context

Section 22.1 ships five skills into every project: add an entity, add a module, add a workflow, write tests, upgrade. Each is one file of under 80 lines. An agent that works in a project meets a lot that the five do not name: permissions, jobs, events and the outbox, migrations (ADR 0069), the API and its client, plugins, settings and the environment, the errors of `check` and `doctor`. For those it reads the whole bundled docs (`node_modules/@bieberkit/*/docs`, 4 000 lines for the core modules alone) or guesses.

Three more facts:

- The loader (`packages/create/src/scaffold/skills.ts`) and the writer (`render.ts`) handle one file per skill, `SKILL.md`. A skill cannot carry a longer reference.
- The skills are written to `.agents/skills/` only. Claude Code reads `.claude/skills/`, so a project made by `create-bieberkit` gives Claude Code none of them, while this repository mirrors its own with `pnpm sync:skills`.
- `tools/shipped-skills.test.ts` holds a fixed list of five names and a fixed list of commands. Nothing proves that an example in a skill compiles, that a command it names exists, or that a path into the bundled docs leads to a file. A skill that goes stale is found by an agent that follows it.

## Options

| Option                                                                                                                          | For                                                                 | Against                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| A. Keep the five, make them longer                                                                                              | No change to the scaffolder                                         | An agent loads the whole file whenever the skill matches, so a long one costs tokens on every task          |
| B. One large skill, `bieberkit`, with everything                                                                                | One name                                                            | Same cost as A, and the description cannot say when to use it                                               |
| C. Short skills by task (under 80 lines) with `references/` files that the agent reads on demand, and links to the bundled docs | Progressive disclosure: the cost is paid only for the detail needed | The scaffolder must carry folders; the references need a test, or they rot                                  |
| D. As C, and generate the references from the docs                                                                              | Cannot disagree with the docs                                       | The docs are specs for the maintainers, not recipes; a generated recipe reads as a spec and is not followed |

## Decision

C.

1. **The catalog is fourteen skills.** The five of 22.1, rewritten, and nine new: `bieberkit-start-here` (what the framework is, the map, which skill to read), `bieberkit-permissions`, `bieberkit-services-and-events`, `bieberkit-add-job`, `bieberkit-migrations`, `bieberkit-api-and-client`, `bieberkit-plugins`, `bieberkit-settings-and-config`, `bieberkit-debug`. A skill is one task or one concept, never a package.
2. **A skill is a folder.** `SKILL.md` stays under 80 lines: when to use it, the steps, the rules, and a "References" list. Detail goes in `references/*.md` of the same folder: exact signatures, a full example, the errors with their codes and fixes. Every `references/` file is linked from its `SKILL.md`, and every link leads to a file.
3. **Every skill points into the docs of the installed version**, by the path `node_modules/@bieberkit/<package>/docs/<file>.md`, and to `llms.txt`.
4. **Examples are compiled.** A fenced block with `ts` and a `title="<path>"` is a file of an example project. The test of the shipped skills type-checks all blocks of a skill together against the packages of the repository. A block that is not meant to compile uses `text`.
5. **Commands and paths are checked.** Every `bieberkit <command>` in a skill is a command in the table of the CLI, and every `node_modules/@bieberkit/<package>/docs/<file>.md` is a file that `pnpm docs:bundle` makes.
6. **The scaffolder writes the folders**, with the header of the project on each `.md`, to `.agents/skills/` and, as a mirror, to `.claude/skills/` (as `pnpm sync:skills` does here). The generated `AGENTS.md` names `bieberkit-start-here`.
7. **The list is not fixed in the test.** The test reads the folders and holds the shape (front matter, length, links, commands, examples). The list of names is in section 22.1 and in `skills/README.md`, and a test compares the two.

## Consequences

- An agent starts at one short skill and reads a reference only when the task needs it.
- A change of the CLI, of a documented path or of an API that an example uses fails the gate in the repository, and not in a project.
- A new project has about 60 more files, all text. `.claude/skills/` duplicates `.agents/skills/` (P1 notes it: Claude Code reads only the one folder, and the other tools read the other).
- The skills are written in English, as the docs are. They do not teach how to use `node_modules` code that is not public.
- Not covered: the skills for the admin screens, the site and the deploy. Each is a follow-up when its package is as stable as the ones here.

## Spec changes

- Section 22.1, row "Agent Skills": fourteen skills, with references, in `.agents/skills/` and `.claude/skills/`; a new rule AI-07 for the checks of the test.
- `skills/README.md` lists them.
- `docs/modules/cli.md` or `docs/modules/create.md`, if either describes the files that `create` writes: the skill folders.

## Follow-ups

- Skills for the admin part of a plugin (`defineAdminPlugin`), the site kit and the deploy.
- A check of `bieberkit check` that warns when `.claude/skills` and `.agents/skills` differ in a project.
