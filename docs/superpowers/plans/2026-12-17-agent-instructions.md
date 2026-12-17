<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-17-agent-instructions.md
  @description Plan to make the agent instructions, skills and hooks of this repository consistent, cheap to follow and checked by pnpm check.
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

# Agent instructions Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task by task, inline. Steps use checkbox (`- [ ]`) syntax for tracking.

- Status: Proposed, waiting for the maintainer's review

**Goal:** One rule in one place, one command per gate, and a check that fails when an instruction goes stale, so an agent spends its time on the task and not on reconciling documents.

**Architecture:** A `pnpm gate` script replaces every hand-copied list of gate commands. A new `tools/check-agent-docs.ts` (in `pnpm check`) fails when an agent-facing document names a script, path, skill or plan state that does not exist. The duplicated rule lists shrink to links to AGENTS.md. `tools/spec.ts` gains a roadmap view, plans gain a status line, a Claude hook formats each written file, and a review skill gives the reviewer BieberKit's checklist.

**Tech Stack:** Node.js 24 type stripping (`node tools/<file>.ts`), Vitest, the `yaml` dev dependency (already used by `tools/lib/workflows.ts`), oxfmt.

**Spec:** this plan, section "Findings". It is repository process, not framework behavior: no SPEC.md requirement changes. AGENTS.md, CLAUDE.md, GEMINI.md, `.claude/` and `.agents/` are protected (SEC-14): the maintainer's approval of this plan is the request to touch them.

## Findings (double check of 2026-12-17)

Measured on `feat/v-0.6` at `be23987`.

| #   | Finding                                                                                                                                                                                                                                                                                              | Task |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| F1  | The gate is written out by hand in five places and four of them are stale: AGENTS.md Workflow 4 (current), ROADMAP "How agents use this file" 2, CONTRIBUTING.md, `.github/PULL_REQUEST_TEMPLATE.md`, GEMINI.md ("run `pnpm check`"). The stale ones miss `format:check` and `build`, which CI runs. | 1    |
| F2  | Nothing checks that an instruction is still true. The stale "before implementation" line and the empty-`templates/` line lived for weeks.                                                                                                                                                            | 2    |
| F3  | AGENTS.md Workflow 2 says "the maintainer reviews the tests, then you implement" for every task; the skill (step 6) stops only for **[D]** items and maintainer areas. Agents either stop needlessly or break one of the two.                                                                        | 3    |
| F4  | AGENTS.md Workflow 1 ("a non-trivial change starts with an ADR") and the skill's step 2 (brainstorming only for a public API, a new module or an open design choice) use different criteria.                                                                                                         | 3    |
| F5  | Every task, even a one-line fix, is routed through the full 12-step skill. There is no small-task lane.                                                                                                                                                                                              | 3    |
| F6  | Plans written by `superpowers:writing-plans` carry its header "subagent-driven-development (recommended)", against the inline default of the skill.                                                                                                                                                  | 3    |
| F7  | The file-headers skill says "copy the header from an existing file"; `pnpm check:headers --fix` writes it, and the hook reports what is left.                                                                                                                                                        | 3    |
| F8  | The roadmap is 67 KB with 204 ticked and 56 open items. "Pick the first unticked milestone" means reading all of it at the start of every task.                                                                                                                                                      | 5    |
| F9  | 7 of 32 plans in `docs/superpowers/plans/` have open boxes (`terminal-prompts` 15, `plugin-owned-admin` 26, `admin-account` 20, ...) though their roadmap items are ticked. No plan says whether it is done, so an agent may "continue" a finished plan.                                             | 6    |
| F10 | `pnpm format:check` is in the gate, but nothing formats while the agent writes. A format failure costs a full extra gate round.                                                                                                                                                                      | 7    |
| F11 | `superpowers:requesting-code-review` gives the reviewer a generic checklist. BieberKit's real failure modes (transactions outside services, external calls inside a transaction, tenant isolation, `process.env` outside config, layer imports, test names without IDs) are not in it.               | 8    |

| F12 | AGENTS.md (10 KB, about 2,500 tokens, loaded on every turn of every agent) spends most of its length on rules that `pnpm check` already enforces with a printed fix (file layout, layers, headers) and on process detail that only the implement-task skill needs. | 4 |

