/**
 * BieberKit
 *
 * @file        tools/settings-groups.test.ts
 * @description Every group of settings that a package or a plugin declares has a name in each language of the settings screen (UI-33).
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

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');
const MESSAGES = join(ROOT, 'plugins/settings/src/admin/messages');

const filesOf = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory()
      ? filesOf(path)
      : path.endsWith('.ts') && !path.endsWith('.test.ts')
        ? [path]
        : [];
  });

/** The groups of the settings that the packages and the plugins declare: `group: 'x'` and `const GROUP = 'x'` in a settings file. */
function declaredGroups(): string[] {
  const roots = [
    ...readdirSync(join(ROOT, 'plugins')).map((name) => join(ROOT, 'plugins', name, 'src')),
    ...readdirSync(join(ROOT, 'packages')).map((name) => join(ROOT, 'packages', name, 'src')),
  ];
  const found = new Set<string>();
  for (const root of roots) {
    let files: string[];
    try {
      files = filesOf(root).filter((file) => /\/src\/settings(\.ts|\/)/.test(file));
    } catch {
      continue;
    }
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/\bgroup: '([a-z][a-z-]*)'|\bGROUP = '([a-z][a-z-]*)'/g)) {
        const name = match[1] ?? match[2];
        if (name !== undefined) found.add(name);
      }
    }
  }
  return [...found].toSorted();
}

describe('UI-33 the groups of the settings screen', () => {
  const groups = declaredGroups();

  it('UI-33 finds the groups that the packages and the plugins declare', () => {
    expect(groups).toEqual(expect.arrayContaining(['appearance', 'general', 'media', 'documents', 'privacy']));
  });

  for (const language of ['en', 'vi', 'zh']) {
    it(`UI-33 every group has a name in ${language}, so that the screen shows words and not the id of the group`, () => {
      const dictionary = readFileSync(join(MESSAGES, `${language}.ts`), 'utf8');
      const missing = groups.filter((group) => !dictionary.includes(`'settings.group.${group}':`));
      expect(
        missing,
        `Add settings.group.<id> for ${missing.join(', ')} to plugins/settings/src/admin/messages/${language}.ts`,
      ).toEqual([]);
    });
  }
});
