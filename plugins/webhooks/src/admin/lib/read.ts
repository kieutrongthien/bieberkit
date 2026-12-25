/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/admin/lib/read.ts
 * @description Reads the answers of the webhooks API into the rows that the screens show, and drops what is not a row.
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

import { listOf, queryOf } from '@bieberkit/admin-core';
import type { AdminClient, ListAnswer } from '@bieberkit/admin-core';

/** The endpoints in the API. */
export const ENDPOINTS_PATH = '/api/v1/webhooks/endpoints';

export interface EndpointRow {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly events: readonly string[];
  readonly enabled: boolean;
}

export interface DeliveryRow {
  readonly id: string;
  readonly endpointId: string;
  readonly event: string;
  readonly attempt: number;
  readonly status: string;
  readonly statusCode: number | null;
  readonly durationMs: number;
  readonly error: string | null;
  readonly createdAt: string;
}

const text = (row: unknown, key: string): string | undefined => {
  const value: unknown = Reflect.get(Object(row), key);
  return typeof value === 'string' ? value : undefined;
};

function endpointOf(row: Record<string, unknown>): EndpointRow | undefined {
  const [id, name, url, events] = [text(row, 'id'), text(row, 'name'), text(row, 'url'), row['events']];
  if (id === undefined || name === undefined || url === undefined) return undefined;
  return {
    id,
    name,
    url,
    events: Array.isArray(events) ? events.filter((event): event is string => typeof event === 'string') : [],
    enabled: row['enabled'] === true,
  };
}

/** Every endpoint of the tenant, read page by page: the log names the endpoint of each delivery, and is filtered by any of them. */
export async function allEndpoints(client: Pick<AdminClient, 'request'>): Promise<EndpointRow[]> {
  const found: EndpointRow[] = [];
  let cursor: string | undefined;
  do {
    const page: ListAnswer<EndpointRow> = listOf(
      await client.request('GET', `${ENDPOINTS_PATH}${queryOf({ pageSize: 100, cursor })}`),
      endpointOf,
    );
    found.push(...page.rows);
    cursor = page.nextCursor;
  } while (cursor !== undefined);
  return found;
}

function deliveryOf(row: Record<string, unknown>): DeliveryRow | undefined {
  const [id, endpointId, event, status] = [
    text(row, 'id'),
    text(row, 'endpointId'),
    text(row, 'event'),
    text(row, 'status'),
  ];
  if (id === undefined || endpointId === undefined || event === undefined || status === undefined) return undefined;
  const { statusCode, error, attempt, durationMs } = row;
  return {
    id,
    endpointId,
    event,
    attempt: typeof attempt === 'number' ? attempt : 1,
    status,
    statusCode: typeof statusCode === 'number' ? statusCode : null,
    durationMs: typeof durationMs === 'number' ? durationMs : 0,
    error: typeof error === 'string' ? error : null,
    createdAt: text(row, 'createdAt') ?? '',
  };
}

/** One page of the log, and where the next one starts. */
export function readDeliveries(input: unknown): { rows: readonly DeliveryRow[]; next: string | undefined } {
  const page = listOf(input, deliveryOf);
  return { rows: page.rows, next: page.nextCursor };
}
