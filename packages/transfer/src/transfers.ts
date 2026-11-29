/**
 * BieberKit
 *
 * @file        packages/transfer/src/transfers.ts
 * @description The exports of a project, put together: the routes, the jobs and what a server schedules and subscribes (ADR 0045).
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

import { BkError } from '@bieberkit/core';
import type { JobDef, Queue, Schedule } from '@bieberkit/queue';
import type { RouteDef } from '@bieberkit/http';
import type { TransferDef } from './contract.ts';
import { EXPORT_REQUESTED, exportJob, PRUNE_JOB, pruneJob, type Limit } from './engine.ts';
import type { EngineOptions } from './engine.ts';
import { IMPORT_JOBS, importJob } from './import-engine.ts';
import type { ImportStep } from './import-engine.ts';
import { transferRoutes } from './routes.ts';

export interface TransfersOptions extends Omit<EngineOptions, 'definitions'> {
  /** Those of the entities, and those that the modules contribute. */
  readonly definitions: readonly TransferDef[];
  readonly retentionHours?: Limit;
}

export interface Transfers {
  /** Register them in the queue of every role: the web role dispatches them and the worker runs them. */
  readonly jobs: readonly JobDef[];
  /** For the scheduler: the prune of what has passed its time, every hour. */
  readonly schedules: readonly Schedule[];
  /** Maps the event of a request for an export to its job. */
  subscribe(queue: Queue): void;
  readonly routes: readonly RouteDef[];
}

export function createTransfers(options: TransfersOptions): Transfers {
  const definitions = new Map<string, TransferDef>();
  for (const def of options.definitions) {
    if (definitions.has(def.name)) {
      throw new BkError(`Two transfers are named "${def.name}".`, {
        code: 'TRANSFER_DEF_DUPLICATE',
        fix: 'Give each transfer a name of its own. The entities have transfers of their own names.',
      });
    }
    definitions.set(def.name, def);
  }
  const engine = { ...options, definitions };
  const job = exportJob(engine);
  const prune = pruneJob(engine);
  const steps: readonly ImportStep[] = ['inspect', 'check', 'run'];
  const imports = steps.map((step) => ({ step, job: importJob(engine, step) }));
  return {
    jobs: [job, prune, ...imports.map((item) => item.job)],
    schedules: [{ name: PRUNE_JOB, cron: '41 * * * *', job: prune, input: {} }],
    subscribe: (queue) => {
      queue.subscribe(EXPORT_REQUESTED, job);
      for (const item of imports) queue.subscribe(IMPORT_JOBS[item.step].event, item.job);
    },
    routes: transferRoutes(engine),
  };
}
