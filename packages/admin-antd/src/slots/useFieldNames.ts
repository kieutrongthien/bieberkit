/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/slots/useFieldNames.ts
 * @description What a list and the page of a record show for the values of a field that a plugin gives names for: one question for all the values of the page (UI-35, UI-39).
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

import type { MetaField, Row } from '@bieberkit/admin-core';
import { useQueries } from '@tanstack/react-query';
import { useClient } from '../lib/context.ts';
import { useAllowed, useRegistry } from './slots.tsx';

/**
 * What to show for `value` of `field`: a name, a dash for one that the person may not see or that has none, and nothing for no
 * value. `undefined` for a field that no plugin gives names for, whose value is shown as it is.
 */
export type NameOf = (field: Pick<MetaField, 'declaredWidget'>, value: unknown) => string | undefined;

const valuesOf = (rows: readonly Row[], keys: readonly string[]): string[] =>
  [
    ...new Set(
      rows.flatMap((row) =>
        keys.flatMap((key) => {
          const value = row[key];
          return typeof value === 'string' && value !== '' ? [value] : [];
        }),
      ),
    ),
  ].toSorted((a, b) => a.localeCompare(b));

export function useFieldNames(fields: readonly MetaField[], rows: readonly Row[]): NameOf {
  const client = useClient();
  const given = useRegistry().fields.filter((item) => item.names !== undefined);
  const mayAsk = useAllowed(given);
  // One question for each widget that the fields declare, with the values that the rows have in all its fields.
  const asked = given.flatMap((item) => {
    const keys = fields.filter((field) => field.declaredWidget === item.widget).map((field) => field.key);
    if (keys.length === 0) return [];
    return [{ item, values: mayAsk.includes(item) ? valuesOf(rows, keys) : [] }];
  });
  const answers = useQueries({
    queries: asked.map(({ item, values }) => ({
      queryKey: ['names', item.plugin, item.id, values],
      enabled: values.length > 0,
      staleTime: 60_000,
      queryFn: async (): Promise<Readonly<Record<string, string>>> => {
        const resolve = (await item.names?.())?.default;
        return resolve === undefined ? {} : resolve(client, values);
      },
    })),
  });
  return (field, value) => {
    const at = asked.findIndex(({ item }) => item.widget === field.declaredWidget);
    if (at === -1) return undefined;
    if (typeof value !== 'string' || value === '') return '';
    if (asked[at]?.values.length !== 0 && answers[at]?.isPending === true) return '…';
    return answers[at]?.data?.[value] ?? '—';
  };
}
