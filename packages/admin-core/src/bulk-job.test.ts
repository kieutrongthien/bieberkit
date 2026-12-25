/**
 * BieberKit
 *
 * @file        packages/admin-core/src/bulk-job.test.ts
 * @description Tests of the answer of a bulk change that runs in the background.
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

import { describe, expect, it } from 'vitest';
import { readBulkJob } from './bulk-job.ts';

const answering = (data: unknown): Parameters<typeof readBulkJob>[0] & { readonly asked: string[] } => {
  const asked: string[] = [];
  return {
    asked,
    request: (method, path) => {
      asked.push(`${method} ${path}`);
      return Promise.resolve({ data });
    },
  };
};

describe('API-14 a bulk change in the background', () => {
  it('API-14 a job that waits or runs has no result yet', async () => {
    const client = answering({ id: 'a/b', status: 'waiting' });
    expect(await readBulkJob(client, 'a/b')).toEqual({ state: 'running' });
    expect(client.asked).toEqual(['GET /api/v1/_jobs/a%2Fb']);
    expect(await readBulkJob(answering({ status: 'active' }), 'x')).toEqual({ state: 'running' });
  });

  it('API-14 a job that is done gives the outcome of each row', async () => {
    const outcomes = [
      { id: '1', status: 'ok', version: 2 },
      { id: '2', status: 'error', error: { code: 'DATA_VERSION_STALE', message: 'Stale.' } },
    ];
    expect(await readBulkJob(answering({ status: 'done', result: { data: outcomes } }), 'x')).toEqual({
      state: 'done',
      outcomes,
    });
  });

  it('API-14 a dead job, and an answer that says nothing, are a failure and not a wait without an end', async () => {
    expect(await readBulkJob(answering({ status: 'dead', error: 'The job failed.' }), 'x')).toEqual({
      state: 'failed',
    });
    expect(await readBulkJob(answering({ status: 'done' }), 'x')).toEqual({ state: 'failed' });
    expect(await readBulkJob(answering(undefined), 'x')).toEqual({ state: 'failed' });
  });
});
