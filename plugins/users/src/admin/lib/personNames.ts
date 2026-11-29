/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/personNames.ts
 * @description The names that the users plugin gives for the ids of people, for a field with the widget `person`: one call for the ids of a page (UI-35, UI-39).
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

import type { NameResolver } from '@bieberkit/admin-core';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The most ids that one call of the list takes. */
const AT_ONCE = 100;

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** The name of each person of `values`, or the email of one who has no name. A person that the caller may not see is left out. */
export const personNames: NameResolver = async (client, values) => {
  const ids = [...new Set(values.filter((value) => ID.test(value)))];
  const parts = Array.from({ length: Math.ceil(ids.length / AT_ONCE) }, (_, index) =>
    ids.slice(index * AT_ONCE, (index + 1) * AT_ONCE),
  );
  const answers = await Promise.all(
    parts.map((part) => client.request('GET', `/api/v1/users/users?ids=${part.join(',')}&pageSize=${String(AT_ONCE)}`)),
  );
  return Object.fromEntries(
    answers.flatMap((answer) => {
      const data: unknown = Reflect.get(Object(answer), 'data');
      return (Array.isArray(data) ? data : []).map((person: unknown): [string, string] => [
        text(Reflect.get(Object(person), 'id')),
        text(Reflect.get(Object(person), 'name')) || text(Reflect.get(Object(person), 'email')),
      ]);
    }),
  );
};
