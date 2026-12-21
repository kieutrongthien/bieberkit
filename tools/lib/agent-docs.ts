/**
 * BieberKit
 *
 * @file        tools/lib/agent-docs.ts
 * @description Finds what an agent document names that does not exist: a pnpm script, a repository path, a skill, or a gate that differs from CI.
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

import { parse } from 'yaml';

export interface AgentDoc {
  /** Path from the repository root. */
  readonly path: string;
  readonly text: string;
}

export interface DocProblem {
  readonly path: string;
  /** Line number counted from 1, or 0 for the file as a whole. */
  readonly line: number;
  readonly code: string;
  readonly message: string;
  readonly fix: string;
}

/** pnpm commands that are not scripts of package.json. */
const PNPM_BUILT_INS: ReadonlySet<string> = new Set([
  'install',
  'add',
  'remove',
  'update',
  'exec',
  'dlx',
  'why',
  'list',
  'outdated',
]);

/** Top-level folders whose paths the documents name. A path under any other folder is not checked. */
const TOP_LEVEL: readonly string[] = [
  '.agents',
  '.changeset',
  '.claude',
  '.gemini',
  '.githooks',
  '.github',
  'benchmarks',
  'docs',
  'e2e',
  'examples',
  'packages',
  'plugins',
  'registry',
  'skills',
  'templates',
  'tools',
];

/** Paths the documents name in order to forbid them. */
const ABSENT_ON_PURPOSE: readonly string[] = ['docs/superpowers/specs/', '.worktrees/'];

/** The skills of the Superpowers plugin 7.0.1, which this repository does not vendor. */
const SUPERPOWERS_SKILLS: ReadonlySet<string> = new Set([
  'brainstorming',
  'diagnosing-superpowers',
  'dispatching-parallel-agents',
  'executing-plans',
  'finishing-a-development-branch',
  'receiving-code-review',
  'requesting-code-review',
  'subagent-driven-development',
  'systematic-debugging',
  'test-driven-development',
  'using-git-worktrees',
  'using-superpowers',
  'verification-before-completion',
  'writing-plans',
  'writing-skills',
]);

interface Found {
  readonly line: number;
  readonly value: string;
}

function lineAt(text: string, index: number): number {
  let line = 1;
  for (let at = 0; at < index; at++) if (text.charCodeAt(at) === 10) line++;
  return line;
}

/** The inline code spans of a Markdown text, with the line they start on. */
function codeSpans(text: string): Found[] {
  return [...text.matchAll(/`([^`\n]+)`/g)].map((match) => ({
    line: lineAt(text, match.index),
    value: match[1] ?? '',
  }));
}

/** The targets of Markdown links that are not URLs or anchors. */
function linkTargets(text: string): Found[] {
  return [...text.matchAll(/\]\(([^)\s]+)\)/g)]
    .map((match) => ({ line: lineAt(text, match.index), value: (match[1] ?? '').split('#')[0] ?? '' }))
    .filter((found) => found.value !== '' && !/^[a-z]+:/.test(found.value));
}

/** ADC001: `pnpm <name>` where `<name>` is neither a script of package.json nor a pnpm command. */
export function checkScripts(docs: readonly AgentDoc[], scripts: ReadonlySet<string>): DocProblem[] {
  const problems: DocProblem[] = [];
  for (const doc of docs) {
    for (const span of codeSpans(doc.text)) {
      for (const match of span.value.matchAll(/(?:^|\s)pnpm\s+(\S+)/g)) {
        const name = match[1] ?? '';
        if (name.startsWith('-') || PNPM_BUILT_INS.has(name) || scripts.has(name)) continue;
        problems.push({
          path: doc.path,
          line: span.line,
          code: 'ADC001',
          message: `\`pnpm ${name}\` is not a script of package.json`,
          fix: `Name a script that exists (see the scripts of package.json), or add "${name}" there.`,
        });
      }
    }
  }
  return problems;
}

function candidatePath(value: string): string | undefined {
  const path = value.trim().replace(/:\d+(?:-\d+)?$/, '');
  if (/[\s<>*]|NNNN|YYYY/.test(path)) return undefined;
  if (ABSENT_ON_PURPOSE.some((absent) => path.startsWith(absent))) return undefined;
  const top = path.split('/')[0] ?? '';
  return path.includes('/') && TOP_LEVEL.includes(top) ? path : undefined;
}

