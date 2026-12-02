/**
 * BieberKit
 *
 * @file        plugins/pages/src/entities/public-comment.ts
 * @description Stores text explicitly approved for the public article comment feed.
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
import { Translation } from './translation.ts';

export const PublicComment: EntityDef<'pages.PublicComment'> = defineEntity({
  name: 'pages.PublicComment',
  table: 'bk_site_public_comments',
  fields: {
    id: f.id(),
    translation: f.belongsTo(() => Translation).index(),
    name: f.string({ min: 1, max: 80 }).optional(),
    body: f.text({ max: 2000 }),
    createdAt: f.createdAt(),
  },
});
