/**
 * BieberKit
 *
 * @file        tools/check-dependencies.ts
 * @description Prints the supply-chain audit of P9 and fails when a runtime dependency has a license that Apache-2.0 does not take or no ADR line.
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

import { resolve } from 'node:path';
import { audit } from './lib/dependency-audit.ts';

// Usage: node tools/check-dependencies.ts [--list]
// Needs an installed workspace (`pnpm install`). Exit code 1 when a runtime dependency of a published package has a license that is not
// allowed, or is not named in any ADR (P9).

const ROOT = resolve(import.meta.dirname, '..');
const { uses, findings } = audit(ROOT);
const bad = findings.filter((finding) => finding.problem !== undefined);
if (process.argv.includes('--list')) {
  for (const use of uses) {
    const finding = findings.find((entry) => entry.name === use.name);
    process.stdout.write(
      `${use.name}  ${use.versions.join(',')}  ${finding?.license ?? ''}  ${use.usedBy.join(', ')}\n`,
    );
  }
}
for (const finding of bad) {
  const fix =
    finding.problem === 'adr'
      ? 'Add a line with its reason, its maintainer and its license to an ADR (skill bieberkit-write-adr).'
      : 'Use a dependency whose license Apache-2.0 takes, or write an ADR that says why this one is fine.';
  process.stdout.write(`${finding.name}  ${finding.problem}  (${finding.license})\n    Fix: ${fix}\n`);
}
process.stdout.write(
  bad.length === 0
    ? `check:dependencies ok (${uses.length} dependencies)\n`
    : `${bad.length} problem(s). Standard: P9.\n`,
);
process.exitCode = bad.length === 0 ? 0 : 1;
