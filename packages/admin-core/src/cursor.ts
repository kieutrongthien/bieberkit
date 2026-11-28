/**
 * BieberKit
 *
 * @file        packages/admin-core/src/cursor.ts
 * @description A list of the API that is read page by page with its cursor, with no UI library: the cursors behind, the answer, and the query of the address (UI-25).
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

/** The cursors of the pages behind, and the one of the page that is read. */
export interface CursorPages {
  readonly trail: readonly (string | undefined)[];
}

export const firstPage: CursorPages = { trail: [undefined] };

export const cursorOf = (pages: CursorPages): string | undefined => pages.trail.at(-1);

export const nextPage = (pages: CursorPages, cursor: string | null | undefined): CursorPages =>
  cursor === null || cursor === undefined || cursor === '' ? pages : { trail: [...pages.trail, cursor] };

export const previousPage = (pages: CursorPages): CursorPages =>
  pages.trail.length > 1 ? { trail: pages.trail.slice(0, -1) } : pages;

export interface ListAnswer<T> {
  readonly rows: readonly T[];
  readonly nextCursor?: string;
  readonly total?: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The rows of an answer `{ data, meta }` that `read` can read, with the cursor of the next page and the total when it says them. */
export function listOf<T>(body: unknown, read: (row: Record<string, unknown>) => T | undefined): ListAnswer<T> {
  const answer = isRecord(body) ? body : {};
  const data: readonly unknown[] = Array.isArray(answer['data']) ? answer['data'] : [];
  const meta = isRecord(answer['meta']) ? answer['meta'] : {};
  const next = meta['nextCursor'];
  return {
    rows: data.filter(isRecord).flatMap((row) => {
      const found = read(row);
      return found === undefined ? [] : [found];
    }),
    ...(typeof next === 'string' && next !== '' ? { nextCursor: next } : {}),
    ...(typeof meta['total'] === 'number' ? { total: meta['total'] } : {}),
  };
}

/** `?name=value` of what has a value. */
export function queryOf(values: Readonly<Record<string, string | number | boolean | undefined>>): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(values))
    if (value !== undefined && value !== '') query.set(name, String(value));
  const text = query.toString();
  return text === '' ? '' : `?${text}`;
}
