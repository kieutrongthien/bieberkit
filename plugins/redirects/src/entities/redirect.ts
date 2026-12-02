/**
 * BieberKit
 *
 * @file        plugins/redirects/src/entities/redirect.ts
 * @description Defines an exact-path public site redirect rule.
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

export const Redirect: EntityDef<'redirects.Redirect'> = defineEntity({
  name: 'redirects.Redirect',
  table: 'bk_site_redirects',
  fields: {
    id: f.id(),
    sourceKey: f.string({ min: 64, max: 64 }).unique(),
    source: f.string({ min: 1, max: 2048 }),
    target: f.string({ min: 1, max: 2048 }).optional(),
    status: f.int({ min: 301, max: 410 }),
    createdAt: f.createdAt(),
    updatedAt: f.updatedAt(),
  },
});
