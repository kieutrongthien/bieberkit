/**
 * BieberKit
 *
 * @file        plugins/menus/src/entities/menu.ts
 * @description Stores ordered menu links for one menu group and locale.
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

import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';

export const Menu: EntityDef<'menus.Menu'> = defineEntity({
  name: 'menus.Menu',
  table: 'bk_site_menus',
  fields: {
    id: f.id(),
    locale: f.string({ min: 1, max: 32 }),
    group: f.string({ min: 1, max: 32 }),
    items: f.text(),
    updatedAt: f.updatedAt(),
  },
  orm: {
    uniques: [{ properties: ['group', 'locale'], name: 'bk_site_menu_locale_uq' }],
  },
});
