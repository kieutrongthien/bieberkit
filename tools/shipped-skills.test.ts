/**
 * BieberKit
 *
 * @file        tools/shipped-skills.test.ts
 * @description Holds the skills that ship into every project (section 22.1, ADR 0070): the list, the shape, the references, the commands and the paths into the bundled docs.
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

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMMANDS } from '../packages/cli/src/run.ts';
import { bundleDocs } from './lib/bundle-docs.ts';

const ROOT = join(import.meta.dirname, '..');
const SKILLS = join(ROOT, 'skills');
const NAMES = readdirSync(SKILLS, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .toSorted();
const BACKTICKED = /`(bieberkit-[a-z-]+)`/g;
const namesIn = (text: string): string[] =>
  [...new Set([...text.matchAll(BACKTICKED)].map((match) => match[1] ?? ''))].toSorted();

/** Every Markdown file of a skill, as a path relative to the folder of the skill. */
function filesOf(name: string, prefix = ''): string[] {
  return readdirSync(join(SKILLS, name, prefix), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesOf(name, `${prefix}${entry.name}/`) : [`${prefix}${entry.name}`],
  );
}

const read = (name: string, file: string): string => readFileSync(join(SKILLS, name, file), 'utf8');
/** The code of a text: fenced blocks and inline spans. A command in prose is not a promise. */
const codeOf = (text: string): string => (text.match(/```[\s\S]*?```|`[^`\n]+`/g) ?? []).join('\n');
/** A file of a skill without its header comment. */
const bare = (name: string, file: string): string => read(name, file).replace(/^<!--[\s\S]*?-->\n\s*/, '');
const docs = new Set(bundleDocs(ROOT).map((file) => file.path));
const COMMAND_NAMES = new Set(COMMANDS.map((command) => command.name));

describe('22.1 the skills that ship into every project', () => {
  it('22.1 the folders are the skills that section 22.1 and skills/README.md list, and there are at least fourteen', () => {
    const spec = readFileSync(join(ROOT, 'docs', 'spec', 'SPEC.md'), 'utf8');
    const row = /^\| Agent Skills \|(.*)\|$/m.exec(spec)?.[1] ?? '';
    expect(namesIn(row)).toEqual(NAMES);
    expect(namesIn(readFileSync(join(SKILLS, 'README.md'), 'utf8'))).toEqual(NAMES);
    expect(NAMES.length).toBeGreaterThanOrEqual(14);
    expect(NAMES).toContain('bieberkit-start-here');
  });

  it('22.1 bieberkit-start-here names every other skill, so that an agent can find each from one place', () => {
    const start = read('bieberkit-start-here', 'SKILL.md');
    expect(NAMES.filter((name) => name !== 'bieberkit-start-here' && !start.includes(name))).toEqual([]);
  });

  for (const name of NAMES) {
    describe(`skill ${name}`, () => {
      const skill = read(name, 'SKILL.md');
      const files = filesOf(name);
      const references = files.filter((file) => file !== 'SKILL.md');

      it('22.1 has its name and a description that says when to use it, and stays under 80 lines', () => {
        const front = /^---\nname: (.+)\ndescription: (.+)\n---\n/.exec(skill);
        expect(front?.[1]).toBe(name);
        expect(front?.[2]).toMatch(/\bUse (when|for|before)\b/);
        expect((front?.[2] ?? '').length).toBeLessThanOrEqual(1024);
        expect(skill.split('\n').length).toBeLessThan(80);
      });

      it('22.1 holds only Markdown files, in SKILL.md and in references/', () => {
        expect(files.filter((file) => file !== 'SKILL.md' && !/^references\/[a-z0-9-]+\.md$/.test(file))).toEqual([]);
      });

      it('22.1 has a section References that links each file of references/ and every link leads to a file', () => {
        expect(skill).toMatch(/^## References$/m);
        const linked = [...skill.matchAll(/\]\((references\/[^)#]+)/g)].map((match) => match[1] ?? '');
        expect(linked.filter((path) => !existsSync(join(SKILLS, name, path)))).toEqual([]);
        expect(references.filter((file) => !linked.includes(file))).toEqual([]);
      });

      it('22.1 points into the docs of the installed version, and each path is a file that docs:bundle makes', () => {
        const used = [...skill.matchAll(/node_modules\/(@bieberkit\/[a-z0-9-]+|bieberkit)\/docs\/([\w.-]+\.md)/g)];
        expect(used.length).toBeGreaterThan(0);
        const text = [skill, ...references.map((file) => read(name, file))].join('\n');
        const found = [...text.matchAll(/node_modules\/(@bieberkit\/[a-z0-9-]+|bieberkit)\/docs\/([\w.-]+\.md)/g)].map(
          (match) => `${match[1]}/docs/${match[2]}`,
        );
        const known = new Set([...docs].map((path) => path));
        const byName = new Map<string, string>(
          [...docs].map((path) => {
            const dir = path.split('/docs/')[0] ?? '';
            const json: unknown = JSON.parse(readFileSync(join(ROOT, dir, 'package.json'), 'utf8'));
            return [`${String(Reflect.get(Object(json), 'name'))}/docs/${path.split('/docs/')[1]}`, path];
          }),
        );
        expect(known.size).toBeGreaterThan(0);
        expect(found.filter((path) => !byName.has(path))).toEqual([]);
      });

      it('22.1 names only commands that bieberkit has', () => {
        const text = [skill, ...references.map((file) => read(name, file))].join('\n');
        const used = [...codeOf(text).matchAll(/(?:^|[\s`$])bieberkit ([a-z][a-z0-9:-]*)/gm)].map(
          (match) => match[1] ?? '',
        );
        expect(used.filter((command) => !COMMAND_NAMES.has(command))).toEqual([]);
      });

      it('22.1 does not cite an ADR or a spec ID of the repository, which a project cannot read', () => {
        const text = [skill, ...references.map((file) => read(name, file))].join('\n');
        expect(text.match(/\bADR \d+/g) ?? []).toEqual([]);
      });

      it('22.1 its references have a title and a short summary before the first section', () => {
        expect(references.filter((file) => !/^# .+\n\n[^#\n].+/.test(bare(name, file)))).toEqual([]);
        expect(references.filter((file) => read(name, file).split('\n').length >= 400)).toEqual([]);
      });
    });
  }
});
