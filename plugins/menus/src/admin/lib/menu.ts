/**
 * BieberKit
 *
 * @file        plugins/menus/src/admin/lib/menu.ts
 * @description Reads the menu returned by the admin API.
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

export interface MenuInput {
  readonly items: readonly { readonly label: string; readonly href: string }[];
}

export function readMenu(input: unknown): MenuInput {
  const data = typeof input === 'object' && input !== null && 'data' in input ? input.data : undefined;
  const items = typeof data === 'object' && data !== null && 'items' in data ? data.items : undefined;
  if (!Array.isArray(items)) return { items: [] };
  return {
    items: items.flatMap((item: unknown) =>
      typeof item === 'object' &&
      item !== null &&
      'label' in item &&
      typeof item.label === 'string' &&
      'href' in item &&
      typeof item.href === 'string'
        ? [{ label: item.label, href: item.href }]
        : [],
    ),
  };
}
