/**
 * BieberKit
 *
 * @file        registry/admin/src/blocks/import-page/importable.ts
 * @description Which kinds of record the import page offers: the ones that the person may create, but not the ones that the project leaves out (UI-09, IO-03).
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

import type { MetaEntity } from '@bieberkit/admin-core';

/** Names of entities that the page never offers, such as the ones that only the system writes. Edit this list. */
export const left: readonly string[] = [];

/** The entities that a person may import into: the ones with a route to create, a right to create, and not on the list `left`. */
export function importable<E extends Pick<MetaEntity, 'name' | 'operations' | 'can'>>(
  entities: readonly E[],
  leftOut: readonly string[] = left,
): E[] {
  return entities
    .filter((entity) => entity.operations.create && entity.can.create && !leftOut.includes(entity.name))
    .toSorted((a, b) => a.name.localeCompare(b.name));
}
