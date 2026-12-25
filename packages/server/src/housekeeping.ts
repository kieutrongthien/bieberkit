/**
 * BieberKit
 *
 * @file        packages/server/src/housekeeping.ts
 * @description Deletes every day the rows that the framework writes down and never reads again: finished jobs, handled events and counters of limits (MOD-18).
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

import { purgeRateLimits } from '@bieberkit/auth';
import { purgeProcessed } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import type { SettingReader } from '@bieberkit/core';
import { defineJob, queueDeadRetentionDays } from '@bieberkit/queue';
import type { JobDef, Queue, Schedule } from '@bieberkit/queue';
import * as z from 'zod';
import { ServerError } from './errors.ts';

const NAME = 'server.housekeeping';
/** Once a day, at an hour with few people and a minute that nothing else has. */
const CRON = '11 4 * * *';
const DAY_MS = 86_400_000;

/**
 * Deletes what the framework writes down for a time and never reads again: the finished jobs and the ids of the handled events after
 * seven days (MOD-18), the dead jobs after the days of a setting (Q-04), and the counters of the rate limits after one. Each is tried, so that one that fails does not stop the others.
 */
export function housekeepingJob(options: {
  readonly db: Database;
  /** Asked when the job runs: the queue is made with its jobs, so it is not there when the job is. */
  readonly queue: () => Queue;
  /** Asked at each run, so what an administrator stores holds from the next one (SET-05). */
  readonly settings: SettingReader;
}): JobDef<Record<string, never>> {
  const purgeJobs = async (): Promise<number> =>
    options.queue().purge({ deadOlderThanMs: (await options.settings.read(queueDeadRetentionDays)) * DAY_MS });
  return defineJob<Record<string, never>>({
    name: NAME,
    input: z.object({}),
    handler: async (_input, { log }) => {
      const tasks: readonly (readonly [string, () => Promise<number>])[] = [
        ['jobs', purgeJobs],
        ['processed events', () => purgeProcessed(options.db)],
        ['rate limits', () => purgeRateLimits(options.db)],
      ];
      const deleted: Record<string, number> = {};
      const failures: unknown[] = [];
      for (const [what, purge] of tasks) {
        try {
          deleted[what] = await purge();
        } catch (error) {
          failures.push(error);
        }
      }
      log.info('old rows of the framework were deleted', { deleted });
      if (failures.length > 0) {
        throw new ServerError(`${String(failures.length)} of ${String(tasks.length)} tables could not be cleaned.`, {
          code: 'BK_HOUSEKEEPING_FAILED',
          fix: 'Read the causes. The job is tried again, and runs every day.',
          cause: new AggregateError(failures, failures.map((error) => String(error)).join('; ')),
        });
      }
    },
  });
}

/** The daily run of `job`, for the scheduler of the server. */
export function housekeepingSchedule(job: JobDef<Record<string, never>>): Schedule {
  return { name: NAME, cron: CRON, job, input: {} };
}
