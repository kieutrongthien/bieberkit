/**
 * BieberKit
 *
 * @file        tools/shipped-skills-examples.test.ts
 * @description Compiles the examples of the skills that ship into every project (ADR 0070): each ts block with a title is a file of one example project, checked with the options of a generated project.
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

import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');
const SKILLS = join(ROOT, 'skills');
// Inside a package of the workspace, so that `@bieberkit/*` and `zod` resolve as they do in a project. Git ignores it, and the test removes it.
const WORK = join(ROOT, 'packages', 'testing', '.skill-examples');
// Tests of the examples run where the config of the repository finds them: under `src` of the same package.
const RUN = join(ROOT, 'packages', 'testing', 'src', 'skill-examples-run');
const BLOCK = /^```ts title="([^"]+)"\n([\s\S]*?)\n```$/gm;

interface Example {
  readonly skill: string;
  readonly from: string;
  readonly title: string;
  readonly code: string;
}

function markdownIn(folder: string, prefix = ''): string[] {
  return readdirSync(join(folder, prefix), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? markdownIn(folder, `${prefix}${entry.name}/`)
      : entry.name.endsWith('.md')
        ? [`${prefix}${entry.name}`]
        : [],
  );
}

const SKILL_NAMES = readdirSync(SKILLS, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .toSorted();

const EXAMPLES: Example[] = SKILL_NAMES.flatMap((skill) =>
  markdownIn(join(SKILLS, skill)).flatMap((from) =>
    [...readFileSync(join(SKILLS, skill, from), 'utf8').matchAll(BLOCK)].map((match) => ({
      skill,
      from,
      title: match[1] ?? '',
      code: match[2] ?? '',
    })),
  ),
);

let problems = '';
let failures = '';

beforeAll(() => {
  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(WORK, { recursive: true });
  for (const example of EXAMPLES) {
    const path = join(WORK, example.skill, example.title);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${example.code}\n`);
  }
  writeFileSync(
    join(WORK, 'tsconfig.json'),
    JSON.stringify({
      extends: '../../../tsconfig.base.json',
      compilerOptions: { allowImportingTsExtensions: true, rewriteRelativeImportExtensions: false },
      include: ['**/*.ts'],
    }),
  );
  try {
    execFileSync('pnpm', ['exec', 'tsc', '--noEmit', '-p', join(WORK, 'tsconfig.json'), '--pretty', 'false'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: 'pipe',
    });
  } catch (error) {
    problems = String(Reflect.get(Object(error), 'stdout') ?? error);
  }
  // A block whose title ends in `.test.ts` is a test of the example: the skill is only right if it passes.
  const tested = new Set(
    EXAMPLES.filter((example) => example.title.endsWith('.test.ts')).map((example) => example.skill),
  );
  if (problems === '' && tested.size > 0) {
    rmSync(RUN, { recursive: true, force: true });
    for (const example of EXAMPLES.filter((one) => tested.has(one.skill))) {
      const path = join(RUN, example.skill, example.title);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, `${example.code}\n`);
    }
    try {
      execFileSync('pnpm', ['exec', 'vitest', 'run', 'packages/testing/src/skill-examples-run', '--reporter=default'], {
        cwd: ROOT,
        encoding: 'utf8',
        stdio: 'pipe',
      });
    } catch (error) {
      failures = `${String(Reflect.get(Object(error), 'stdout') ?? '')}\n${String(Reflect.get(Object(error), 'stderr') ?? '')}`;
    }
  }
}, 300_000);

afterAll(() => {
  rmSync(WORK, { recursive: true, force: true });
  rmSync(RUN, { recursive: true, force: true });
});

describe('22.1 the examples of the shipped skills compile', () => {
  it('22.1 every skill that has a title on a ts block uses a path of the project, once, and at least ten skills have examples', () => {
    const keys = EXAMPLES.map((example) => `${example.skill}:${example.title}`);
    expect(keys.filter((key, index) => keys.indexOf(key) !== index)).toEqual([]);
    expect(
      EXAMPLES.filter((example) => !/^(apps|plugins|packages)\/[\w./-]+\.ts$/.test(example.title)).map((e) => e.title),
    ).toEqual([]);
    expect(new Set(EXAMPLES.map((example) => example.skill)).size).toBeGreaterThanOrEqual(10);
  });

  for (const skill of SKILL_NAMES) {
    it(`22.1 ${skill} has examples that the compiler accepts`, () => {
      const lines = problems.split('\n').filter((line) => line.startsWith(`${skill}/`) || line.includes(`/${skill}/`));
      expect(lines.join('\n')).toBe('');
    });
  }

  for (const skill of SKILL_NAMES.filter((name) =>
    EXAMPLES.some((example) => example.skill === name && example.title.endsWith('.test.ts')),
  )) {
    it(`22.1 ${skill} has tests in its examples and they pass`, () => {
      expect(problems, 'the examples must compile first').toBe('');
      const lines = failures
        .split('\n')
        .filter((line) => line.includes(`skill-examples-run/${skill}/`) && /FAIL|Error/.test(line));
      expect(lines.join('\n')).toBe('');
    });
  }

  it('22.1 no test of an example failed, in any skill', () => {
    expect(failures).toBe('');
  });

  it('22.1 no error is left out of a skill', () => {
    const outside = problems
      .split('\n')
      .filter((line) => /error TS\d+/.test(line) && !SKILL_NAMES.some((skill) => line.includes(`${skill}/`)));
    expect(outside.join('\n')).toBe('');
  });
});
