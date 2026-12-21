/**
 * BieberKit
 *
 * @file        packages/workflows/src/runtime.ts
 * @description The jobs of the workflows and the engine that they carry out: advance a run, wake the runs that wait for an event, and the sweep every minute (WF-02, WF-04).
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

import * as z from 'zod/mini';
import type { Logger } from '@bieberkit/core';
import type { Database, OutboxMessage } from '@bieberkit/data/orm';
import { defineJob } from '@bieberkit/queue';
import type { JobDef, Queue, QueueSubscription, Schedule } from '@bieberkit/queue';
import { workflowError } from './contract.ts';
import type { WorkflowDef, WorkflowEngine } from './contract.ts';
import { createWorkflowEngine } from './engine.ts';

export const ADVANCE_JOB = 'workflows.advance';
export const WAKE_JOB = 'workflows.wake';
export const SWEEP_JOB = 'workflows.sweep';

export interface WorkflowsOptions {
  readonly db: Database;
  /** The workflows that the modules declare in `workflows`. */
  readonly workflows: readonly WorkflowDef<never>[];
  readonly logger: Logger;
}

export interface Workflows {
  /** `services.workflows`. */
  readonly engine: WorkflowEngine;
  /** The three jobs, for `createQueue({ jobs })`. None when no module declares a workflow. */
  readonly jobs: readonly JobDef[];
  /** Every event wakes the runs that wait for it, so the wake job listens to all of them (Q-06). None without a workflow. */
  readonly subscriptions: readonly QueueSubscription[];
  /** The sweep, every minute, for the scheduler role. None without a workflow. */
  readonly schedules: readonly Schedule[];
  /** Gives the engine the queue that carries its turns, once the queue exists. */
  bind(queue: Queue): void;
}

const AdvanceInput = z.object({ runId: z.string() });
const WakeInput = z.object({ event: z.string(), tenantId: z.optional(z.string()), payload: z.unknown() });
const SweepInput = z.object({});

type Wake = z.infer<typeof WakeInput>;

const wakeOf = (message: OutboxMessage): Wake => ({
  event: message.name,
  ...(message.tenantId === undefined ? {} : { tenantId: message.tenantId }),
  payload: message.payload,
});

/** The engine, with its jobs. Build it before the queue, give the queue its jobs, then `bind` the queue. */
export function createWorkflows(options: WorkflowsOptions): Workflows {
  let bound: Queue | undefined;
  const advance = defineJob<z.infer<typeof AdvanceInput>>({
    name: ADVANCE_JOB,
    input: AdvanceInput,
    handler: async (input) => {
      await engine.advance(input.runId);
    },
  });
  const wake = defineJob<Wake>({
    name: WAKE_JOB,
    input: WakeInput,
    handler: async (input) => {
      await engine.wake({
        name: input.event,
        ...(input.tenantId === undefined ? {} : { tenantId: input.tenantId }),
        payload: input.payload,
      });
    },
  });
  const sweep = defineJob<z.infer<typeof SweepInput>>({
    name: SWEEP_JOB,
    input: SweepInput,
    handler: async () => {
      await engine.sweep();
    },
  });
  const engine = createWorkflowEngine({
    db: options.db,
    workflows: options.workflows,
    logger: options.logger,
    dispatch: async (runId) => {
      if (bound === undefined) {
        throw workflowError(
          'WORKFLOW_UNKNOWN',
          500,
          'The workflows have no queue yet.',
          'Call bind with the queue before a run starts.',
        );
      }
      await bound.dispatch(advance, { runId });
    },
  });
  const any = options.workflows.length > 0;
  return {
    engine,
    jobs: any ? [advance, wake, sweep] : [],
    subscriptions: any ? [{ event: '*', job: wake, map: wakeOf }] : [],
    schedules: any ? [{ name: SWEEP_JOB, job: sweep, cron: '* * * * *', input: {} }] : [],
    bind: (queue) => {
      bound = queue;
    },
  };
}
