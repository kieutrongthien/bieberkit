/**
 * BieberKit
 *
 * @file        packages/create/src/scaffold/skills.ts
 * @description Reads the Agent Skills that ship into every new project, and gives each the header of the project (spec section 22.1).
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
import { fileURLToPath } from 'node:url';

/** A skill of the repository, split into what the project keeps and what it replaces. */
export interface Skill {
  readonly name: string;
  /** The front matter, `---` lines included, which an agent reads to decide whether the skill applies. */
  readonly frontMatter: string;
  /** What the header of the project says the file is. */
  readonly description: string;
  /** The text after the header of this repository. */
  readonly body: string;
}

/**
 * The folder of the skills. In the package `create-bieberkit` it is `dist/skills`, where the build copies it; run from the sources of
 * the repository it is the `skills/` at the root.
 */
export function skillsRoot(): string {
  const candidates = [
    fileURLToPath(new URL('./skills', import.meta.url)),
    fileURLToPath(new URL('../../../../skills', import.meta.url)),
  ];
  const found = candidates.find(
    (path) => existsSync(path) && readdirSync(path).some((name) => name.startsWith('bieberkit-')),
  );
  if (found === undefined)
    throw new Error('The skills of the framework are not in this installation of create-bieberkit.');
  return found;
}

const FRONT_MATTER = /^(---\n[\s\S]*?\n---\n)\s*/;
const REPO_HEADER = /^<!--[\s\S]*?-->\n\s*/;

/** The skills in the order of their names. */
export function readSkills(root: string = skillsRoot()): Skill[] {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(root, entry.name, 'SKILL.md')))
    .map((entry) => {
      const text = readFileSync(join(root, entry.name, 'SKILL.md'), 'utf8');
      const front = FRONT_MATTER.exec(text);
      const rest = text.slice(front?.[0].length ?? 0);
      const header = REPO_HEADER.exec(rest);
      const description = /@description\s+(.+)/.exec(header?.[0] ?? '')?.[1] ?? `The skill ${entry.name}.`;
      return {
        name: entry.name,
        frontMatter: front?.[1] ?? '',
        description,
        body: rest.slice(header?.[0].length ?? 0),
      };
    })
    .toSorted((a, b) => (a.name < b.name ? -1 : 1));
}
