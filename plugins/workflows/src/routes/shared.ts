/**
 * BieberKit
 *
 * @file        plugins/workflows/src/routes/shared.ts
 * @description What the routes of the workflows plugin share: the base path, the shape of a run and of its history, and the view that leaves out the input and the outputs (WF-06).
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

import type { JsonSchema } from '@bieberkit/data/schema';
import type { RouteContext } from '@bieberkit/http';
import type { WorkflowRun, WorkflowRunSummary } from '@bieberkit/workflows';

export const BASE = '/api/v1/workflows/runs';

export const STATUSES = [
  'running',
  'waiting',
  'compensating',
  'completed',
  'compensated',
  'failed',
  'cancelled',
] as const;

export const byId = {
  type: 'object',
  properties: { id: { type: 'string', format: 'uuid' } },
  required: ['id'],
} as const;

export const idOf = (ctx: RouteContext): string => String(ctx.params['id']);

const iso = (at: number): string => new Date(at).toISOString();

const isLease = (run: WorkflowRunSummary): boolean =>
  (run.status === 'running' || run.status === 'compensating') && run.attempt === 0;

/**
 * A run as the admin sees it. The input and the outputs of a run hold what the steps worked on (a card, a person), and a screen of
 * the admin has no need of them, so they are never sent.
 */
export function viewOf(run: WorkflowRunSummary): Record<string, unknown> {
  return {
    id: run.id,
    workflow: run.workflow,
    status: run.status,
    stepIndex: run.stepIndex,
    attempt: run.attempt,
    // A run that is working on its first try has a lease in `wakeAt`, which is the end of its time and not a next try.
    wakeAt: run.wakeAt === null || isLease(run) ? null : iso(run.wakeAt),
    waitEvent: run.waitEvent,
    error: run.error,
    createdAt: iso(run.createdAt),
    updatedAt: iso(run.updatedAt),
    finishedAt: run.finishedAt === null ? null : iso(run.finishedAt),
  };
}

export function detailOf(run: WorkflowRun): Record<string, unknown> {
  return {
    ...viewOf(run),
    steps: run.steps.map((record) => ({
      step: record.step,
      phase: record.phase,
      attempt: record.attempt,
      outcome: record.outcome,
      error: record.error,
      at: iso(record.at),
    })),
  };
}

const runProperties = {
  id: { type: 'string' },
  workflow: { type: 'string' },
  status: { type: 'string' },
  stepIndex: { type: 'integer' },
  attempt: { type: 'integer' },
  wakeAt: { type: ['string', 'null'] },
  waitEvent: { type: ['string', 'null'] },
  error: { type: ['string', 'null'] },
  createdAt: { type: 'string' },
  updatedAt: { type: 'string' },
  finishedAt: { type: ['string', 'null'] },
} as const;

const runRequired = [
  'id',
  'workflow',
  'status',
  'stepIndex',
  'attempt',
  'wakeAt',
  'waitEvent',
  'error',
  'createdAt',
  'updatedAt',
  'finishedAt',
] as const;

export const run: JsonSchema = { type: 'object', properties: runProperties, required: [...runRequired] };

export const runDetail: JsonSchema = {
  type: 'object',
  properties: {
    ...runProperties,
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          step: { type: 'string' },
          phase: { type: 'string' },
          attempt: { type: 'integer' },
          outcome: { type: 'string' },
          error: { type: ['string', 'null'] },
          at: { type: 'string' },
        },
        required: ['step', 'phase', 'attempt', 'outcome', 'error', 'at'],
      },
    },
  },
  required: [...runRequired, 'steps'],
};

export const one = (item: JsonSchema): JsonSchema => ({
  type: 'object',
  properties: { data: item },
  required: ['data'],
});
