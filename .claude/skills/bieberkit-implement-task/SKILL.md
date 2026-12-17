---
name: bieberkit-implement-task
description: Implement a BieberKit task end to end by running the Superpowers skills in the order this project requires, with BieberKit overrides for design docs, plans, gates and commits. Use for any feature, fix or refactor task in this repository; a small fix takes the short lane of step 0.
---

<!--
  BieberKit

  @file        .claude/skills/bieberkit-implement-task/SKILL.md
  @description Agent skill that runs the Superpowers workflow for a task, spec-first and test-first, with BieberKit overrides.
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

# Implement a task

This repository works with the Superpowers plugin. The generic process lives in its skills. This skill only says which Superpowers skill to run at each step and what BieberKit changes about it. Where the two disagree, this file and AGENTS.md win.

## Steps

0. Size the task. **Small**: one commit, no public API or spec change, no area that the maintainer designs (AGENTS.md, Workflow). Do steps 1, 4, 5, 7, 8 and 11; add 10 when a published package changes behavior and 12 when the fix completes a roadmap item. A fix needs no requirement ID: skip the question of step 1. **Otherwise**: all steps.
1. Find the requirement IDs and the roadmap item. Both files are too large to read whole: `pnpm spec <ID>` (for example `pnpm spec MOD-16`) prints the requirement, where the roadmap and the module specs cite it, and the tests named after it. `pnpm spec 7.4` prints one section, and `pnpm spec --roadmap` the open roadmap items by milestone. If the task has no ID, ask which section it belongs to before going on.
2. Design. Run `superpowers:brainstorming` when the task changes a public API, adds a module or package, or needs a choice that the spec does not settle. Its design document is an ADR (`docs/adr/`, skill `bieberkit-write-adr`) or a module spec (`docs/modules/_template.md`). Do not create `docs/superpowers/specs/`. Skip this step when the requirement is already exact in the spec, which is the usual case for a fix, a refactor or a ticked-off roadmap item.
3. Plan. Run `superpowers:writing-plans` for work of more than one task. Save the plan to `docs/superpowers/plans/YYYY-MM-DD-<name>.md` with a file header (skill `bieberkit-file-headers`). A roadmap milestone is split into plan tasks, and the milestone is ticked only when its items are. Set the plan's `- Status:` line as it goes (`In progress`, then `Done on YYYY-MM-DD`). A Done plan is history; the roadmap is the state of the work.
4. Isolate. Work in the current checkout, on a branch if you are on `main` or a release branch. No worktrees unless the maintainer asks (AGENTS.md, Workflow).
5. Tests first with `superpowers:test-driven-development`. Tests sit next to the code as `*.test.ts`, and each is named after the requirement it proves, for example `it('MOD-16 rejects a transaction opened outside a service')`. Run only those files while you work: `pnpm test <file>`.
6. Maintainer gate. When the task touches a maintainer-only area (AGENTS.md, Workflow) or an item tagged **[D]** in the roadmap, stop after the tests, show them and wait. Otherwise continue.
7. Implement inline with `superpowers:executing-plans`. Use `superpowers:subagent-driven-development` only when the maintainer asks for it or the plan has many independent tasks: it starts fresh subagents for every task, which costs time and tokens. Smallest change that passes the tests, following the nearest existing package pattern (P1). Put each new file in the folder of its kind (AGENTS.md, Rules that `pnpm check` enforces); start a module or plugin with `make:module` or `make:plugin`. On any failure, run `superpowers:systematic-debugging` before changing code.
8. Verify with `superpowers:verification-before-completion`. Run `pnpm gate` (the steps of the `check` job of `ci.yml`), and `pnpm check:api` when public exports changed. Claim nothing until it has run in this session and passed.
9. Keep pull requests small. Review with `superpowers:requesting-code-review` before a pull request, and give the reviewer the checklist of the skill `bieberkit-review`. Handle feedback with `superpowers:receiving-code-review`.
10. Add a changeset with `pnpm changeset` when a published package changes behavior or API.
11. Stage your files by name and read `git diff --cached`. Commit with `git commit -s` and a Conventional Commit message. No `Co-Authored-By` and no "Generated with" line, even if a Superpowers skill's template shows one.
12. Tick the roadmap items the commit completes, in the same commit.

## Small problems you meet

A small problem that you meet while working is yours to fix: a bug, a warning of the linter, the console or the browser, a deprecated API, a failing or flaky check (also one that your change did not cause), a setting that has no effect, a misleading message, a wrong or stale line of the documentation, a step that a template or a generator leaves out. Do not leave it as a note for the maintainer, and do not ask first.

- It is small when the fix is clear and needs none of these: an area that the maintainer designs (AGENTS.md, Workflow), a file under "Do not touch without being asked", a new runtime dependency, a breaking change of a public API or of stored data, or a choice between designs that the spec does not settle.
- A problem that needs one of these is not small. Never leave it unsaid: report it with the fix that you recommend and why.
- Fix at most two such problems in one task. Report the others with the fix that you recommend.
- Reproduce it first. "Seen by reading the code" is not a result: show it with a test or a run, then fix it, or say what you saw and what you could not show.
- Fix it test-first, in a commit of its own, with a changeset when a published package changes behavior. In the report, list what you found and fixed apart from the task that was asked, and say what a project that exists must change.
- This changes nothing about merging, pushing, releasing or the other actions that are hard to take back. They stay with the maintainer.

## Overrides of Superpowers defaults

- Design documents go to `docs/adr/` or `docs/modules/`, never `docs/superpowers/specs/`.
- `superpowers:finishing-a-development-branch`: only the options that leave the branch for the maintainer are allowed (keep the branch, or open a pull request). Never merge into `main`, never push to `main`, never discard a branch without being told. Agents propose, the maintainer merges.
- Every file a skill writes (plans, notes, docs) needs the project header.
- The header of a plan names `superpowers:executing-plans`, not subagent-driven-development, unless the maintainer chose otherwise. A plan starts with `- Status: In progress`.
- Plan mode is still required before touching a maintainer-only area.

## Done when

- `pnpm gate` passes, with output seen in this session.
- Every new file has a correct header.
- The spec still describes what the code does. If not, the spec change is part of the same commit series.
- The roadmap items this work completes are ticked.
