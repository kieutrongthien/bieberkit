/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/bulk.ts
 * @description The rows that a person chose, an action on each of them, and reading every row of a list (UI-40).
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

import { AdminApiError } from '@bieberkit/admin-core';

/**
 * The choice after one page was chosen from: what was chosen on other pages stays, and of this page what is chosen now. A table
 * gives the keys of the page in view only.
 */
export function chosenAfter<T>(
  chosen: readonly T[],
  pageRows: readonly T[],
  pageKeys: readonly string[],
  rowKey: (row: T) => string,
): T[] {
  const onPage = new Set(pageRows.map(rowKey));
  const taken = new Set(pageKeys);
  return [...chosen.filter((row) => !onPage.has(rowKey(row))), ...pageRows.filter((row) => taken.has(rowKey(row)))];
}

export interface BulkOutcomes {
  /** How many were done. */
  readonly done: number;
  /** The rows that were refused, each with its name and why. */
  readonly failed: readonly { readonly name: string; readonly message: string }[];
}

/** One call for each row, one after the other, so that the limits of the server count them as a person's. */
export async function runForEach<T>(
  rows: readonly T[],
  task: (row: T) => Promise<unknown>,
  nameOf: (row: T) => string,
  noAnswer: string,
): Promise<BulkOutcomes> {
  let done = 0;
  const failed: { name: string; message: string }[] = [];
  for (const row of rows) {
    try {
      await task(row);
      done += 1;
    } catch (error) {
      failed.push({ name: nameOf(row), message: error instanceof AdminApiError ? error.message : noAnswer });
    }
  }
  return { done, failed };
}

/** Every row of a list that is read page by page by its cursor, at most `limit`, and whether there are more. */
export async function readAll<T>(
  read: (cursor: string | undefined) => Promise<{ readonly rows: readonly T[]; readonly nextCursor?: string }>,
  limit: number,
): Promise<{ readonly rows: readonly T[]; readonly truncated: boolean }> {
  const rows: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await read(cursor);
    rows.push(...page.rows);
    cursor = page.nextCursor;
  } while (cursor !== undefined && rows.length < limit);
  return { rows: rows.slice(0, limit), truncated: cursor !== undefined || rows.length > limit };
}
