/**
 * BieberKit
 *
 * @file        packages/admin-core/src/transfers.test.ts
 * @description Tests of the export that the admin asks of the server: what is sent, what the states mean, and when it asks again (IO-05, UI-40).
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
import { AdminApiError } from './client.ts';
import type { AdminClient } from './client.ts';
import { askExport, cancelExport, exportProblem, MOST_CHOSEN, pollDelay, readExport } from './transfers.ts';

function fake(answer: unknown): { client: Pick<AdminClient, 'request'>; calls: unknown[][] } {
  const calls: unknown[][] = [];
  return {
    calls,
    client: {
      request: async (...call) => {
        calls.push(call);
        return answer;
      },
    },
  };
}

describe('IO-05 asking for an export', () => {
  it('IO-05 sends the filters and the sort of the list, and nothing of its pages', async () => {
    const { client, calls } = fake({ data: { id: 'a1' } });
    const id = await askExport(client, {
      definition: 'users.people',
      format: 'xlsx',
      query: { q: 'ann', status: undefined, role: '', emailVerified: false, sort: '-name' },
      language: 'vi',
    });
    expect(id).toBe('a1');
    expect(calls).toEqual([
      [
        'POST',
        '/api/v1/transfers/exports',
        {
          body: {
            definition: 'users.people',
            format: 'xlsx',
            query: { q: 'ann', emailVerified: 'false', sort: '-name' },
            language: 'vi',
          },
        },
      ],
    ]);
  });

  it('IO-05 sends the chosen rows by their ids, without the filters, which they may no longer match', async () => {
    const { client, calls } = fake({ data: { id: 'a2' } });
    await askExport(client, {
      definition: 'shop.Item',
      format: 'csv',
      query: { q: 'x', sort: 'name' },
      ids: ['1', '2'],
    });
    expect(calls[0]?.[2]).toEqual({
      body: { definition: 'shop.Item', format: 'csv', query: { sort: 'name' }, ids: ['1', '2'] },
    });
    expect(MOST_CHOSEN).toBe(1000);
  });

  it('IO-05 an answer with no id is a failure, not a wait with no end', async () => {
    await expect(
      askExport(fake({}).client, { definition: 'shop.Item', format: 'csv', query: {} }),
    ).rejects.toBeInstanceOf(Error);
  });
});

const read = (data: unknown) => readExport(fake({ data }).client, 'id/..');

describe('IO-05 the state of an export', () => {
  it('IO-05 reads the id as one part of the address', async () => {
    const { client, calls } = fake({ data: { state: 'exporting' } });
    await readExport(client, 'id/..');
    expect(calls[0]?.slice(0, 2)).toEqual(['GET', '/api/v1/transfers/id%2F..']);
  });

  it('IO-05 says that it waits, that the file is ready, or why there is none', async () => {
    expect(await read({ state: 'exporting' })).toEqual({ state: 'exporting' });
    expect(await read({ state: 'done', rows: 3, file: { url: '/f', name: 'a.csv' } })).toEqual({
      state: 'done',
      rows: 3,
      file: { url: '/f', name: 'a.csv' },
    });
    expect(await read({ state: 'failed', error: { code: 'TRANSFER_TOO_MANY_ROWS' } })).toEqual({
      state: 'failed',
      code: 'TRANSFER_TOO_MANY_ROWS',
    });
  });

  it('IO-05 an answer that it cannot read ends the wait', async () => {
    for (const data of [undefined, {}, { state: 'done' }, { state: 'done', rows: 1, file: {} }, { state: 'later' }])
      expect(await read(data), `of ${JSON.stringify(data) ?? 'nothing'}`).toEqual({
        state: 'failed',
        code: 'TRANSFER_FAILED',
      });
  });

  it('UI-40 asks again soon at first, and never waits longer than 5 seconds', () => {
    const delays = Array.from({ length: 30 }, (_, asked) => pollDelay(asked));
    expect(delays[0]).toBeLessThanOrEqual(1000);
    expect(delays.every((delay, at) => delay >= (delays[at - 1] ?? 0) && delay <= 5000)).toBe(true);
    expect(delays.at(-1)).toBe(5000);
  });

  it('IO-05 cancels by removing the transfer', async () => {
    const { client, calls } = fake(undefined);
    await cancelExport(client, 'a1');
    expect(calls).toEqual([['DELETE', '/api/v1/transfers/a1']]);
  });

  it('UI-40 names the reason that a person can act on, by the code of a state or of a refusal', () => {
    expect(exportProblem('TRANSFER_TOO_MANY_ROWS')).toBe('export.failed.rows');
    expect(exportProblem(new AdminApiError(403, 'TRANSFER_FORBIDDEN', 'no', 'fix'))).toBe('export.failed.forbidden');
    expect(exportProblem('TRANSFER_CELL_TOO_LONG')).toBe('export.failed.cell');
    expect(exportProblem('TRANSFER_FILE_TOO_LARGE')).toBe('export.failed.large');
    expect(exportProblem('TRANSFER_QUERY_REFUSED')).toBe('export.failed.query');
    expect(exportProblem(new Error('offline'))).toBe('export.failed.other');
    expect(exportProblem('TRANSFER_FAILED')).toBe('export.failed.other');
  });
});
