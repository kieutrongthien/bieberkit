/**
 * BieberKit
 *
 * @file        tools/lib/agent-docs.test.ts
 * @description Tests the drift checks of the agent documents: scripts, paths, skill names and the gate against CI.
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @copyright   Copyright (c) 2026 Bieber Kieu
 * @license     Apache-2.0
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  checkGate,
  checkPaths,
  checkPlanStatus,
  checkScripts,
  checkSkills,
  checkWorkflowRefs,
  workflowItems,
} from './agent-docs.ts';

describe('checkScripts', () => {
  it('ADC001 flags a pnpm script that package.json does not define', () => {
    const docs = [{ path: 'AGENTS.md', text: 'Run `pnpm gate`, then\n`pnpm verify`.' }];
    expect(checkScripts(docs, new Set(['gate']))).toEqual([
      expect.objectContaining({ path: 'AGENTS.md', line: 2, code: 'ADC001' }),
    ]);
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
});

describe('checkPaths', () => {
  it('ADC002 flags a backticked repository path that does not exist', () => {
    const docs = [{ path: 'AGENTS.md', text: 'See `docs/modules/nope.md`.' }];
    expect(checkPaths(docs, () => false).map((p) => p.code)).toEqual(['ADC002']);
  });

  it('ADC002 flags a Markdown link target that does not exist, and accepts one that does', () => {
    const docs = [{ path: 'AGENTS.md', text: '[a](docs/modules/a.md) and [b](docs/modules/b.md#part)' }];
    const found = checkPaths(docs, (path) => path === 'docs/modules/b.md');
    expect(found.map((p) => p.message)).toEqual([expect.stringContaining('docs/modules/a.md')]);
  });

  it('ADC002 skips placeholders, globs and paths named as forbidden', () => {
    const text =
      'Never write `docs/superpowers/specs/`. Use `docs/adr/NNNN-title.md`, `docs/superpowers/plans/YYYY-MM-DD-<name>.md`, `.worktrees/`, `packages/*/src/**`.';
    expect(checkPaths([{ path: 'AGENTS.md', text }], () => false)).toEqual([]);
  });

  it('ADC002 leaves paths outside the known top-level folders alone', () => {
    const text = '`src/index.ts`, `modules/crm/`, `module.ts`, `@bieberkit/cache/bentocache`';
    expect(checkPaths([{ path: 'AGENTS.md', text }], () => false)).toEqual([]);
  });

  it('ADC002 reads a path with a line suffix as the path', () => {
    const seen: string[] = [];
    checkPaths([{ path: 'AGENTS.md', text: '`tools/spec.ts:42`' }], (path) => {
      seen.push(path);
      return true;
    });
    expect(seen).toEqual(['tools/spec.ts']);
  });
});

describe('checkSkills', () => {
  it('ADC003 flags an unknown skill name', () => {
    const docs = [{ path: 'AGENTS.md', text: '`superpowers:writing-plan` and `bieberkit-implement`' }];
    expect(checkSkills(docs, new Set(['bieberkit-implement-task'])).map((p) => p.code)).toEqual(['ADC003', 'ADC003']);
  });

  it('ADC003 accepts the Superpowers skills and the local ones', () => {
    const docs = [{ path: 'AGENTS.md', text: '`superpowers:writing-plans` and `bieberkit-implement-task`' }];
    expect(checkSkills(docs, new Set(['bieberkit-implement-task']))).toEqual([]);
  });
});

describe('checkGate', () => {
  it('ADC004 flags a gate that differs from the check job of ci.yml', () => {
    const ci =
      'jobs:\n  check:\n    steps:\n      - run: pnpm install --frozen-lockfile\n      - run: pnpm check\n      - run: pnpm audit:licenses\n';
    expect(checkGate('pnpm check', ci).map((p) => p.code)).toEqual(['ADC004']);
    expect(checkGate('pnpm check && pnpm audit:licenses', ci)).toEqual([]);
  });

  it('ADC004 ignores steps that run only on a condition', () => {
    const ci =
      'jobs:\n  check:\n    steps:\n      - run: pnpm check\n      - if: github.event_name == "push"\n        run: pnpm publish:placeholders\n';
    expect(checkGate('pnpm check', ci)).toEqual([]);
  });
});

describe('checkPlanStatus', () => {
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

  it('ADC005 accepts every status a plan can have, with a note after it', () => {
    const plans = ['Proposed', 'In progress', 'Done on 2026-12-17', 'Abandoned on 2026-12-17, replaced by x.md'].map(
      (status, index) => ({ path: `p${index}.md`, text: `# P\n\n- Status: ${status}\n` }),
    );
    expect(checkPlanStatus(plans)).toEqual([]);
  });

  it('ADC005 rejects a date that is not YYYY-MM-DD', () => {
    expect(checkPlanStatus([{ path: 'p.md', text: '- Status: Done on 17/12/2026\n' }]).map((p) => p.code)).toEqual([
      'ADC005',
    ]);
  });
});

describe('checkWorkflowRefs', () => {
  const AGENTS = '# A\n\n## Workflow\n\n1. One.\n2. Two.\n\n## Commits\n\n1. Not a workflow item.\n';

  it('counts the numbered items of the Workflow section of AGENTS.md', () => {
    expect(workflowItems(AGENTS)).toBe(2);
  });

  it('ADC006 flags a Workflow number that AGENTS.md does not have', () => {
    const docs = [{ path: 'docs/modules/data.md', text: 'A proposal (AGENTS.md, Workflow 6).\nSee Workflow 2.' }];
    expect(checkWorkflowRefs(docs, 2)).toEqual([
      expect.objectContaining({ path: 'docs/modules/data.md', line: 1, code: 'ADC006' }),
    ]);
  });
});
