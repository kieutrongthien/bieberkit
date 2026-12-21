/**
 * BieberKit
 *
 * @file        tools/lib/dependency-audit.ts
 * @description The supply-chain audit of P9: each runtime dependency of a published package, its license, and the ADR that argues for it.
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

import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { packagesOf } from './bundle-docs.ts';

/** Licenses that are compatible with Apache-2.0 for what we ship and depend on. MPL-2.0 is file-level copyleft, so it is allowed but named. */
export const ALLOWED_LICENSES: ReadonlySet<string> = new Set([
  'MIT',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  '0BSD',
  'BlueOak-1.0.0',
  'Unlicense',
  'CC0-1.0',
  'CC-BY-4.0',
  'Python-2.0',
  'MPL-2.0',
  'MIT-0',
]);

/** The SIL Open Font License covers a font, which is data that a page loads and not code that links with ours: ADR 0039 argues for the one font. */
const FONT_LICENSES: ReadonlySet<string> = new Set(['OFL-1.1']);

export interface DependencyUse {
  readonly name: string;
  /** The packages of this repository that depend on it, as a runtime dependency. */
  readonly usedBy: readonly string[];
  readonly versions: readonly string[];
}

export interface Finding {
  readonly name: string;
  readonly license: string;
  readonly problem?: 'license' | 'adr' | 'license-unknown';
}

/** The runtime dependencies of the published packages that are not of this repository, with who uses them. */
export function runtimeDependencies(root: string): DependencyUse[] {
  const uses = new Map<string, { usedBy: Set<string>; versions: Set<string> }>();
  for (const facts of packagesOf(root)) {
    const json: unknown = JSON.parse(readFileSync(join(root, facts.dir, 'package.json'), 'utf8'));
    for (const group of ['dependencies', 'optionalDependencies']) {
      const deps = typeof json === 'object' && json !== null ? Reflect.get(json, group) : undefined;
      if (typeof deps !== 'object' || deps === null) continue;
      for (const [name, version] of Object.entries(deps)) {
        if (typeof version !== 'string' || version.startsWith('workspace:')) continue;
        const entry = uses.get(name) ?? { usedBy: new Set<string>(), versions: new Set<string>() };
        entry.usedBy.add(facts.name);
        entry.versions.add(version);
        uses.set(name, entry);
      }
    }
  }
  return [...uses.entries()]
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([name, entry]) => ({ name, usedBy: [...entry.usedBy].toSorted(), versions: [...entry.versions].toSorted() }));
}

/** The license that an installed package declares, or `unknown`. `dir` is a package that depends on it. */
export function licenseOf(root: string, usedBy: string, name: string): string {
  const facts = packagesOf(root).find((candidate) => candidate.name === usedBy);
  const path = join(root, facts?.dir ?? '', 'node_modules', name, 'package.json');
  if (!existsSync(path)) return 'unknown';
  const json: unknown = JSON.parse(readFileSync(realpathSync(path), 'utf8'));
  const license = typeof json === 'object' && json !== null ? Reflect.get(json, 'license') : undefined;
  if (typeof license === 'string') return license;
  if (typeof license === 'object' && license !== null && typeof Reflect.get(license, 'type') === 'string') {
    return String(Reflect.get(license, 'type'));
  }
  return 'unknown';
}

/** Whether an SPDX expression is allowed: any side of `OR`, and every side of `AND`. */
export function allowed(expression: string, name = ''): boolean {
  if (name.startsWith('@fontsource/') && FONT_LICENSES.has(expression)) return true;
  const cleaned = expression.replaceAll(/[()]/g, ' ').replaceAll(/\s+/g, ' ').trim();
  return cleaned.split(' OR ').some((option) => option.split(' AND ').every((id) => ALLOWED_LICENSES.has(id.trim())));
}

/** The text of every ADR, to look for the line that argues for a dependency. */
export function adrText(root: string): string {
  const folder = join(root, 'docs', 'adr');
  return readdirSync(folder)
    .filter((file) => file.endsWith('.md'))
    .map((file) => readFileSync(join(folder, file), 'utf8'))
    .join('\n');
}

/** A dependency has its line when an ADR names it, or names its scope and, in code, its own short name (the row `@mikro-orm/core`, `sql`). */
export function hasAdrLine(adrs: string, name: string): boolean {
  if (adrs.includes(`\`${name}\``) || adrs.includes(`${name} `) || adrs.includes(`${name}\``)) return true;
  const [scope, short] = name.startsWith('@') ? name.split('/') : [undefined, name];
  return scope !== undefined && adrs.includes(`${scope}/`) && adrs.includes(`\`${short}\``);
}

export function audit(root: string): { uses: DependencyUse[]; findings: Finding[] } {
  const uses = runtimeDependencies(root);
  const adrs = adrText(root);
  const findings = uses.map((use): Finding => {
    const license = licenseOf(root, use.usedBy[0] ?? '', use.name);
    if (license === 'unknown') return { name: use.name, license, problem: 'license-unknown' };
    if (!allowed(license, use.name)) return { name: use.name, license, problem: 'license' };
    if (!hasAdrLine(adrs, use.name)) return { name: use.name, license, problem: 'adr' };
    return { name: use.name, license };
  });
  return { uses, findings };
}
