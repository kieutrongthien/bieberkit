/**
 * BieberKit
 *
 * @file        plugins/media/src/services/listing.ts
 * @description The orders of the list of files, and the cursor of each: a page goes on after the last row, by the value that the list is ordered by and then by the id, so that rows with the same value are neither skipped nor repeated (MED-06).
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

import { decodeCursor, encodeCursor } from '@bieberkit/data';
import { dataError } from '@bieberkit/data';
import { read } from './records.ts';

type Row = Record<string, unknown>;

export const SORTS = ['newest', 'oldest', 'name', 'largest'] as const;
export type MediaSort = (typeof SORTS)[number];

interface Order {
  /** The column that the list is ordered by before the id. Without one the ids, which are in the order of creation, say it all. */
  readonly by?: 'nameKey' | 'size';
  readonly direction: 'asc' | 'desc';
}

const ORDERS: Readonly<Record<MediaSort, Order>> = {
  newest: { direction: 'desc' },
  oldest: { direction: 'asc' },
  // The name without its case.
  name: { by: 'nameKey', direction: 'asc' },
  largest: { by: 'size', direction: 'desc' },
};

export interface Listing {
  readonly orderBy: Record<string, 'asc' | 'desc'>[];
  /** What a row must match to come after the cursor, or nothing for the first page. */
  readonly after: Row | undefined;
  /** The cursor of the page that follows the one that ends with `row`. */
  readonly cursorAfter: (row: unknown) => string;
}

function badCursor(): never {
  throw dataError(
    'DATA_CURSOR_INVALID',
    400,
    'The cursor is not one of this list in this order.',
    'Start again from the first page.',
  );
}

export function listingOf(sort: MediaSort, cursor: string | undefined): Listing {
  const { by, direction } = ORDERS[sort];
  const beyond = direction === 'asc' ? '$gt' : '$lt';
  // The cursor of the newest first is the id alone, as it was before there were other orders. Every other one names its order.
  const named = sort === 'newest' ? [] : [sort];
  const length = named.length + (by === undefined ? 1 : 2);
  let after: Row | undefined;
  if (cursor !== undefined && cursor !== '') {
    const position = decodeCursor(cursor);
    if (position.length !== length || named.some((name) => position[0] !== name)) badCursor();
    const id = String(position.at(-1));
    const value = position.at(-2);
    after =
      by === undefined
        ? { id: { [beyond]: id } }
        : { $or: [{ [by]: { [beyond]: value } }, { [by]: value, id: { [beyond]: id } }] };
  }
  return {
    orderBy: [...(by === undefined ? [] : [{ [by]: direction }]), { id: direction }],
    after,
    cursorAfter: (row) => {
      const value = by === undefined ? [] : [by === 'size' ? Number(read(row, by)) : String(read(row, by))];
      return encodeCursor([...named, ...value, String(read(row, 'id'))]);
    },
  };
}
