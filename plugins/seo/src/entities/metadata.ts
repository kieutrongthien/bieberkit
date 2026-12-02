/**
 * BieberKit
 *
 * @file        plugins/seo/src/entities/metadata.ts
 * @description Stores an override under the stable translation identifier.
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

export const Metadata: EntityDef<'seo.Metadata'> = defineEntity({
  name: 'seo.Metadata',
  table: 'bk_site_seo_metadata',
  fields: {
    id: f.id(),
    translationId: f.string({ min: 36, max: 36 }).unique(),
    title: f.string({ min: 1, max: 240 }).optional(),
    description: f.text({ max: 1000 }).optional(),
    canonical: f.string({ min: 1, max: 2048 }).optional(),
    image: f.string({ min: 1, max: 2048 }).optional(),
    robots: f.oneOf(['index', 'noindex']).optional(),
  },
});
