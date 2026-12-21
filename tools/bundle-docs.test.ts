/**
 * BieberKit
 *
 * @file        tools/bundle-docs.test.ts
 * @description Checks that each package carries docs of its own version and that llms.txt lists them (spec section 22.1).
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
import { bundleDocs, PACKAGE_DOCS, packagesOf, UNBUNDLED_DOCS } from './lib/bundle-docs.ts';

const ROOT = join(import.meta.dirname, '..');
const bundle = bundleDocs(ROOT);
const packages = packagesOf(ROOT);

describe('22.1 the docs that each package carries', () => {
  it('22.1 every doc of docs/modules is carried by a package, or has a reason not to be', () => {
    const carried = new Set(Object.values(PACKAGE_DOCS).flat());
    const docs = [
      ...readdirSync(join(ROOT, 'docs', 'modules')).map((name) => `modules/${name}`),
      ...readdirSync(join(ROOT, 'docs', 'guides')).map((name) => `guides/${name}`),
    ].filter((name) => name.endsWith('.md'));
    expect(docs.filter((name) => !carried.has(name) && UNBUNDLED_DOCS[name] === undefined)).toEqual([]);
  });

  it('22.1 names only packages and docs that exist, and no doc both carried and set aside', () => {
    for (const [dir, docs] of Object.entries(PACKAGE_DOCS)) {
      expect(existsSync(join(ROOT, dir, 'package.json')), dir).toBe(true);
      for (const doc of docs) expect(existsSync(join(ROOT, 'docs', doc)), doc).toBe(true);
    }
    const carried = new Set(Object.values(PACKAGE_DOCS).flat());
    expect(Object.keys(UNBUNDLED_DOCS).filter((name) => carried.has(name))).toEqual([]);
    for (const name of Object.keys(UNBUNDLED_DOCS)) expect(existsSync(join(ROOT, 'docs', name)), name).toBe(true);
  });

  it('22.1 gives each published package at least one doc, stamped with the version of the package', () => {
    for (const facts of packages) {
      const own = bundle.filter((file) => file.path.startsWith(`${facts.dir}/docs/`) && file.path.endsWith('.md'));
      expect(own.length, facts.name).toBeGreaterThan(0);
      for (const file of own) expect(file.content, file.path).toContain(`Bundled with ${facts.name} ${facts.version}`);
    }
  });

  it('22.1 lists every doc of every package in the llms.txt of core, at the versions of this repository', () => {
    const llms = bundle.find((file) => file.path === 'packages/core/docs/llms.txt')?.content ?? '';
    expect(llms.startsWith('# BieberKit\n\n> ')).toBe(true);
    for (const facts of packages) expect(llms, facts.name).toContain(`## ${facts.name} ${facts.version}`);
    for (const file of bundle.filter((entry) => entry.path.endsWith('.md'))) {
      const [, dir, name] = /^((?:packages|plugins)\/[^/]+)\/docs\/(.+)$/.exec(file.path) ?? [];
      const facts = packages.find((candidate) => candidate.dir === dir);
      expect(llms, file.path).toContain(`](node_modules/${facts?.name}/docs/${name})`);
    }
  });

  it('22.1 is listed in the files of each published package, so the tarball carries it', () => {
    for (const facts of packages) {
      const json: { files?: string[] } = JSON.parse(readFileSync(join(ROOT, facts.dir, 'package.json'), 'utf8'));
      expect(json.files, facts.name).toContain('docs');
    }
  });
});
