/**
 * BieberKit
 *
 * @file        tools/bench-compare.ts
 * @description Command of pnpm bench:compare: reads two results of pnpm bench and exits with 1 when a measure got worse by more than 10% (PERF-08).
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

import { readFileSync } from 'node:fs';
import { compareBench, formatReport } from './lib/bench-compare.ts';
import type { BenchResult } from './lib/bench-compare.ts';

// Usage: node tools/bench-compare.ts <baseline.json> <current.json> [--threshold <percent>]
// `pnpm bench` prints the JSON of a run on its standard output; keep the one of the last release as the baseline.

const args = process.argv.slice(2);
const at = args.indexOf('--threshold');
const threshold = at === -1 ? 10 : Number(args[at + 1]);
const files = args.filter((arg, index) => !arg.startsWith('--') && (at === -1 || index !== at + 1));
if (files.length !== 2 || !Number.isFinite(threshold) || threshold < 0) {
  process.stderr.write('Usage: node tools/bench-compare.ts <baseline.json> <current.json> [--threshold <percent>]\n');
  process.exit(2);
}

function isResult(value: unknown): value is BenchResult {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function read(path: string): BenchResult | undefined {
  try {
    const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'));
    return isResult(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

const [baselinePath, currentPath] = files;
const baseline = baselinePath === undefined ? undefined : read(baselinePath);
const current = currentPath === undefined ? undefined : read(currentPath);
if (baseline === undefined || current === undefined) {
  process.stderr.write('Each file must be the JSON that pnpm bench prints.\n');
  process.exit(2);
}

const report = compareBench(baseline, current, threshold);
process.stdout.write(formatReport(report));
process.exitCode = report.ok ? 0 : 1;
