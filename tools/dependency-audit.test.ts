/**
 * BieberKit
 *
 * @file        tools/dependency-audit.test.ts
 * @description Checks the supply-chain audit of P9 on this repository: every runtime dependency has an allowed license and a line in an ADR.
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

import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { allowed, audit, hasAdrLine } from './lib/dependency-audit.ts';

const ROOT = join(import.meta.dirname, '..');

describe('P9 the runtime dependencies of the published packages', () => {
  it('P9 allows the licenses that Apache-2.0 takes, and an OR that has one of them', () => {
    for (const license of ['MIT', 'ISC', 'Apache-2.0', 'BSD-3-Clause', 'MIT-0', '(MIT OR GPL-3.0)']) {
      expect(allowed(license)).toBe(true);
    }
  });

  it('P9 refuses a copyleft license, a license that is unknown, and an AND that has one of them', () => {
    for (const license of ['GPL-3.0', 'AGPL-3.0-only', 'LGPL-2.1', 'SEE LICENSE IN LICENSE', '(MIT AND GPL-3.0)']) {
      expect(allowed(license)).toBe(false);
    }
  });

  it('P9 takes the SIL Open Font License for a font package only', () => {
    expect(allowed('OFL-1.1', '@fontsource/be-vietnam-pro')).toBe(true);
    expect(allowed('OFL-1.1', 'some-library')).toBe(false);
  });

  it('P9 finds the line of a dependency by its name, or by its scope and its short name', () => {
    const adrs = 'Uses `fastify` and `@mikro-orm/core`, `sql`, `migrations`.';
    expect(hasAdrLine(adrs, 'fastify')).toBe(true);
    expect(hasAdrLine(adrs, '@mikro-orm/core')).toBe(true);
    expect(hasAdrLine(adrs, '@mikro-orm/sql')).toBe(true);
    expect(hasAdrLine(adrs, 'left-pad')).toBe(false);
  });

  it('P9 every runtime dependency of a published package has an allowed license and a line in an ADR', () => {
    const { uses, findings } = audit(ROOT);
    expect(uses.length).toBeGreaterThan(30);
    expect(findings.filter((finding) => finding.problem !== undefined)).toEqual([]);
  });

  it('PKG-04 @bieberkit/core has no runtime dependency', () => {
    expect(audit(ROOT).uses.filter((use) => use.usedBy.includes('@bieberkit/core'))).toEqual([]);
  });
});
