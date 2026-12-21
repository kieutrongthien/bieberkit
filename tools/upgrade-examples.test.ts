/**
 * BieberKit
 *
 * @file        tools/upgrade-examples.test.ts
 * @description Upgrades the sample apps of examples/ from the previous release to this one, once for each template (section 21).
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

import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createRunner } from '../packages/create/src/kit/run.ts';
import { createCommand } from '../packages/create/src/commands/create.ts';
import { BUILTIN_TEMPLATES } from '../packages/create/src/index.ts';
import { codemodsFor, compareVersions, isFrameworkPackage, planUpgrade } from '../packages/cli/src/upgrade.ts';

const ROOT = join(import.meta.dirname, '..');
const EXAMPLES = join(ROOT, 'examples');
const manifest = (path: string): { version: string } => JSON.parse(readFileSync(path, 'utf8'));
// The release train: the CLI says the version that `bieberkit upgrade` moves a project to.
const CURRENT = manifest(join(ROOT, 'packages', 'cli', 'package.json')).version;

const folders: string[] = [];
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});
const scratch = (): string => {
  const folder = mkdtempSync(join(tmpdir(), 'bk-example-'));
  folders.push(folder);
  return folder;
};

const MANIFESTS = ['package.json', 'apps/admin/package.json', 'apps/server/package.json', 'apps/site/package.json'];
type Deps = Record<string, string>;

/** The @bieberkit dependencies of each manifest of a project, by path. */
function pinsOf(root: string): Record<string, Deps> {
  const found: Record<string, Deps> = {};
  for (const path of MANIFESTS) {
    if (!existsSync(join(root, path))) continue;
    const json: Record<string, unknown> = JSON.parse(readFileSync(join(root, path), 'utf8'));
    const all: Deps = {};
    for (const group of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
      const deps = json[group];
      if (typeof deps === 'object' && deps !== null) Object.assign(all, deps);
    }
    found[path] = Object.fromEntries(Object.entries(all).filter(([name]) => isFrameworkPackage(name)));
  }
  return found;
}

/** A new project of the template, made by this release: what the upgraded example is measured against. */
async function fresh(template: string): Promise<string> {
  const cwd = scratch();
  let n = 0;
  const run = createRunner({
    name: 'create-bieberkit',
    version: '0.0.0',
    single: 'create',
    commands: [
      createCommand({
        exec: async () => undefined,
        gitUser: () => ({ name: 'Example Author', email: 'example@example.com' }),
        random: () => `secret-${String((n += 1))}`,
        now: () => new Date('2026-12-01T00:00:00Z'),
        framework: CURRENT,
      }),
    ],
  });
  const code = await run(['app', '--yes', '--template', template, '--no-install', '--no-git'], {
    stdout: () => undefined,
    stderr: () => undefined,
    cwd,
  });
  expect(code).toBe(0);
  return join(cwd, 'app');
}

describe('24.2 the sample apps of examples/', () => {
  const templates = Object.keys(BUILTIN_TEMPLATES);

  it('21 has no folder that is not a template, and the README', () => {
    const names = readdirSync(EXAMPLES).filter((name) => name !== 'README.md');
    expect(names.toSorted()).toEqual(templates.filter((name) => existsSync(join(EXAMPLES, name))).toSorted());
  });

  for (const template of templates) {
    describe(`the ${template} template`, () => {
      it(`21 has a sample app of the release before this one, so a new template cannot ship without one`, () => {
        expect(
          existsSync(join(EXAMPLES, template, 'package.json')),
          `Add examples/${template} (examples/README.md says how).`,
        ).toBe(true);
        const from = planUpgrade(join(EXAMPLES, template), CURRENT).from;
        expect(
          compareVersions(from, CURRENT),
          `examples/${template} is on ${from}, not before ${CURRENT}.`,
        ).toBeLessThan(0);
      });

      it('P11 upgrade moves every @bieberkit package of the sample app to this release, and a second run changes nothing', () => {
        const copy = join(scratch(), template);
        cpSync(join(EXAMPLES, template), copy, { recursive: true });
        const plan = planUpgrade(copy, CURRENT);
        plan.apply();
        const behind = Object.entries(pinsOf(copy)).flatMap(([path, pins]) =>
          Object.entries(pins)
            .filter(([, version]) => version !== CURRENT)
            .map(([name, version]) => `${path}: ${name}@${version}`),
        );
        expect(behind).toEqual([]);
        expect(planUpgrade(copy, CURRENT).files).toEqual([]);
      });

      it('24.2 the upgraded sample app uses no @bieberkit package that a new project of the template does not, unless a codemod says so', async () => {
        const copy = join(scratch(), template);
        cpSync(join(EXAMPLES, template), copy, { recursive: true });
        const plan = planUpgrade(copy, CURRENT);
        plan.apply();
        const current = pinsOf(await fresh(template));
        const gone = Object.entries(pinsOf(copy)).flatMap(([path, pins]) =>
          Object.keys(pins)
            .filter((name) => current[path]?.[name] === undefined)
            .map((name) => `${path}: ${name}`),
        );
        // A package that a release dropped or renamed needs a codemod, which says so in its description.
        const explained = codemodsFor(plan.from, CURRENT)
          .map((codemod) => codemod.describe)
          .join('\n');
        expect(gone.filter((line) => !explained.includes(line.split(': ')[1] ?? ''))).toEqual([]);
      });
    });
  }
});
