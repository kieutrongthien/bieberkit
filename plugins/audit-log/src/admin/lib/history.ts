/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/lib/history.ts
 * @description The history of a row as the audit log tells it: the call, and how an entry of the answer is read and shown (UI-03).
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

import type { AdminClient } from '@bieberkit/admin-core';
import { readEntry } from './log.ts';
import type { LogEntry } from './log.ts';

/** The path of the audit log for one row, newest first. */
export const HISTORY_PATH = '/api/v1/audit-log/entries';

export const historyQuery = (entity: string, id: string, pageSize = 20): string =>
  `?entity=${encodeURIComponent(entity)}&recordId=${encodeURIComponent(id)}&pageSize=${String(pageSize)}`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The entries of an answer of the audit log. What is not an entry is left out. */
export function historyOf(body: unknown): LogEntry[] {
  const data = isRecord(body) && Array.isArray(body['data']) ? body['data'] : [];
  return data.filter(isRecord).flatMap((row) => {
    const entry = typeof row['at'] === 'string' && typeof row['action'] === 'string' ? readEntry(row) : undefined;
    return entry === undefined ? [] : [entry];
  });
}

/** What the audit log says about one row, newest first. A person without the permission of the audit log gets the error of the API. */
export async function readHistory(
  client: Pick<AdminClient, 'request'>,
  entity: string,
  id: string,
): Promise<readonly LogEntry[]> {
  return historyOf(await client.request('GET', `${HISTORY_PATH}${historyQuery(entity, id)}`));
}
