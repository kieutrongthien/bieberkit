/**
 * BieberKit
 *
 * @file        tools/test-matrix.ts
 * @description Runs the whole suite once for each dialect, so that the tests of the plugins run on SQLite, PostgreSQL and MySQL and not only on the one that they default to (section 21, M2.7).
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

// Usage: node tools/test-matrix.ts [sqlite|postgres|mysql ...] [-- <vitest arguments>]

import { spawnSync } from 'node:child_process';
import { MatrixError, planOf } from './lib/test-matrix.ts';

const args = process.argv.slice(2);
const split = args.indexOf('--');
const dialects = split === -1 ? args : args.slice(0, split);
const vitest = split === -1 ? [] : args.slice(split + 1);

try {
  const results: string[] = [];
  let failed = false;
  for (const run of planOf(dialects, process.env)) {
    process.stdout.write(`\n== ${run.dialect} ==\n`);
    const result = spawnSync('pnpm', ['exec', 'vitest', 'run', ...vitest], {
      stdio: 'inherit',
      env: { ...process.env, ...run.env },
    });
    results.push(`${run.dialect}: ${result.status === 0 ? 'green' : 'FAILED'}`);
    if (result.status !== 0) failed = true;
  }
  process.stdout.write(`\ntest:matrix\n  ${results.join('\n  ')}\n`);
  process.exitCode = failed ? 1 : 0;
} catch (error) {
  if (!(error instanceof MatrixError)) throw error;
  process.stderr.write(`test:matrix: ${error.message}\n`);
  process.exitCode = 2;
}
