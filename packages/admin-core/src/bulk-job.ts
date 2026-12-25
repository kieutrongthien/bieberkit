/**
 * BieberKit
 *
 * @file        packages/admin-core/src/bulk-job.ts
 * @description The state and the result of a bulk change that runs in the background, as `GET /api/v1/_jobs/:id` answers it (API-14, Q-10).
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

import { outcomeOf } from './client.ts';
import type { AdminClient } from './client.ts';
import type { BulkOutcome } from './lists.ts';

export type BulkJobAnswer =
  | { readonly state: 'running' }
  | { readonly state: 'done'; readonly outcomes: readonly BulkOutcome[] }
  | { readonly state: 'failed' };

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export async function readBulkJob(client: Pick<AdminClient, 'request'>, id: string): Promise<BulkJobAnswer> {
  const body = await client.request('GET', `/api/v1/_jobs/${encodeURIComponent(id)}`);
  const data = isRecord(body) && isRecord(body['data']) ? body['data'] : {};
  if (data['status'] === 'waiting' || data['status'] === 'active') return { state: 'running' };
  const rows = isRecord(data['result']) ? data['result']['data'] : undefined;
  if (data['status'] !== 'done' || !Array.isArray(rows)) return { state: 'failed' };
  return { state: 'done', outcomes: rows.filter(isRecord).map(outcomeOf) };
}
