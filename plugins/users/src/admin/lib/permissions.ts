/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/permissions.ts
 * @description The permissions of a person by the area of the application that each is of (UI-27).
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

import type { EffectivePermission } from './people.ts';

/** The area of a permission is the module in its name. The areas and what is in each keep the order that the API gives. */
export function byArea(
  entries: readonly EffectivePermission[],
): readonly (readonly [string, readonly EffectivePermission[]])[] {
  const found = new Map<string, EffectivePermission[]>();
  for (const entry of entries) {
    const area = entry.permission.split('.')[0] ?? entry.permission;
    found.set(area, [...(found.get(area) ?? []), entry]);
  }
  return [...found];
}
