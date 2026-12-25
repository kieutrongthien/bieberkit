/**
 * BieberKit
 *
 * @file        packages/server/src/housekeeping.test.ts
 * @description Tests of the daily cleaning: what goes and what stays in each table, a table that fails, and the run of a booted server (MOD-18).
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

import { randomUUID } from 'node:crypto';
import { AuthRateLimit } from '@bieberkit/auth';
import { OutboxProcessed, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { createLogger } from '@bieberkit/core';
import type { SettingDef, SettingReader } from '@bieberkit/core';
import { createQueue } from '@bieberkit/queue';
import type { Queue } from '@bieberkit/queue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { boot } from './boot.ts';
import type { Running } from './boot.ts';
import { housekeepingJob } from './housekeeping.ts';
import { makeProject, testEnv } from './testing/project.ts';
import type { Fixture } from './testing/project.ts';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const fixtures: Fixture[] = [];
const running: Running[] = [];
const queues: Queue[] = [];
afterEach(async () => {
  vi.useRealTimers();
  for (const queue of queues.splice(0)) await queue.close();
  for (const one of running.splice(0)) await one.stop();
  for (const fixture of fixtures.splice(0)) fixture.cleanup();
});

async function started(role: 'migrate' | 'dev'): Promise<Database> {
  const fixture = makeProject();
  fixtures.push(fixture);
  const one = await boot({
    role,
    cwd: fixture.root,
    env: await testEnv(fixture.root, { QUEUE_DRIVER: 'database' }),
  });
  running.push(one);
  return one.database;
}

/** Old and new rows of each table that only grows, named by what they are. */
async function fill(db: Database): Promise<void> {
  const now = Date.now();
  await runInUnitOfWork(db, async (em) => {
    for (const [subscriber, age] of [
      ['old', 8 * DAY],
      ['new', 6 * DAY],
    ] as const)
      em.create(OutboxProcessed, { subscriber, eventId: randomUUID(), processedAt: now - age });
    for (const [key, age] of [
      ['old', 2 * DAY],
      ['new', HOUR],
    ] as const)
      em.create(AuthRateLimit, { id: randomUUID(), key, count: 1, lastRequest: now - age });
    await em.flush();
    for (const [name, status, age] of [
      ['done-old', 'done', 8 * DAY],
      ['done-new', 'done', 6 * DAY],
      ['dead-old', 'dead', 31 * DAY],
      ['dead-new', 'dead', 29 * DAY],
      ['waiting-old', 'waiting', 8 * DAY],
    ] as const) {
      const at = now - age;
      await em.getConnection().execute(
        `insert into bk_jobs (id, job_id, queue, name, input, status, attempts, max_attempts, available_at, created_at, finished_at)
         values (?, ?, 'reports', ?, '{}', ?, 1, 1, ?, ?, ?)`,
        [randomUUID(), name, name, status, status === 'waiting' ? now + DAY : at, at, status === 'waiting' ? null : at],
      );
    }
  });
}

async function left(db: Database): Promise<Record<string, string[]>> {
  const names = async (table: string, column: string): Promise<string[]> => {
    const rows: Record<string, unknown>[] = await db.orm.em
      .getConnection()
      .execute(`select ${column} as name from ${table} order by 1`);
    return rows.map((row) => String(row['name'])).filter((name) => /^(old|new|done|dead|waiting)/.test(name));
  };
  return {
    processed: await names('bk_outbox_processed', 'subscriber'),
    limits: await names('bk_auth_rate_limits', 'key'),
    jobs: await names('bk_jobs', 'name'),
  };
}

const KEPT = { processed: ['new'], limits: ['new'], jobs: ['dead-new', 'done-new', 'waiting-old'] };
/** The settings as they are while nobody has set one. */
const settings: SettingReader = { read: async (setting) => setting.default };
const context = {
  jobId: 'j',
  attempt: 1,
  requestId: 'r',
  log: createLogger({ level: 'fatal', role: 'test' }),
  signal: new AbortController().signal,
} as const;

describe('MOD-18 the tables that only grow', () => {
  it('MOD-18 Q-04 what is older than seven days is deleted, a dead job after thirty, and nothing else', async () => {
    const db = await started('migrate');
    await fill(db);
    const queue = await createQueue({ driver: 'database', db, jobs: [] });
    queues.push(queue);
    await housekeepingJob({ db, queue: () => queue, settings }).handler({}, context);
    expect(await left(db)).toEqual(KEPT);
  });

  it('SET-05 Q-04 dead jobs are kept as long as the administrator says', async () => {
    const db = await started('migrate');
    await fill(db);
    const queue = await createQueue({ driver: 'database', db, jobs: [] });
    queues.push(queue);
    const values: Record<string, unknown> = { 'queue.dead-retention-days': 60 };
    // The value is of the type of the setting that has this key.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    const read = async <T>(setting: SettingDef<T>): Promise<T> => (values[setting.key] ?? setting.default) as T;
    await housekeepingJob({ db, queue: () => queue, settings: { read } }).handler({}, context);
    expect((await left(db))['jobs']).toEqual(['dead-new', 'dead-old', 'done-new', 'waiting-old']);
  });

  it('MOD-18 a table that cannot be cleaned does not stop the others, and the job says that it failed', async () => {
    const db = await started('migrate');
    await fill(db);
    const real = await createQueue({ driver: 'database', db, jobs: [] });
    queues.push(real);
    const queue: Queue = { ...real, purge: async () => Promise.reject(new Error('the queue is away')) };
    const run = Promise.resolve(housekeepingJob({ db, queue: () => queue, settings }).handler({}, context));
    await expect(run).rejects.toMatchObject({ code: 'BK_HOUSEKEEPING_FAILED' });
    expect(await left(db)).toMatchObject({ processed: ['new'], limits: ['new'] });
  });

  it('MOD-18 a booted server does it every day at 04:11 UTC', { timeout: 30_000 }, async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 11, 25, 4, 10, 30) });
    const db = await started('dev');
    await fill(db);
    await new Promise((resolve) => setTimeout(resolve, 2500));
    expect((await left(db))['processed']).toEqual(['new', 'old']);
    vi.setSystemTime(Date.UTC(2026, 11, 25, 4, 11, 5));
    await vi.waitFor(async () => expect(await left(db)).toEqual(KEPT), { timeout: 15_000, interval: 200 });
  });
});
