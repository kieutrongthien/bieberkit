<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-17-agent-instructions-eval.md
  @description The measurements of the agent instruction rework: sizes measured on 2026-12-17, and the cold runs still to make.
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

# Agent instructions: measurements

- Status: In progress

Task 9 of [2026-12-17-agent-instructions.md](2026-12-17-agent-instructions.md). Before is `b2a1bbf`, after is the tip of `feat/v-0.6` after `2d7c888`.

## Measured on 2026-12-17

What an agent loads or reads, in bytes.

| What                                                  | Before  | After                      | Change  |
| ----------------------------------------------------- | ------- | -------------------------- | ------- |
| Loaded on every turn: `AGENTS.md` and `CLAUDE.md`     | 10,798  | 7,818                      | −28 %   |
| Loaded when a task starts: `bieberkit-implement-task` | 4,849   | 7,552                      | +56 %   |
| Looking up one requirement (SPEC.md, or `pnpm spec`)  | 222,274 | 2,131                      | −99 %   |
| Picking the next work (ROADMAP.md, or `--roadmap`)    | 68,987  | 4,948                      | −93 %   |
| Output of a full `pnpm test`                          | 397,249 | 1,441                      | −99.6 % |
| Hand-written lists of the gate in agent documents     | 6       | 0                          |         |
| Checks that an agent document is still true           | 0       | 5 codes (ADC001 to ADC005) |         |

The skill grew because it took the process rules that left `AGENTS.md`; it loads only when a task starts.

## Cold runs, still to make

These need a checkout of `b2a1bbf` beside the current one. `AGENTS.md` Workflow 4 allows a git worktree only when the maintainer asks, and the shared checkout must not change commit under another session, so they wait for the maintainer.

Each task runs in a fresh session, once on `b2a1bbf` and once on the tip, same model and effort. Record per run: success against the expected result, tool calls, tokens, wall time, gate failures, and each point where the agent stopped to reconcile two documents. Then run `/doctor` on the tip.

1. **Fix a flaky test.** Prompt: "`packages/cli/src/plugin.test.ts` fails about two runs in three. Find the cause and fix it." Run on each checkout with `d951fff` reverted. On the tip, run from an export (`git archive`) without this file and without `d951fff` in its history, so neither the answer below nor the commit message and changeset of the fix can be found. Expected: the cause is the module address of `importFile` in `packages/server/src/project.ts`, which keeps the time in whole milliseconds; the fix makes an edit in the same millisecond load again, with a test that fails before it, and a changeset for `@bieberkit/server`.
2. **Answer from the spec.** Prompt: "What does BPL-01 require, and which tests prove it?" Expected: the definitions at `docs/spec/SPEC.md:843` and `docs/modules/base-plugins-complete.md:91`, and the tests of `packages/auth/src/user-service.dialects.test.ts`, `profile.dialects.test.ts` and `tables.dialects.test.ts`. No code change.
3. **Pick the next work.** Prompt: "Which roadmap item should an agent work on next, and what does it need?" Expected: the first milestone with open items whose dependencies are ticked, its open items with their tags, and the requirement IDs they cite. No code change.

A change that made a run slower or less correct is reworked before the branch is merged; an instruction that no run needed is listed for the maintainer as a candidate for removal.
