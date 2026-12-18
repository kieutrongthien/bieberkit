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

const listOf = (input: unknown): unknown[] => {
  const data: unknown = Reflect.get(Object(input), 'data');
  return Array.isArray(data) ? data : [];
};

/** The endpoints of an answer of the API, without the rows that are not endpoints. */
export function readEndpoints(input: unknown): EndpointRow[] {
  return listOf(input).flatMap((row) => {
    const [id, name, url] = [text(row, 'id'), text(row, 'name'), text(row, 'url')];
    const events: unknown = Reflect.get(Object(row), 'events');
    if (id === undefined || name === undefined || url === undefined) return [];
    return [
      {
        id,
        name,
        url,
        events: Array.isArray(events) ? events.filter((event): event is string => typeof event === 'string') : [],
        enabled: Reflect.get(Object(row), 'enabled') === true,
      },
    ];
  });
}

/** One page of the log, and where the next one starts. */
export function readDeliveries(input: unknown): { rows: DeliveryRow[]; next: string | undefined } {
  const next: unknown = Reflect.get(Object(Reflect.get(Object(input), 'meta')), 'nextCursor');
  const rows = listOf(input).flatMap((row) => {
    const [id, endpointId, event, status, createdAt] = [
      text(row, 'id'),
      text(row, 'endpointId'),
      text(row, 'event'),
      text(row, 'status'),
      text(row, 'createdAt'),
    ];
    if (id === undefined || endpointId === undefined || event === undefined || status === undefined) return [];
    const [code, error, attempt, duration]: unknown[] = [
      Reflect.get(Object(row), 'statusCode'),
      Reflect.get(Object(row), 'error'),
      Reflect.get(Object(row), 'attempt'),
      Reflect.get(Object(row), 'durationMs'),
    ];
    return [
      {
        id,
        endpointId,
        event,
        attempt: typeof attempt === 'number' ? attempt : 1,
        status,
        statusCode: typeof code === 'number' ? code : null,
        durationMs: typeof duration === 'number' ? duration : 0,
        error: typeof error === 'string' ? error : null,
        createdAt: createdAt ?? '',
      },
    ];
  });
  return { rows, next: typeof next === 'string' ? next : undefined };
}
