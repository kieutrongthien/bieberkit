/**
 * BieberKit
 *
 * @file        tools/spec.ts
 * @description Prints a requirement of the spec with the places that cite it, or one numbered section, instead of the whole file.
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

// docs/spec/SPEC.md is over 200 KB. This prints only the part a task needs.
//
// Usage:
//   node tools/spec.ts MOD-16 [BPL-01 ...]   the definition in the spec and the module specs, then the docs and tests citing it
//   node tools/spec.ts 7.4                   one numbered section of the spec, with its subsections
//   node tools/spec.ts --roadmap [M2.4]      the open items of the roadmap by milestone, or of one milestone
//   --all                                    list every citation, not the first ten of each group

import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { findDefinitions, findReferences, findSection, openRoadmapItems, parseQuery } from './lib/spec.ts';
import type { Reference, SpecDoc } from './lib/spec.ts';

const ROOT = resolve(import.meta.dirname, '..');
const SPEC = 'docs/spec/SPEC.md';
const ROADMAP = 'docs/ROADMAP.md';
const LIMIT = 10;
const WIDTH = 160;

// The tests of this tool quote sample IDs, which would show up under every real one.
const SELF_TESTS = 'tools/lib/spec.test.ts';

function load(patterns: readonly string[]): SpecDoc[] {
  return globSync([...patterns], { cwd: ROOT })
    .filter((path) => !path.includes('node_modules') && path !== SELF_TESTS)
    .toSorted()
    .map((path) => ({ path, text: readFileSync(resolve(ROOT, path), 'utf8') }));
}

const args = process.argv.slice(2);
const all = args.includes('--all');
const queries = args.filter((arg) => arg !== '--all');

function cut(text: string): string {
  return text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text;
}

if (queries[0] === '--roadmap') {
  const wanted = queries[1];
  const items = openRoadmapItems({ path: ROADMAP, text: readFileSync(resolve(ROOT, ROADMAP), 'utf8') }).filter(
    (item) => wanted === undefined || item.milestone === wanted || item.milestone.startsWith(`${wanted} `),
  );
  if (items.length === 0) {
    console.error(
      wanted === undefined
        ? `Every item of ${ROADMAP} is ticked.`
        : `SPC004 ${ROADMAP} has no open item under a milestone "${wanted}". Fix: pnpm spec --roadmap lists the milestones with open items.`,
    );
    process.exit(wanted === undefined ? 0 : 1);
  }
  let milestone: string | undefined;
  for (const item of items) {
    if (item.milestone !== milestone) {
      console.log(`${milestone === undefined ? '' : '\n'}${item.milestone}`);
      milestone = item.milestone;
    }
    console.log(`  ${ROADMAP}:${item.line}  ${item.tag === undefined ? '' : `[${item.tag}] `}${cut(item.text)}`);
  }
  process.exit(0);
}

if (queries.length === 0) {
  console.error('Usage: node tools/spec.ts <ID or section> ...   for example MOD-16, CMS-UX-02, 7.4');
  process.exit(2);
}

const spec = load([SPEC]);
const definers = [...spec, ...load(['docs/modules/*.md'])];
const citers = [...definers, ...load(['docs/ROADMAP.md', 'docs/adr/*.md', 'docs/guides/**/*.md'])];
const tests = load([
  'packages/*/src/**/*.test.{ts,tsx}',
  'plugins/*/src/**/*.test.{ts,tsx}',
  'tools/**/*.test.ts',
  'e2e/**/*.spec.ts',
]);

// The name of a test is the evidence for a requirement, so `it` and `describe` lines come before comments.
function named(item: Reference): number {
  return /\b(?:it|test|describe\w*)\(/.test(item.text) ? 0 : 1;
}

function list(title: string, found: readonly Reference[], id: string): void {
  if (found.length === 0) return;
  console.log(`\n${title} (${found.length}):`);
  const shown = all ? found : found.slice(0, LIMIT);
  for (const item of shown) console.log(`  ${item.path}:${item.line}  ${cut(item.text)}`);
  if (shown.length < found.length)
    console.log(`  … ${found.length - shown.length} more: node tools/spec.ts ${id} --all`);
}

let failed = false;
queries.forEach((input, index) => {
  if (index > 0) console.log(`\n${'─'.repeat(40)}\n`);
  const query = parseQuery(input);
  if (query === undefined) {
    console.error(
      `SPC001 "${input}" is not a requirement ID or a section number. Fix: pass an ID such as MOD-16 or a section such as 7.4.`,
    );
    failed = true;
    return;
  }
  if (query.kind === 'section') {
    const section = spec[0] === undefined ? undefined : findSection(spec[0], query.number);
    if (section === undefined) {
      console.error(`SPC002 ${SPEC} has no section ${query.number}. Fix: list the headings with grep -n "^#" ${SPEC}.`);
      failed = true;
      return;
    }
    console.log(`${SPEC}:${section.line}\n\n${section.text}`);
    return;
  }
  const definitions = findDefinitions(definers, query.id);
  const cited = findReferences(citers, query.id);
  const tested = findReferences(tests, query.id).toSorted((a, b) => named(a) - named(b));
  if (definitions.length === 0 && cited.length === 0 && tested.length === 0) {
    console.error(
      `SPC003 ${query.id} is not defined or cited anywhere. Fix: check the ID with grep -rn "${query.id}" docs.`,
    );
    failed = true;
    return;
  }
  if (definitions.length === 0)
    console.log(`${query.id} has no "- **${query.id}**" definition in ${SPEC} or docs/modules/.`);
  for (const found of definitions) {
    console.log(
      `${found.path}:${found.line}${found.section === undefined ? '' : `  §${found.section}`}\n${found.text}\n`,
    );
  }
  list('Cited in docs', cited, query.id);
  list('Tests', tested, query.id);
});

if (failed) process.exitCode = 1;
