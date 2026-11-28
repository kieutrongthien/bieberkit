/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/useCursorList.ts
 * @description A list of the API read page by page with its cursor, by the query of the screen: a change of the query goes back to the first page (UI-25).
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

import { cursorOf, firstPage, listOf, nextPage, previousPage, queryOf } from '@bieberkit/admin-core';
import type { CursorPages } from '@bieberkit/admin-core';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useClient } from './context.ts';

export interface CursorList<T> {
  readonly rows: readonly T[];
  readonly total: number | undefined;
  readonly loading: boolean;
  readonly error: unknown;
  readonly page: number;
  readonly hasNext: boolean;
  readonly hasPrevious: boolean;
  readonly next: () => void;
  readonly previous: () => void;
  /** Reads the page again, after a change. */
  readonly refresh: () => void;
}

export function useCursorList<T>(options: {
  /** The path of the list, such as `/api/v1/crm/accounts`. */
  readonly path: string;
  /** The query of the screen. What is empty is left out. */
  readonly query?: Readonly<Record<string, string | number | boolean | undefined>>;
  /** A row of the answer as the screen holds it, or nothing for one that it cannot read. */
  readonly read: (row: Record<string, unknown>) => T | undefined;
  readonly enabled?: boolean;
}): CursorList<T> {
  const client = useClient();
  const query = options.query ?? {};
  const filter = queryOf(query);
  const [state, setState] = useState<{ readonly filter: string; readonly pages: CursorPages }>({
    filter,
    pages: firstPage,
  });
  // The pages of another filter are not those of this one.
  const pages = state.filter === filter ? state.pages : firstPage;
  const cursor = cursorOf(pages);
  const found = useQuery({
    queryKey: ['bk-list', options.path, filter, cursor ?? ''],
    queryFn: async () =>
      listOf(await client.request('GET', `${options.path}${queryOf({ ...query, cursor })}`), options.read),
    enabled: options.enabled ?? true,
    placeholderData: keepPreviousData,
  });
  return {
    rows: found.data?.rows ?? [],
    total: found.data?.total,
    loading: found.isPending && (options.enabled ?? true),
    error: found.error ?? undefined,
    page: pages.trail.length,
    hasNext: found.data?.nextCursor !== undefined,
    hasPrevious: pages.trail.length > 1,
    next: () => setState({ filter, pages: nextPage(pages, found.data?.nextCursor) }),
    previous: () => setState({ filter, pages: previousPage(pages) }),
    refresh: () => void found.refetch(),
  };
}
