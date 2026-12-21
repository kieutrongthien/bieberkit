/**
 * BieberKit
 *
 * @file        packages/cli/src/upgrade.ts
 * @description The plan of bieberkit upgrade: the manifests that pin the framework, the version compare and the codemods of a release.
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

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CliError } from './errors.ts';

/** A change of source that a breaking release needs (section 24.2). It answers the files that it changed, relative to the root. */
export interface Codemod {
  readonly id: string;
  /** The release that needs it: it runs for a project that is on an earlier version and goes to this one or a later one. */
  readonly version: string;
  readonly describe: string;
  run(root: string): readonly string[];
}

/** The codemods of the releases, in no order: `codemodsFor` sorts them. None yet: no release has broken the API of a project. */
export const CODEMODS: readonly Codemod[] = [];

const VERSION = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;
const GROUPS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'] as const;

export const isVersion = (text: string): boolean => VERSION.test(text);

/** Semantic Versioning order, with a pre-release before its release. A text that is not a version gives `NaN`. */
export function compareVersions(left: string, right: string): number {
  const a = VERSION.exec(left);
  const b = VERSION.exec(right);
  if (a === null || b === null) return Number.NaN;
  for (const index of [1, 2, 3] as const) {
    const difference = Number(a[index]) - Number(b[index]);
    if (difference !== 0) return difference;
  }
  if (a[4] === b[4]) return 0;
  if (a[4] === undefined) return 1;
  if (b[4] === undefined) return -1;
  const one = a[4].split('.');
  const two = b[4].split('.');
  for (let at = 0; at < Math.max(one.length, two.length); at += 1) {
    const x = one[at];
    const y = two[at];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const numbers = /^\d+$/.test(x) && /^\d+$/.test(y);
    if (x !== y) return numbers ? Number(x) - Number(y) : x < y ? -1 : 1;
  }
  return 0;
}

/** The packages of the framework: one version for all of them (section 24.2). A community plugin is not one. */
export const isFrameworkPackage = (name: string): boolean => name === 'bieberkit' || name.startsWith('@bieberkit/');

interface Manifest {
  readonly path: string;
  readonly text: string;
  readonly json: Record<string, unknown>;
}

/** The `package.json` of the root, of each app and of each package of the project (section 4.2). */
function manifestsOf(root: string): Manifest[] {
  const paths = ['package.json'];
  for (const folder of ['apps', 'packages']) {
    if (!existsSync(join(root, folder))) continue;
    for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
      if (entry.isDirectory()) paths.push(`${folder}/${entry.name}/package.json`);
    }
  }
  return paths.toSorted().flatMap((path) => {
    if (!existsSync(join(root, path))) return [];
    const text = readFileSync(join(root, path), 'utf8');
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? [{ path, text, json: Object.fromEntries(Object.entries(parsed)) }]
      : [];
  });
}

/** A pin that a person wrote as a version. `workspace:`, `catalog:`, `link:`, `file:` and ranges are theirs to keep. */
const isPinned = (spec: unknown): spec is string => typeof spec === 'string' && VERSION.test(spec);

export interface Upgrade {
  /** The version of the project now: the pin of `bieberkit`, or else the lowest of the framework packages. */
  readonly from: string;
  readonly to: string;
  /** The manifests that change, in the order of their paths. */
  readonly files: readonly string[];
  readonly codemods: readonly Codemod[];
  /** Writes the manifests. Answers a function that puts them back as they were. */
  apply(): () => void;
}

export function codemodsFor(from: string, to: string, all: readonly Codemod[] = CODEMODS): Codemod[] {
  return all
    .filter((codemod) => compareVersions(codemod.version, from) > 0 && compareVersions(codemod.version, to) <= 0)
    .toSorted((a, b) => compareVersions(a.version, b.version));
}

/** What `bieberkit upgrade` would do to the project at `root`. Nothing is written until `apply`. */
export function planUpgrade(root: string, to: string, codemods: readonly Codemod[] = CODEMODS): Upgrade {
  const manifests = manifestsOf(root);
  const pins = manifests.flatMap(({ json }) =>
    GROUPS.flatMap((group) => {
      const deps: unknown = json[group];
      return typeof deps === 'object' && deps !== null
        ? Object.entries(deps).flatMap(([name, spec]) =>
            isFrameworkPackage(name) && isPinned(spec) ? [{ name, spec }] : [],
          )
        : [];
    }),
  );
  const own = pins.find((pin) => pin.name === 'bieberkit');
  const from = own?.spec ?? pins.map((pin) => pin.spec).toSorted(compareVersions)[0];
  if (from === undefined) {
    throw new CliError('The project does not pin bieberkit or any @bieberkit package at a version.', {
      code: 'BK_UPGRADE_NO_FRAMEWORK',
      fix: 'Run the command in a project made by create-bieberkit. A package that is linked (workspace:) is moved by its own repository.',
    });
  }
  if (compareVersions(to, from) < 0) {
    throw new CliError(`The project is on ${from}, which is later than ${to}.`, {
      code: 'BK_UPGRADE_DOWNGRADE',
      fix: 'Upgrade does not go back. Pick a later version with --to, or restore the project from git.',
    });
  }
  const changed = manifests.flatMap((manifest) => {
    let touched = false;
    const json = structuredClone(manifest.json);
    for (const group of GROUPS) {
      const deps = json[group];
      if (typeof deps !== 'object' || deps === null) continue;
      for (const [name, spec] of Object.entries(deps)) {
        if (isFrameworkPackage(name) && isPinned(spec) && spec !== to) {
          Reflect.set(deps, name, to);
          touched = true;
        }
      }
    }
    const indent = /^\{\n( +)"/.exec(manifest.text)?.[1]?.length ?? 2;
    return touched ? [{ manifest, text: `${JSON.stringify(json, null, indent)}\n` }] : [];
  });
  return {
    from,
    to,
    files: changed.map((entry) => entry.manifest.path),
    codemods: codemodsFor(from, to, codemods),
    apply() {
      for (const { manifest, text } of changed) writeFileSync(join(root, manifest.path), text);
      return () => {
        for (const { manifest } of changed) writeFileSync(join(root, manifest.path), manifest.text);
      };
    },
  };
}
