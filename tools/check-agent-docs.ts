/**
 * BieberKit
 *
 * @file        tools/check-agent-docs.ts
 * @description Fails when an agent document names a script, path or skill that does not exist, or when the gate differs from CI.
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

// Agents follow what these documents say, so a stale command, path or skill name costs them a wrong turn.
//
// Plans must say whether they are done, so that nobody continues a finished one.
//
// Usage: node tools/check-agent-docs.ts

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  checkGate,
  checkPaths,
  checkPlanStatus,
  checkScripts,
  checkSkills,
  checkWorkflowRefs,
  workflowItems,
} from './lib/agent-docs.ts';
import type { AgentDoc, DocProblem } from './lib/agent-docs.ts';

const ROOT = resolve(import.meta.dirname, '..');
const SKILLS = '.agents/skills';
const PLANS = 'docs/superpowers/plans';
const DOCS = [
  'AGENTS.md',
  'CLAUDE.md',
  'GEMINI.md',
  'CONTRIBUTING.md',
  '.github/PULL_REQUEST_TEMPLATE.md',
  'tools/README.md',
];

function read(path: string): string {
  return readFileSync(resolve(ROOT, path), 'utf8');
}

/** Only the section of the roadmap that agents follow; the rest names past and future work. Other lines are blanked to keep line numbers. */
function roadmapRules(): AgentDoc {
  let inside = false;
  const text = read('docs/ROADMAP.md')
    .split('\n')
    .map((line) => {
      if (line.startsWith('## ')) inside = line === '## How agents use this file';
      return inside ? line : '';
    })
    .join('\n');
  return { path: 'docs/ROADMAP.md', text };
}

const localSkills = readdirSync(resolve(ROOT, SKILLS), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const docs: AgentDoc[] = [
  ...DOCS.map((path) => ({ path, text: read(path) })),
  ...localSkills.map((name) => `${SKILLS}/${name}/SKILL.md`).map((path) => ({ path, text: read(path) })),
  roadmapRules(),
];

const manifest: unknown = JSON.parse(read('package.json'));
const scripts: Record<string, unknown> =
  typeof manifest === 'object' &&
  manifest !== null &&
  'scripts' in manifest &&
  typeof manifest.scripts === 'object' &&
  manifest.scripts !== null
    ? Object.fromEntries(Object.entries(manifest.scripts))
    : {};

const plans: AgentDoc[] = readdirSync(resolve(ROOT, PLANS))
  .filter((name) => name.endsWith('.md'))
  .map((name) => ({ path: `${PLANS}/${name}`, text: read(`${PLANS}/${name}`) }));

// Module specs cite AGENTS.md by Workflow number too. ADRs are records of their time and are not checked.
const moduleSpecs: AgentDoc[] = readdirSync(resolve(ROOT, 'docs/modules'))
  .filter((name) => name.endsWith('.md'))
  .map((name) => ({ path: `docs/modules/${name}`, text: read(`docs/modules/${name}`) }));

const problems: DocProblem[] = [
  ...checkScripts(docs, new Set(Object.keys(scripts))),
  ...checkPaths(docs, (path) => existsSync(resolve(ROOT, path))),
  ...checkSkills(docs, new Set(localSkills)),
  ...checkPlanStatus(plans),
  ...checkWorkflowRefs([...docs, ...moduleSpecs], workflowItems(read('AGENTS.md'))),
  ...checkGate(typeof scripts['gate'] === 'string' ? scripts['gate'] : '', read('.github/workflows/ci.yml')),
];

for (const problem of problems) {
  const where = problem.line === 0 ? problem.path : `${problem.path}:${problem.line}`;
  console.error(`${problem.code} ${where} ${problem.message}. Fix: ${problem.fix}`);
}
if (problems.length > 0) process.exit(1);
console.log(`check:agent-docs ok (${docs.length} documents, ${plans.length} plans)`);
