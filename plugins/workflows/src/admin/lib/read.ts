/**
 * BieberKit
 *
 * @file        plugins/workflows/src/admin/lib/read.ts
 * @description Reads the answers of the runs API into plain rows, ignoring what is not a run (WF-06).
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

export interface RunRow {
  readonly id: string;
  readonly workflow: string;
  readonly status: string;
  readonly stepIndex: number;
  readonly attempt: number;
  readonly wakeAt: string | null;
  readonly waitEvent: string | null;
  readonly error: string | null;
  readonly createdAt: string;
}

export interface StepRow {
  readonly step: string;
  readonly phase: string;
  readonly attempt: number;
  readonly outcome: string;
  readonly error: string | null;
  readonly at: string;
}

const text = (row: unknown, key: string): string | undefined => {
  const value: unknown = Reflect.get(Object(row), key);
  return typeof value === 'string' ? value : undefined;
};

const textOrNull = (row: unknown, key: string): string | null => text(row, key) ?? null;

const whole = (row: unknown, key: string): number => {
  const value: unknown = Reflect.get(Object(row), key);
  return typeof value === 'number' ? value : 0;
};

const listOf = (input: unknown, key = 'data'): unknown[] => {
  const data: unknown = Reflect.get(Object(input), key);
  return Array.isArray(data) ? data : [];
};

function runOf(row: unknown): RunRow | undefined {
  const [id, workflow, status, createdAt] = [
    text(row, 'id'),
    text(row, 'workflow'),
    text(row, 'status'),
    text(row, 'createdAt'),
  ];
  if (id === undefined || workflow === undefined || status === undefined || createdAt === undefined) return undefined;
  return {
    id,
    workflow,
    status,
    stepIndex: whole(row, 'stepIndex'),
    attempt: whole(row, 'attempt'),
    wakeAt: textOrNull(row, 'wakeAt'),
    waitEvent: textOrNull(row, 'waitEvent'),
    error: textOrNull(row, 'error'),
    createdAt,
  };
}

/** One page of runs, and where the next one starts. */
export function readRuns(input: unknown): { rows: RunRow[]; next: string | undefined } {
  const next: unknown = Reflect.get(Object(Reflect.get(Object(input), 'meta')), 'nextCursor');
  return {
    rows: listOf(input).flatMap((row) => runOf(row) ?? []),
    next: typeof next === 'string' ? next : undefined,
  };
}

/** The history of the tries of one run. */
export function readSteps(input: unknown): StepRow[] {
  const steps = listOf(Reflect.get(Object(input), 'data'), 'steps');
  return steps.flatMap((row) => {
    const [step, phase, outcome, at] = [text(row, 'step'), text(row, 'phase'), text(row, 'outcome'), text(row, 'at')];
    if (step === undefined || phase === undefined || outcome === undefined || at === undefined) return [];
    return [{ step, phase, attempt: whole(row, 'attempt'), outcome, error: textOrNull(row, 'error'), at }];
  });
}

/** A run that has not ended, so that its screen keeps asking. */
export const isOpen = (status: string): boolean =>
  status === 'running' || status === 'waiting' || status === 'compensating';
