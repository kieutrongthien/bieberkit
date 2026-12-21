/**
 * BieberKit
 *
 * @file        tools/plugin-permissions-coverage.test.ts
 * @description Checks that each first-party plugin with an entity that has a generated API also registers its generated permission tests on every dialect.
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

const PLUGINS = join(import.meta.dirname, '..', 'plugins');

const filesOf = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesOf(path) : path.endsWith('.ts') ? [path] : [];
  });

const sourcesOf = (dir: string): string[] => filesOf(dir).filter((file) => !file.endsWith('.test.ts'));

// An entity has a generated API when its definition sets `api: { ... }` or `api: true`.
const GENERATED_API = /^\s+api: (\{|true)/m;

describe('TST-03 the generated permission tests of the plugins', () => {
  const plugins = readdirSync(PLUGINS).filter((name) => statSync(join(PLUGINS, name)).isDirectory());

  for (const plugin of plugins) {
    const src = join(PLUGINS, plugin, 'src');
    let files: string[] = [];
    try {
      files = sourcesOf(src);
    } catch {
      continue;
    }
    const generated = files.filter((file) => GENERATED_API.test(readFileSync(file, 'utf8')));
    if (generated.length === 0) continue;

    it(`TST-03 plugin ${plugin} has an entity with a generated API, so it runs describeEntityPermissions`, () => {
      const tests = filesOf(src).filter((file) => file.endsWith('.test.ts'));
      const runs = tests.some((file) => readFileSync(file, 'utf8').includes('describeEntityPermissions('));
      expect(
        runs,
        `Add src/permissions.dialects.test.ts to ${plugin}: describeDialects + describeEntityPermissions.`,
      ).toBe(true);
    });
  }

  it('TST-03 finds the plugins that have a generated API', () => {
    const found = plugins.filter((plugin) => {
      try {
        return sourcesOf(join(PLUGINS, plugin, 'src')).some((file) => GENERATED_API.test(readFileSync(file, 'utf8')));
      } catch {
        return false;
      }
    });
    expect(found).toContain('notifications');
  });
});
