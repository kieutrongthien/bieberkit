/**
 * BieberKit
 *
 * @file        packages/testing/src/transfer-timeout.test.ts
 * @description Test of the export of a kind of data that takes longer than its job may: it stops, and the next delivery makes the file (Q-16).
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

import { afterEach, expect, it, vi } from 'vitest';
import { defineModule } from '@bieberkit/core';
import { defineTransfer } from '@bieberkit/transfer';
import { createTestApp } from './index.ts';

const TRANSFERS = '/api/v1/transfers';
const QUARTER_OF_AN_HOUR = 15 * 60_000;

afterEach(() => vi.useRealTimers());

it('Q-16 an export that runs over its time reads no further page, and the next delivery makes the file', async () => {
  const pages: (string | undefined)[] = [];
  const slow = defineTransfer({
    name: 'sales.slow',
    label: { en: 'Slow' },
    export: {
      permission: 'sales.slow.export',
      read: async ({ cursor }) => {
        pages.push(cursor);
        // The first page of the first delivery takes longer than the job may. The route read one before, to check the query.
        if (pages.length === 2) await vi.advanceTimersByTimeAsync(QUARTER_OF_AN_HOUR);
        return { rows: [{ name: cursor ?? 'a' }], ...(cursor === undefined ? { nextCursor: 'b' } : {}) };
      },
    },
    columns: [{ key: 'name', label: { en: 'Name' }, kind: 'text' }],
  });
  const app = await createTestApp({
    modules: [defineModule({ name: 'sales', transfers: [slow] })],
    roles: { seller: ['sales.slow.export'] },
  });
  const client = await app.actingAs(app.newUser(), ['seller']);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
  const asked = await client.post(`${TRANSFERS}/exports`, { definition: 'sales.slow', format: 'csv' });
  expect(asked.status).toBe(202);
  await app.runOutbox();
  vi.useRealTimers();
  expect(pages).toEqual([undefined, undefined, undefined, 'b']);
  const id = String(Reflect.get(Object(asked.body['data']), 'id'));
  const done = Object((await client.get(`${TRANSFERS}/${id}`)).body['data']);
  expect(done).toMatchObject({ state: 'done' });
  await app.close();
});
