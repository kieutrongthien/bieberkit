/**
 * BieberKit
 *
 * @file        plugins/categories/src/entities/assignment.ts
 * @description Links publications to their categories.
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
import { Publication } from '@bieberkit/plugin-pages';
import { Category } from './category.ts';

export const Assignment: EntityDef<'categories.Assignment'> = defineEntity({
  name: 'categories.Assignment',
  table: 'bk_site_category_publications',
  fields: {
    id: f.id(),
    term: f.belongsTo(() => Category),
    publication: f.belongsTo(() => Publication).index(),
  },
  orm: {
    uniques: [{ properties: ['term', 'publication'], name: 'bk_site_category_publication_uq' }],
    properties: { term: { deleteRule: 'cascade' }, publication: { deleteRule: 'cascade' } },
  },
});