/** ADC002: a backticked path or a link target under a top-level folder that does not exist. */
export function checkPaths(docs: readonly AgentDoc[], exists: (path: string) => boolean): DocProblem[] {
  const problems: DocProblem[] = [];
  for (const doc of docs) {
    for (const found of [...codeSpans(doc.text), ...linkTargets(doc.text)]) {
      const path = candidatePath(found.value);
      if (path === undefined || exists(path)) continue;
      problems.push({
        path: doc.path,
        line: found.line,
        code: 'ADC002',
        message: `${path} does not exist`,
        fix: 'Correct the path, or remove the sentence if the thing it names is gone.',
      });
    }
  }
  return problems;
}

/** ADC003: a code span that names a Superpowers or BieberKit skill that does not exist. */
export function checkSkills(docs: readonly AgentDoc[], local: ReadonlySet<string>): DocProblem[] {
  const problems: DocProblem[] = [];
  for (const doc of docs) {
    for (const span of codeSpans(doc.text)) {
      const superpowers = /^superpowers:([a-z-]+)$/.exec(span.value);
      const known =
        superpowers === null
          ? !/^bieberkit-[a-z-]+$/.test(span.value) || local.has(span.value)
          : SUPERPOWERS_SKILLS.has(superpowers[1] ?? '');
      if (known) continue;
      problems.push({
        path: doc.path,
        line: span.line,
        code: 'ADC003',
        message: `\`${span.value}\` is not a known skill`,
        fix: 'Use a skill of .agents/skills/ or of the Superpowers plugin; check the spelling.',
      });
    }
  }
  return problems;
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {};
}

/** ADC004: the `gate` script differs from the unconditional `run` steps of the `check` job of ci.yml, installs aside. */
export function checkGate(gate: string, ciYaml: string): DocProblem[] {
  const steps = record(record(record(parse(ciYaml))['jobs'])['check'])['steps'];
  const expected = (Array.isArray(steps) ? steps : [])
    .map(record)
    .filter((step) => step['if'] === undefined && typeof step['run'] === 'string')
    .map((step) => String(step['run']).trim())
    .filter((run) => !run.startsWith('pnpm install'));
  const actual = gate
    .split('&&')
    .map((part) => part.trim())
    .filter((part) => part !== '');
  if (actual.join(' && ') === expected.join(' && ')) return [];
  return [
    {
      path: 'package.json',
      line: 0,
      code: 'ADC004',
      message: `the gate script runs "${actual.join(' && ')}" but the check job of ci.yml runs "${expected.join(' && ')}"`,
      fix: `Set "gate" in package.json to "${expected.join(' && ')}".`,
    },
  ];
}

const PLAN_STATUS = /^- Status: (?:Proposed|In progress|(?:Done|Abandoned) on \d{4}-\d{2}-\d{2})(?:$|[,.;] )/m;

/** ADC005: a plan without a `- Status:` line, or with one that says something else than the four states of a plan. */
export function checkPlanStatus(plans: readonly AgentDoc[]): DocProblem[] {
  return plans
    .filter((plan) => !PLAN_STATUS.test(plan.text))
    .map((plan) => ({
      path: plan.path,
      line: 0,
      code: 'ADC005',
      message:
        'has no status line, or one that is not Proposed, In progress, Done on YYYY-MM-DD or Abandoned on YYYY-MM-DD',
      fix: 'Add "- Status: <state>" under the title of the plan; a Done plan is history, the roadmap is the state of the work.',
    }));
}

/** How many numbered items the `## Workflow` section of AGENTS.md has. */
export function workflowItems(agents: string): number {
  let inside = false;
  let count = 0;
  for (const line of agents.split('\n')) {
    if (line.startsWith('## ')) inside = line === '## Workflow';
    else if (inside && /^\d+\. /.test(line)) count++;
  }
  return count;
}

/** ADC006: a `Workflow N` reference to an item that the Workflow section of AGENTS.md does not have. */
export function checkWorkflowRefs(docs: readonly AgentDoc[], items: number): DocProblem[] {
  const problems: DocProblem[] = [];
  for (const doc of docs) {
    for (const match of doc.text.matchAll(/\bWorkflow (\d+)\b/g)) {
      const number = Number(match[1]);
      if (number >= 1 && number <= items) continue;
      problems.push({
        path: doc.path,
        line: lineAt(doc.text, match.index),
        code: 'ADC006',
        message: `Workflow ${number} does not exist; the Workflow of AGENTS.md has ${items} items`,
        fix: 'Name the rule instead of its number, for example "AGENTS.md, Workflow: the areas the maintainer designs".',
      });
    }
  }
  return problems;
}
