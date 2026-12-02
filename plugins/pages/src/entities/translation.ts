/**
 * BieberKit
 *
 * @file        plugins/pages/src/entities/translation.ts
 * @description Stores locale-specific draft and published page snapshots.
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

import { contentFieldOptions } from '@bieberkit/content';
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';
import { Publication } from './publication.ts';

export const Translation: EntityDef<'pages.Translation'> = defineEntity({
  name: 'pages.Translation',
  table: 'bk_site_publication_locales',
  fields: {
    id: f.id(),
    publication: f.belongsTo(() => Publication),
    locale: f.string({ min: 1, max: 32 }),
    draftTitle: f.string({ min: 1, max: 240 }),
    draftSlug: f.string({ min: 1, max: 80 }),
    draftExcerpt: f.text({ max: 1000 }).optional(),
    draftDocument: f.custom(contentFieldOptions()),
    publishedTitle: f.string({ min: 1, max: 240 }).optional(),
    publishedSlug: f.string({ min: 1, max: 120 }).optional(),
    publishedExcerpt: f.text({ max: 1000 }).optional(),
    publishedDocument: f.custom(contentFieldOptions()).optional(),
    firstPublishedAt: f.dateTime().optional(),
    publishedAt: f.dateTime().optional(),
    updatedAt: f.updatedAt(),
  },
  orm: {
    uniques: [
      { properties: ['publication', 'locale'], name: 'bk_site_pub_locale_uq' },
      { properties: ['locale', 'publishedSlug'], name: 'bk_site_pub_slug_uq' },
    ],
  },
});
