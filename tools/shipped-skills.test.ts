/**
 * BieberKit
 *
 * @file        tools/shipped-skills.test.ts
 * @description Checks that the skills which ship into every new project are the five of spec section 22.1, in the open Agent Skills format.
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

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SKILLS = join(import.meta.dirname, '..', 'skills');
const SHIPPED = [
  'bieberkit-add-entity',
  'bieberkit-add-module',
  'bieberkit-add-workflow',
  'bieberkit-upgrade',
  'bieberkit-write-tests',
];

describe('22.1 the skills that ship into every project', () => {
  it('22.1 are the five of the spec and no other', () => {
    const folders = readdirSync(SKILLS, { withFileTypes: true }).filter((entry) => entry.isDirectory());
    expect(folders.map((entry) => entry.name).toSorted()).toEqual(SHIPPED);
  });

  for (const name of SHIPPED) {
    it(`22.1 ${name} has its name and a description that says when to use it, and stays short`, () => {
      const text = readFileSync(join(SKILLS, name, 'SKILL.md'), 'utf8');
      const front = /^---\nname: (.+)\ndescription: (.+)\n---\n/.exec(text);
      expect(front?.[1]).toBe(name);
      expect(front?.[2]).toMatch(/\bUse (when|for|before)\b/);
      expect(text.split('\n').length).toBeLessThan(80);
    });

    it(`22.1 ${name} names only commands that bieberkit has`, () => {
      const text = readFileSync(join(SKILLS, name, 'SKILL.md'), 'utf8');
      const known = new Set([
        'check',
        'generate',
        'routes',
        'test',
        'migrate',
        'migrate:make',
        'make:module',
        'make:entity',
        'make:job',
        'make:plugin',
        'upgrade',
        'add',
        'openapi',
        'client:generate',
      ]);
      const used = [...text.matchAll(/`bieberkit ([a-z][a-z:-]*)/g)].map((match) => match[1] ?? '');
      expect(used.filter((command) => !known.has(command))).toEqual([]);
    });
  }
});
