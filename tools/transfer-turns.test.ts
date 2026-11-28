/**
 * BieberKit
 *
 * @file        tools/transfer-turns.test.ts
 * @description Tests that an import and an export let the rest of the process run while they work: SQLite answers at once, so without this nothing else would, for a whole turn (PERF-05, Q-09).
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

import { expect, it } from 'vitest';
import { defineModule } from '../packages/core/src/index.ts';
import { defineEntity, f } from '../packages/data/src/index.ts';
import { createTestApp } from '../packages/testing/src/index.ts';
import type { TestApp } from '../packages/testing/src/index.ts';

const Row = defineEntity({
  name: 'turns.Row',
  table: 'turns_rows',
  fields: { id: f.id(), name: f.string({ max: 40 }).index() },
  api: { list: true, create: true },
});

const ROWS = 300;

/** How many turns of the event loop passed while `work` ran: what a request, a timer or a health check would have had. */
async function turnsDuring(work: () => Promise<unknown>): Promise<number> {
  let turns = 0;
  let running = true;
  const count = (): void => {
    if (!running) return;
    turns += 1;
    setImmediate(count);
  };
  setImmediate(count);
  await work();
  running = false;
  return turns;
}

async function drain(app: TestApp): Promise<void> {
  while ((await app.runOutbox()) > 0) {
    // The next turn of the job.
  }
}

it('PERF-05 the dry run, the run and the export of many rows leave turns to the rest of the process', async () => {
  const app = await createTestApp({ modules: [defineModule({ name: 'turns', entities: [Row] })] });
  const client = await app.actingAs(app.newUser(), ['admin']);
  const names = Array.from({ length: ROWS }, (_, at) => `Row ${String(at)}`);
  const bytes = new TextEncoder().encode(`name\r\n${names.join('\r\n')}\r\n`);
  const begun = await client.post('/api/v1/transfers/imports', {
    definition: 'turns.Row',
    filename: 'rows.csv',
    size: bytes.length,
  });
  const data = Object(begun.body['data']);
  const id = String(Reflect.get(data, 'id'));
  const upload = Object(Reflect.get(data, 'upload'));
  await app.disk.upload(String(Reflect.get(upload, 'url')), Reflect.get(upload, 'headers'), bytes);
  await client.post(`/api/v1/transfers/imports/${id}/uploaded`, {});
  await drain(app);

  await client.post(`/api/v1/transfers/imports/${id}/check`, { mapping: { name: 0 }, policy: 'fail' });
  expect(await turnsDuring(() => drain(app)), 'turns during the dry run').toBeGreaterThanOrEqual(ROWS);
  await client.post(`/api/v1/transfers/imports/${id}/run`, {});
  expect(await turnsDuring(() => drain(app)), 'turns during the run').toBeGreaterThanOrEqual(ROWS);
  expect((await client.get(`/api/v1/transfers/${id}`)).body['data']).toMatchObject({
    state: 'done',
    counts: { created: ROWS },
  });

  await client.post('/api/v1/transfers/exports', { definition: 'turns.Row', format: 'csv' });
  // A turn for each page of 100 rows at least.
  expect(await turnsDuring(() => drain(app)), 'turns during the export').toBeGreaterThanOrEqual(ROWS / 100);
  await app.close();
}, 30_000);
