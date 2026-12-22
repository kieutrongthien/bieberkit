/**
 * BieberKit
 *
 * @file        tools/lib/bench-compare.ts
 * @description Compares two results of pnpm bench and names every measure that got worse by more than a threshold, 10% by default (PERF-08).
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

export interface BenchResult {
  readonly [key: string]: unknown;
}

/** Which way is worse. `rps` is the only measure where a higher number is the better one; `failedRate` is a rate, compared as an absolute difference. */
const MEASURES = [
  { key: 'listP95Ms', unit: 'ms', worse: 'higher' },
  { key: 'getP95Ms', unit: 'ms', worse: 'higher' },
  { key: 'liveP95Ms', unit: 'ms', worse: 'higher' },
  { key: 'rps', unit: 'req/s', worse: 'lower' },
  { key: 'coldStartMs', unit: 'ms', worse: 'higher' },
  { key: 'idleRssMb', unit: 'MB', worse: 'higher' },
  { key: 'adminGzipKb', unit: 'KB', worse: 'higher' },
] as const;

/** A failed-request rate above this is a regression whatever the baseline said: the k6 script has the same bound as a threshold. */
export const MAX_FAILED_RATE = 0.001;

export interface Comparison {
  readonly key: string;
  readonly unit: string;
  readonly baseline: number;
  readonly current: number;
  /** Positive when the measure got worse, in percent of the baseline. */
  readonly worsePercent: number;
  readonly regression: boolean;
}

export interface Report {
  readonly threshold: number;
  readonly comparisons: readonly Comparison[];
  /** Measures that one side has and the other lacks, or that are not numbers: a gap is a failure, not a pass. */
  readonly missing: readonly string[];
  readonly failedRate: { readonly current: number; readonly regression: boolean } | undefined;
  readonly ok: boolean;
}

function numberOf(result: BenchResult, key: string): number | undefined {
  const value = result[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/** Compares `current` against `baseline`. `threshold` is a percent: 10 fails a measure that is more than 10% worse. */
export function compareBench(baseline: BenchResult, current: BenchResult, threshold = 10): Report {
  const comparisons: Comparison[] = [];
  const missing: string[] = [];
  for (const measure of MEASURES) {
    const before = numberOf(baseline, measure.key);
    const after = numberOf(current, measure.key);
    // A measure that a run could not take is `null`, as the size of the admin is when no build is there. Both sides null is not a gap.
    if (baseline[measure.key] === null && current[measure.key] === null) continue;
    if (before === undefined || after === undefined) {
      missing.push(measure.key);
      continue;
    }
    // A baseline of zero has no percentage: any rise from zero is a regression for a "higher is worse" measure.
    const change = measure.worse === 'higher' ? after - before : before - after;
    const worsePercent = before === 0 ? (change > 0 ? Number.POSITIVE_INFINITY : 0) : (change / before) * 100;
    comparisons.push({
      key: measure.key,
      unit: measure.unit,
      baseline: before,
      current: after,
      worsePercent,
      regression: worsePercent > threshold,
    });
  }
  const rate = numberOf(current, 'failedRate');
  if (rate === undefined) missing.push('failedRate');
  const failedRate = rate === undefined ? undefined : { current: rate, regression: rate > MAX_FAILED_RATE };
  const ok = missing.length === 0 && !comparisons.some((c) => c.regression) && failedRate?.regression !== true;
  return { threshold, comparisons, missing, failedRate, ok };
}

/** The lines that the tool prints, one per measure, and the fix at the end of a failure. */
export function formatReport(report: Report): string {
  const lines = report.comparisons.map((c) => {
    const sign = c.worsePercent > 0 ? '+' : '';
    const change = Number.isFinite(c.worsePercent) ? `${sign}${c.worsePercent.toFixed(1)}%` : 'from zero';
    return `${c.regression ? 'FAIL' : 'ok  '}  ${c.key.padEnd(12)} ${String(c.baseline)} -> ${String(c.current)} ${c.unit} (${change} worse)`;
  });
  if (report.failedRate !== undefined)
    lines.push(
      `${report.failedRate.regression ? 'FAIL' : 'ok  '}  ${'failedRate'.padEnd(12)} ${String(report.failedRate.current)} (limit ${String(MAX_FAILED_RATE)})`,
    );
  for (const key of report.missing) lines.push(`FAIL  ${key.padEnd(12)} missing or not a number in one of the files`);
  lines.push(
    report.ok
      ? `bench:compare ok (no measure is more than ${String(report.threshold)}% worse)`
      : `bench:compare failed. Fix: find the change that made the measure worse (PERF-08); a result that is better or the same is never a failure. Run both files on the same machine.`,
  );
  return `${lines.join('\n')}\n`;
}
