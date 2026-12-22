/**
 * BieberKit
 *
 * @file        tools/bench-compare.test.ts
 * @description Tests of the comparison of two results of pnpm bench (PERF-08).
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

import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compareBench, formatReport } from './lib/bench-compare.ts';

const BASELINE = {
  listP95Ms: 30,
  getP95Ms: 15,
  liveP95Ms: 1,
  rps: 1000,
  failedRate: 0,
  coldStartMs: 1700,
  idleRssMb: 120,
  adminGzipKb: 371,
};

const run = (...args: string[]): number | null =>
  spawnSync(process.execPath, [join(import.meta.dirname, 'bench-compare.ts'), ...args], { encoding: 'utf8' }).status;

describe('PERF-08 compare two results of pnpm bench', () => {
  it('PERF-08 passes a run that is the same or better', () => {
    const better = { ...BASELINE, listP95Ms: 20, rps: 1200, idleRssMb: 100 };
    expect(compareBench(BASELINE, better).ok).toBe(true);
    expect(compareBench(BASELINE, BASELINE).ok).toBe(true);
  });

  it('PERF-08 passes a change of exactly 10% and fails one above it', () => {
    expect(compareBench(BASELINE, { ...BASELINE, listP95Ms: 33 }).ok).toBe(true);
    const report = compareBench(BASELINE, { ...BASELINE, listP95Ms: 33.1 });
    expect(report.ok).toBe(false);
    expect(report.comparisons.filter((c) => c.regression).map((c) => c.key)).toEqual(['listP95Ms']);
  });

  it('PERF-08 reads a lower throughput as worse and a higher one as better', () => {
    expect(compareBench(BASELINE, { ...BASELINE, rps: 850 }).ok).toBe(false);
    expect(compareBench(BASELINE, { ...BASELINE, rps: 5000 }).ok).toBe(true);
  });

  it('PERF-08 fails a rise from a baseline of zero', () => {
    expect(compareBench({ ...BASELINE, liveP95Ms: 0 }, { ...BASELINE, liveP95Ms: 1 }).ok).toBe(false);
  });

  it('PERF-08 fails when failed requests are above the bound, whatever the baseline', () => {
    expect(compareBench(BASELINE, { ...BASELINE, failedRate: 0.01 }).ok).toBe(false);
    expect(compareBench({ ...BASELINE, failedRate: 0.01 }, { ...BASELINE, failedRate: 0.01 }).ok).toBe(false);
  });

  it('PERF-08 fails when a measure is missing, and does not pass a gap', () => {
    const { getP95Ms: _gone, ...without } = BASELINE;
    const report = compareBench(BASELINE, without);
    expect(report.ok).toBe(false);
    expect(report.missing).toContain('getP95Ms');
    expect(compareBench(BASELINE, { ...BASELINE, rps: 'fast' }).ok).toBe(false);
  });

  it('PERF-08 skips a measure that neither run could take, and fails one that only a run lacks', () => {
    const none = { ...BASELINE, adminGzipKb: null };
    expect(compareBench(none, none).ok).toBe(true);
    expect(compareBench(none, none).missing).toEqual([]);
    expect(compareBench(BASELINE, none).missing).toEqual(['adminGzipKb']);
    expect(compareBench(none, BASELINE).ok).toBe(false);
  });

  it('PERF-08 takes another threshold', () => {
    const slower = { ...BASELINE, getP95Ms: 16.5 };
    expect(compareBench(BASELINE, slower, 5).ok).toBe(false);
    expect(compareBench(BASELINE, slower, 20).ok).toBe(true);
  });

  it('PERF-08 names the measure and the fix in the output', () => {
    const text = formatReport(compareBench(BASELINE, { ...BASELINE, coldStartMs: 2500 }));
    expect(text).toContain('FAIL  coldStartMs');
    expect(text).toContain('Fix:');
  });

  it('PERF-08 the command exits with 0, 1 and 2', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bk-bench-compare-'));
    try {
      const write = (name: string, value: unknown): string => {
        const path = join(dir, name);
        writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value));
        return path;
      };
      const base = write('base.json', BASELINE);
      expect(run(base, write('same.json', BASELINE))).toBe(0);
      expect(run(base, write('slow.json', { ...BASELINE, getP95Ms: 30 }))).toBe(1);
      expect(run(base, write('bad.json', 'not json'))).toBe(2);
      expect(run(base)).toBe(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
