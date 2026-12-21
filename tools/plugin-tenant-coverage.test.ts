/**
 * BieberKit
 *
 * @file        tools/plugin-tenant-coverage.test.ts
 * @description Tests that every first-party plugin that has an entity with tenant: true has a test that calls it as another tenant, in the sweep of tools/tenant-isolation.test.ts or in the plugin (DATA-09, DATA-19).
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
const PLUGINS = join(ROOT, 'plugins');

const filesOf = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesOf(path) : path.endsWith('.ts') ? [path] : [];
  });

const isTest = (file: string): boolean => file.endsWith('.test.ts');

/** An entity that is scoped by tenant: its definition says `tenant: true`. */
const TENANT_ENTITY = /^\s+tenant: true,?\s*$|\btenant: true\b/m;

const sweep = readFileSync(join(import.meta.dirname, 'tenant-isolation.test.ts'), 'utf8');

function tenantPlugins(): string[] {
  return readdirSync(PLUGINS)
    .filter((name) => statSync(join(PLUGINS, name)).isDirectory())
    .filter((name) => {
      try {
        return filesOf(join(PLUGINS, name, 'src'))
          .filter((file) => !isTest(file))
          .some((file) => TENANT_ENTITY.test(readFileSync(file, 'utf8')));
      } catch {
        return false;
      }
    });
}

describe('DATA-19 the plugins with a tenant entity are called as another tenant', () => {
  it('DATA-19 finds the plugins that have an entity with tenant: true', () => {
    expect(tenantPlugins()).toEqual(expect.arrayContaining(['custom-fields', 'media', 'privacy', 'webhooks']));
  });

  for (const plugin of tenantPlugins()) {
    it(`DATA-19 plugin ${plugin} is in the sweep of tenant isolation, or has a test of its own that uses withTenant`, () => {
      const inSweep = sweep.includes(`plugins/${plugin}/src/index.ts`);
      const own = filesOf(join(PLUGINS, plugin, 'src'))
        .filter(isTest)
        .some((file) => readFileSync(file, 'utf8').includes('withTenant('));
      // The message of a failure is the name of the test: say what to add.
      expect([plugin, inSweep || own]).toEqual([plugin, true]);
    });
  }
});