Done before this plan and not repeated: noisy test output (`8be4251`), stale AGENTS.md lines, worktree contradiction, permissions (`e83c263`, `431fa60`), `pnpm spec` (`be23987`), git hooks path, CodeGraph index.

## What current practice says

Read on 2026-12-17. The plan applies these; each task names the principle it follows.

- **P-A. Context files cost steps; keep only what an agent cannot infer and must act on.** Gloaguen et al., _Evaluating AGENTS.md_ (ICLR 2026, [arXiv 2602.11988](https://arxiv.org/html/2602.11988)): over four agents, context files did not raise success significantly (developer-written +2.4 %, not significant; generated −0.5 to −2 %) and raised cost by 20 to 23 %, because agents follow every instruction and explore and test more. Repository overviews did not help; specific tool instructions were followed (a named tool was used 160 times more often). Recommendation: minimal requirements, nothing the repository already says.
- **P-B. Small always-loaded file, detail on demand (progressive disclosure).** Anthropic, [_The new rules of context engineering for Claude 5 generation models_](https://claude.com/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models) and [Claude Code best practices](https://code.claude.com/docs/en/best-practices): spend CLAUDE.md on gotchas, move specialised guidance (verification, review) into skills referenced from it, remove conflicting or overly strict rules, run `/doctor` to rightsize skills and CLAUDE.md.
- **P-C. Skills are triggered by their description.** [Agent Skills specification](https://agentskills.io/specification.md): only `name` and `description` load at start; the body loads on a match and should stay under about 5,000 tokens; "when to use" belongs in the description.
- **P-D. Enforce with tools, not prose.** A rule a checker or hook enforces, with a printed fix, needs one line in the context file, not a section (consequence of P-A: an instruction the agent need not act on is pure cost).
- **P-E. Evaluate an instruction change before adopting it** (P-A's closing advice): same tasks, before and after, measuring success, steps and tokens.

## Decisions for the maintainer (not tasks)

- **D1. The 22-line licence header in agent-only Markdown.** Every `SKILL.md` and plan carries it (about 250 tokens each time a skill loads). Exempting `.agents/skills/**` and `docs/superpowers/plans/**` from spec §23, or allowing the short SPDX form there, needs a spec change. Recommendation: keep it; the cost is small next to F1 to F11.
- **D2. The AGENTS.md of generated projects** (`packages/create/src/scaffold/render.ts`, roadmap M3.3, AI-01) is product scope and stays out of this plan.

## Global Constraints

- Tools are erasable TypeScript run as `node tools/<file>.ts`; logic sits in `tools/lib/<name>.ts` with `tools/lib/<name>.test.ts` next to it.
- Every new file has the spec §23 header; exported functions declare their return types (`isolatedDeclarations`); no `any`.
- No new dependency. `yaml` is already a root dev dependency.
- Every violation prints a stable code and a one-line fix (AI-02), as the other `check:*` tools do.
- Protected files change only as this plan says. `.github/workflows/` is read, never written.
- Another session may edit the same checkout (root `package.json`, `docs/ROADMAP.md` and `vitest.config.ts` had foreign edits on 2026-12-17). Before each commit, `git diff` every file you stage; if it holds changes that are not yours, stop and ask.
- Each task ends with `pnpm gate` (Task 1 adds it) and a signed Conventional Commit.

## Review Focus

1. **A deliberately absent path in a document** (`docs/superpowers/specs/` in "never write ...", `.worktrees/`, `NNNN-title.md`, `YYYY-MM-DD-<name>.md`) must not fail the checker. Test in Task 2.
2. **A hook on a file oxfmt does not handle** (`.sh`, `Dockerfile`, a path under an `ignorePatterns` entry such as `docs/spec/SPEC.md`) must exit 0 and leave the file byte for byte. Test in Task 7.
3. **A failing step in the middle of `pnpm gate`** must stop the gate with a non-zero exit, not run later steps over a broken tree. Verified in Task 1.
4. **CI changing its `check` job** (a step added to `ci.yml` by the maintainer) must make `pnpm check` fail until `gate` follows. Test in Task 2.
5. **An indented or tagged roadmap item** (`- [ ] **[M]** ...`, an item under a "Done when" line) must be listed with its milestone and tag, not dropped. Test in Task 5.

---

### Task 1: One gate command (P-D)

**Files:**

- Modify: `package.json` (scripts), `AGENTS.md` (Workflow 4), `.agents/skills/bieberkit-implement-task/SKILL.md` (step 8, Done when), `docs/ROADMAP.md` (How agents use this file, 2), `CONTRIBUTING.md` (Making a change), `.github/PULL_REQUEST_TEMPLATE.md` (Checklist), `GEMINI.md`, `.claude/settings.json` (allow `Bash(pnpm gate)`)

**Interfaces:**

- Produces: the root script `gate`, which Task 2 compares with `ci.yml`.

- [ ] **Step 1: Add the script**

`"gate": "pnpm check && pnpm format:check && pnpm lint && pnpm typecheck && pnpm build && pnpm test"`, the order of the `check` job of `ci.yml` (lines 64 to 69). A cached build takes 0.9 s, so it is always in.

- [ ] **Step 2: Verify it stops at the first failure**

Add a trailing space to any line of `tools/spec.ts`, run `pnpm gate; echo $?`. Expected: `format:check` fails, `lint` never starts, exit code 1. Undo the space.

- [ ] **Step 3: Point every document at it**

Each of the five places from F1 says "`pnpm gate` (the steps of the `check` job of `ci.yml`)" and lists nothing else. AGENTS.md Workflow 4 keeps the one extra rule: "`pnpm check:api` after the build when the public exports of a package change". Run `pnpm sync:skills`.

- [ ] **Step 4: Gate and commit**

Run `pnpm gate`. Expected: every step passes. Commit `chore: run the CI check steps with pnpm gate`.

### Task 2: Check agent documents for drift (P-D)

**Files:**

- Create: `tools/lib/agent-docs.ts`, `tools/lib/agent-docs.test.ts`, `tools/check-agent-docs.ts`
- Modify: `package.json` (`check:agent-docs`, appended to `check`), `tools/README.md` (row)

**Interfaces:**

- Consumes: the `gate` script (Task 1).
- Produces:
  - `interface AgentDoc { readonly path: string; readonly text: string }`
  - `interface DocProblem { readonly path: string; readonly line: number; readonly code: string; readonly message: string; readonly fix: string }`
  - `checkScripts(docs: readonly AgentDoc[], scripts: ReadonlySet<string>): DocProblem[]` (ADC001)
  - `checkPaths(docs: readonly AgentDoc[], exists: (path: string) => boolean): DocProblem[]` (ADC002)
  - `checkSkills(docs: readonly AgentDoc[], local: ReadonlySet<string>): DocProblem[]` (ADC003)
  - `checkGate(gate: string, ciYaml: string): DocProblem[]` (ADC004)
  - `checkPlanStatus(plans: readonly AgentDoc[]): DocProblem[]` (ADC005, used from Task 6)

Documents read: `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `CONTRIBUTING.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `tools/README.md`, `.agents/skills/*/SKILL.md`, and of `docs/ROADMAP.md` only the section "How agents use this file".

- [ ] **Step 1: Write the failing tests**

```ts
it('ADC001 flags a pnpm script that package.json does not define', () => {
  const docs = [{ path: 'AGENTS.md', text: 'Run `pnpm gate`, then `pnpm verify`.' }];
  expect(checkScripts(docs, new Set(['gate'])).map((p) => p.code)).toEqual(['ADC001']);
});
it('ADC001 accepts pnpm built-ins and flags', () => {
  const docs = [
    {
      path: 'AGENTS.md',
      text: '`pnpm install`, `pnpm exec oxfmt a.ts`, `pnpm --filter @bieberkit/core build`, `pnpm test packages/x`',
    },
  ];
  expect(checkScripts(docs, new Set(['test']))).toEqual([]);
});
it('ADC002 flags a backticked repository path that does not exist', () => {
  const docs = [{ path: 'AGENTS.md', text: 'See `docs/modules/nope.md`.' }];
  expect(checkPaths(docs, () => false).map((p) => p.code)).toEqual(['ADC002']);
});
it('ADC002 skips placeholders and paths named as forbidden', () => {
  const text =
    'Never write `docs/superpowers/specs/`. Use `docs/adr/NNNN-title.md`, `docs/superpowers/plans/YYYY-MM-DD-<name>.md`, `.worktrees/`.';
  expect(checkPaths([{ path: 'AGENTS.md', text }], () => false)).toEqual([]);
});
it('ADC003 flags an unknown skill name', () => {
  const docs = [{ path: 'AGENTS.md', text: '`superpowers:writing-plan` and `bieberkit-implement`' }];
  expect(checkSkills(docs, new Set(['bieberkit-implement-task'])).map((p) => p.code)).toEqual(['ADC003', 'ADC003']);
});
it('ADC004 flags a gate that differs from the check job of ci.yml', () => {
  const ci =
    'jobs:\n  check:\n    steps:\n      - run: pnpm install --frozen-lockfile\n      - run: pnpm check\n      - run: pnpm audit:licenses\n';
  expect(checkGate('pnpm check', ci).map((p) => p.code)).toEqual(['ADC004']);
  expect(checkGate('pnpm check && pnpm audit:licenses', ci)).toEqual([]);
});
```

Rules the tests pin: a path is checked when it starts with a top-level folder of the repository or is a root file with an extension; it is skipped when it contains `<`, `NNNN` or `YYYY`, or appears in the constant `ABSENT_ON_PURPOSE = ['docs/superpowers/specs/', '.worktrees/']`. Superpowers names are checked against the constant `SUPERPOWERS_SKILLS` (the 15 names of superpowers 7.0.1); BieberKit names against the folders of `.agents/skills/`. `checkGate` ignores `pnpm install` steps and steps with `if:`.

- [ ] **Step 2: Run and see them fail**

Run: `pnpm test tools/lib/agent-docs.test.ts`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement `tools/lib/agent-docs.ts` and the CLI `tools/check-agent-docs.ts`**

The CLI loads the documents, prints `CODE path:line message. Fix: ...` per problem, exits 1 on any. Usage comment as in `tools/check-layers.ts`.

- [ ] **Step 4: Run the tests and the checker on the repository**

Run: `pnpm test tools/lib/agent-docs.test.ts && node tools/check-agent-docs.ts`. Expected: tests pass. Every problem the checker finds in the real documents is fixed in the document (not allow-listed), unless it is a placeholder the rules above missed.

- [ ] **Step 5: Wire it into `pnpm check`, gate and commit**

Append `&& pnpm check:agent-docs` to `check`, add the row to `tools/README.md`. Run `pnpm gate`. Commit `feat(tools): fail pnpm check when an agent document goes stale`.

### Task 3: One set of rules, and a lane for small tasks (P-B)

**Files:**

- Modify: `AGENTS.md` (Workflow 1, 2), `.agents/skills/bieberkit-implement-task/SKILL.md`, `.agents/skills/bieberkit-file-headers/SKILL.md`, `docs/ROADMAP.md` (How agents use this file, 2), then `pnpm sync:skills`

- [ ] **Step 1: Make AGENTS.md Workflow 1 and 2 match the skill**

Workflow 1: "A change that alters a public API, adds a module or package, or needs a choice the spec does not settle starts with an ADR or a module spec." Workflow 2: "Write tests from the spec first. For a **[D]** item or an area of Workflow 6, stop after the tests and show them to the maintainer; otherwise go on."

- [ ] **Step 2: Add the small-task lane as step 0 of the skill**

"0. Size the task. **Small**: one commit, no public API or spec change, no area of Workflow 6. Do steps 1, 5, 7, 8 and 11 only. **Otherwise**: all steps." The skill's description says it is for "any feature, fix or refactor; small fixes take the short lane in step 0".

- [ ] **Step 3: Override the plan header**

Add to "Overrides of Superpowers defaults": "The header of a plan names `superpowers:executing-plans`, not subagent-driven-development, unless the maintainer chose otherwise. A plan starts with `- Status: In progress`." (The status line is used by Task 6.)

- [ ] **Step 4: Shorten the file-headers skill**

Steps become: 1. `pnpm check:headers --fix` inserts or repairs the header. 2. Write the `@description` (the existing rule on wording). 3. `pnpm check:headers`. Keep the style table and the error codes as reference; drop "copy from an existing file".

- [ ] **Step 5: ROADMAP rule 2 becomes a link**

"Follow the skill `bieberkit-implement-task` for every item; it ends with `pnpm gate` and a signed commit." No list of skills or commands.

- [ ] **Step 6: Gate and commit**

Run `pnpm sync:skills && pnpm gate` (Task 2's checker covers the edited text). Commit `docs(agents): one set of rules and a short lane for small tasks`.

### Task 4: AGENTS.md keeps only what an agent cannot infer (P-A, P-B, P-D)

**Files:**

- Modify: `AGENTS.md`, `.agents/skills/bieberkit-implement-task/SKILL.md`, then `pnpm sync:skills`

Test: Task 2's checker (no dangling script, path or skill) plus the size budget below, checked by hand in the commit message.

- [ ] **Step 1: Measure**

`wc -c AGENTS.md` and the line count; record both in the commit message.

- [ ] **Step 2: Shrink what a tool enforces to one line each**

- File layout: "Each file goes in the folder of its kind; `pnpm check:layout` names the folder ([docs/modules/file-layout.md](docs/modules/file-layout.md)). Generators and `render.ts` follow the rule; change them with it." (The bullet list moves out; the module spec already holds it.)
- Package layers: keep the four layers on one line each (an agent needs them before it writes an import) and the driver rule; drop the prose `check:layers` prints anyway.
- Headers: "Every file needs the spec §23 header; the hook and `pnpm check:headers --fix` write it, you write `@description`."

- [ ] **Step 3: Move process into the skill**

Workflow 1 to 3 and 5, and "Fix small problems without being asked" except its first sentence, move into `bieberkit-implement-task` (they are acted on only during a task). AGENTS.md keeps the hard limits an agent must never break without a task: Workflow 6 to 9, "Do not touch", "Commits", "Rules agents often break" (gotchas, P-B), "Work fast", Commands.

- [ ] **Step 4: Check the budget and the meaning**

Target: AGENTS.md at most 6 KB. Every rule removed from AGENTS.md is either enforced by a named tool or present in the skill: list each moved rule and where it now lives in the commit message. Run `pnpm sync:skills && pnpm gate`. Commit `docs(agents): keep in AGENTS.md only what an agent cannot infer`.

### Task 5: The open roadmap at a glance

**Files:**

- Modify: `tools/lib/spec.ts`, `tools/lib/spec.test.ts`, `tools/spec.ts`, `AGENTS.md` (Work fast), `.agents/skills/bieberkit-implement-task/SKILL.md` (step 1), `docs/ROADMAP.md` (How agents use this file, 1), `tools/README.md`

**Interfaces:**

- Produces: `interface OpenItem { readonly milestone: string; readonly line: number; readonly tag: 'M' | 'D' | undefined; readonly text: string }` and `openRoadmapItems(doc: SpecDoc): OpenItem[]`.

- [ ] **Step 1: Write the failing tests**

```ts
const ROADMAP = {
  path: 'docs/ROADMAP.md',
  text: [
    '### M2.4 Cross-cutting',
    '',
    '- [x] Done thing',
    '- [ ] Realtime: SSE (RT-01)',
    '- [ ] **[M]** Pick the pilot',
    '',
    'Done when: x',
    '',
    '### M2.5 Templates',
    '',
    '  - [ ] `crm` template',
  ].join('\n'),
};
it('lists the open items with their milestone, line and tag', () => {
  expect(openRoadmapItems(ROADMAP)).toEqual([
    { milestone: 'M2.4 Cross-cutting', line: 4, tag: undefined, text: 'Realtime: SSE (RT-01)' },
    { milestone: 'M2.4 Cross-cutting', line: 5, tag: 'M', text: 'Pick the pilot' },
    { milestone: 'M2.5 Templates', line: 11, tag: undefined, text: '`crm` template' },
  ]);
});
```

- [ ] **Step 2: Run and see it fail**, then **Step 3: implement**, then **Step 4: run and see it pass** (`pnpm test tools/lib/spec.test.ts`).

- [ ] **Step 5: CLI**

`pnpm spec --roadmap` prints the open items grouped by milestone (`docs/ROADMAP.md:<line>  [M] text`, cut at 160 characters); `pnpm spec --roadmap M2.4` only that milestone. An unknown milestone prints `SPC004 ... Fix: pnpm spec --roadmap lists the milestones.` and exits 1.

- [ ] **Step 6: Point the documents at it, gate and commit**

Skill step 1 and ROADMAP rule 1: "`pnpm spec --roadmap` lists the open items; pick the first milestone whose dependencies are ticked." Run `pnpm gate`. Commit `feat(tools): list the open roadmap items with pnpm spec --roadmap`.

### Task 6: Plans say whether they are done

**Files:**

- Modify: the 32 plans in `docs/superpowers/plans/` (one status line each), `tools/lib/agent-docs.ts`, `tools/lib/agent-docs.test.ts`, `tools/check-agent-docs.ts`, `AGENTS.md` (Workflow 3)

**Interfaces:**

- Consumes: `checkPlanStatus` (Task 2 signature).

- [ ] **Step 1: Write the failing test**

```ts
it('ADC005 flags a plan without a status line, or with an unknown status', () => {
  const plans = [
    { path: 'docs/superpowers/plans/a.md', text: '# A\n\n- Status: Done on 2026-12-01\n' },
    { path: 'docs/superpowers/plans/b.md', text: '# B\n' },
    { path: 'docs/superpowers/plans/c.md', text: '# C\n\n- Status: Maybe\n' },
  ];
  expect(checkPlanStatus(plans).map((p) => p.path)).toEqual([
    'docs/superpowers/plans/b.md',
    'docs/superpowers/plans/c.md',
  ]);
});
```

Allowed values: `Proposed`, `In progress`, `Done on YYYY-MM-DD`, `Abandoned on YYYY-MM-DD`.

- [ ] **Step 2: Run and see it fail**, **Step 3: implement**, **Step 4: run and see it pass**.

- [ ] **Step 5: Give every plan its status**

For each plan, `pnpm spec` the IDs it names or find its roadmap items; all ticked → `Done on <date of the last commit touching it>` (`git log -1 --format=%cs -- <plan>`), else `In progress`. List the 7 plans with open boxes in the commit message with the status each got. Do not tick their boxes after the fact.

- [ ] **Step 6: Rule, gate and commit**

AGENTS.md Workflow 3 adds: "A plan whose status is Done is history; the roadmap is the state of the work." Run `pnpm gate`. Commit `docs(plans): say whether each plan is done`.

### Task 7: Format each file as the agent writes it (P-D)

**Files:**

- Create: `tools/lib/claude-hook.ts`, `tools/lib/claude-hook.test.ts`, `tools/format-hook.ts`
- Modify: `tools/check-headers.ts` (use the shared payload reader), `.claude/settings.json` (second PostToolUse command), `CLAUDE.md` (one line), `tools/README.md`

**Interfaces:**

- Produces: `hookFilePath(payload: unknown): string | undefined` (the parsing now inline in `tools/check-headers.ts` lines 228 to 232) and `formattable(path: string): boolean` (extensions oxfmt formats: `.ts .tsx .js .mjs .cjs .json .jsonc .md .mdx .css .yaml .yml .html`; false for anything else).

- [ ] **Step 1: Write the failing tests**

```ts
it('reads the file path of an Edit or Write payload', () => {
  expect(hookFilePath({ tool_input: { file_path: '/repo/a.ts' } })).toBe('/repo/a.ts');
  expect(hookFilePath({ tool_input: {} })).toBeUndefined();
  expect(hookFilePath('nonsense')).toBeUndefined();
});
it('formats only the kinds oxfmt handles', () => {
  expect(formattable('packages/core/src/a.ts')).toBe(true);
  expect(formattable('tools/bootstrap.sh')).toBe(false);
  expect(formattable('Dockerfile')).toBe(false);
});
```

- [ ] **Step 2: Run and see them fail**, **Step 3: implement**, and switch `tools/check-headers.ts` to `hookFilePath`; **Step 4: run** `pnpm test tools/lib/claude-hook.test.ts tools/lib/header.test.ts`. Expected: PASS.

- [ ] **Step 3b: The hook script**

`tools/format-hook.ts` reads the payload from stdin and, for a formattable path inside the repository, runs `oxfmt --no-error-on-unmatched-pattern <path>` from the root, so `ignorePatterns` of `.oxfmtrc.json` still apply. It formats only that file and always exits 0; a formatter error goes to stderr as one line.

- [ ] **Step 4b: Verify the Review Focus cases**

`echo '{"tool_input":{"file_path":"'$PWD'/tools/bootstrap.sh"}}' | node tools/format-hook.ts; echo $?` → `0`, and `git diff --quiet tools/bootstrap.sh`. Same for `docs/spec/SPEC.md` (ignored). Expected: no change, exit 0.

- [ ] **Step 5: Register, gate and commit**

Add `node "$CLAUDE_PROJECT_DIR/tools/format-hook.ts"` after the header hook. CLAUDE.md: "A second hook formats each file you write; `pnpm format:check` should never fail at the gate." Run `pnpm gate`. Commit `feat(tools): format each file that Claude Code writes`.

### Task 8: A BieberKit review checklist (P-B, P-C)

**Files:**

- Create: `.agents/skills/bieberkit-review/SKILL.md`
- Modify: `.agents/skills/bieberkit-implement-task/SKILL.md` (step 9), `AGENTS.md` (Workflow, one line), then `pnpm sync:skills`

- [ ] **Step 1: Write the skill**

Description: "Review a BieberKit change before a pull request, or give a reviewer subagent BieberKit's checklist. Use with superpowers:requesting-code-review and /code-review." Body: the checklist, each line a question with the rule ID and how to see it in the diff:

1. Transactions opened only in services (MOD-16); nothing external inside one, outbox instead.
2. `process.env` read only in `packages/core/src/config/` (P8).
3. Imports point down the layers (PKG-01); driver libraries only in `src/adapters/<driver>/`.
4. Tenant data reached only through the tenant filter; a new query on a tenant entity has a cross-tenant test.
5. Errors are `BkError` subclasses with a stable code (MOD-17); no thrown strings.
6. Tests named after the requirement ID; a test exists for each changed requirement (`pnpm spec <ID>` shows it).
7. Spec, module spec or ADR changed with the behavior; changeset for a published package; `pnpm check:api` when exports changed.
8. No new runtime dependency without an ADR line (P9); no `@generated` file edited by hand.
9. Erasable TypeScript only, no `any`, declared return types on exports.
10. The diff holds only this task's files (see AGENTS.md, Work fast).

The checklist links to AGENTS.md for each rule instead of restating it.

- [ ] **Step 2: Use it**

Skill step 9: "Review with `superpowers:requesting-code-review`, and give the reviewer the checklist of `bieberkit-review`." Run `pnpm sync:skills && pnpm gate` (Task 2 checks the names and paths in the new skill). Commit `docs(skills): add the BieberKit review checklist`.

### Task 9: Measure before and after (P-E)

- [ ] **Step 1: Pick the tasks**

Three small, real tasks with a known answer, chosen before any run: a one-file bug fix with a failing test, a question answered from the spec ("what does BPL-01 require and where is it tested"), and a small roadmap item. Write them in `docs/superpowers/plans/2026-12-17-agent-instructions-eval.md` with the expected result of each.

- [ ] **Step 2: Run them twice, cold**

Each task in a fresh session, once on `b2a1bbf` (before this work) and once on the tip of this branch, same model and effort, in a throwaway branch. Record per run: success against the expected result, tool calls, tokens, wall time, gate failures, and each point where the agent stopped to reconcile two documents.

- [ ] **Step 3: Rightsize with `/doctor`**

Run Claude Code's `/doctor` on the branch and apply what it reports about the size of CLAUDE.md and the skills, if anything.

- [ ] **Step 4: Decide with the numbers**

Put the table in the pull request. A change that made a run slower or less correct is reverted or reworked before merge; an instruction no run needed is listed for the maintainer as a candidate for removal.
