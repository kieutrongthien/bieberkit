/**
 * BieberKit
 *
 * @file        tools/permission-module-labels.test.ts
 * @description Every area that a first-party plugin has permissions in is named in each language of the admin, so the roles screen shows words and not a made label (UI-33).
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

const ROOT = join(import.meta.dirname, '..');
const PLUGINS = join(ROOT, 'plugins');
const LANGUAGES = ['en', 'vi', 'zh'] as const;

const names = readdirSync(PLUGINS).filter((name) => existsSync(join(PLUGINS, name, 'src/index.ts')));

/** The areas of the permissions of a plugin: `pages.read` is in `pages`, and `privacy.requests.read` is in `privacy`. */
function areasOf(plugin: string): string[] {
  const source = readFileSync(join(PLUGINS, plugin, 'src/index.ts'), 'utf8');
  const list = /\bpermissions:\s*\[([^\]]*)\]/.exec(source)?.[1] ?? '';
  return [...new Set(Array.from(list.matchAll(/'([a-z][a-z-]*)\./g), (match) => match[1] ?? ''))].filter(
    (area) => area !== '',
  );
}

/** The texts of every part, as `useCodeLabel` looks through them: a plugin may name the area of another. */
function dictionaries(language: string): string {
  return names
    .map((name) => join(PLUGINS, name, 'src/admin/messages', `${language}.ts`))
    .filter(existsSync)
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');
}

describe('UI-33 the areas of the permissions have a name', () => {
  it('UI-33 finds the areas of the plugins', () => {
    expect(names.flatMap(areasOf)).toEqual(expect.arrayContaining(['pages', 'menus', 'seo', 'privacy']));
  });

  for (const language of LANGUAGES) {
    it(`UI-33 every area of a plugin that has an admin part is named in ${language}`, () => {
      const text = dictionaries(language);
      const missing = names
        .filter((name) => existsSync(join(PLUGINS, name, 'src/admin/messages')))
        .flatMap((name) => areasOf(name).map((area) => ({ name, area })))
        .filter(({ area }) => !new RegExp(`'[a-z-]+\\.codes\\.module\\.${area}':`).test(text));
      expect(
        missing.map(({ name, area }) => `${name}: ${area}`),
        `Add <plugin>.codes.module.<area> to src/admin/messages/${language}.ts of the plugin`,
      ).toEqual([]);
    });
  }
});
