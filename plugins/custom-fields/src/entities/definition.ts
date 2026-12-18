/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/entities/definition.ts
 * @description The definition of a custom field: the key, the label and the type that an administrator gave a field of an entity, in one tenant (CF-02).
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

export const FIELD_TYPES: readonly string[] = ['text', 'number', 'date', 'boolean', 'select'];

/**
 * A field that an administrator added to an entity that opted in. `label` and `options` are JSON text, and there are no generated
 * routes: the routes of the plugin are the one way to write, so that the rules of a key are in one place (CF-02). A definition is
 * archived with `archivedAt`, and removed by a purge (CF-06).
 */
export const Definition: EntityDef<'custom-fields.Definition'> = defineEntity({
  name: 'custom-fields.Definition',
  table: 'bk_custom_field_definitions',
  tenant: true,
  fields: {
    id: f.id(),
    entity: f.string({ min: 3, max: 120 }),
    key: f.string({ min: 1, max: 40 }),
    label: f.text({ max: 2000 }),
    type: f.oneOf(FIELD_TYPES),
    options: f.text({ max: 6000 }).optional(),
    required: f.boolean(),
    position: f.int({ min: 0, max: 10_000 }),
    archivedAt: f.dateTime().optional(),
    createdAt: f.createdAt(),
    updatedAt: f.updatedAt(),
  },
  orm: { uniques: [{ name: 'bk_cf_definitions_key_uq', properties: ['tenantId', 'entity', 'key'] }] },
  permissions: {
    read: 'custom-fields.read',
    create: 'custom-fields.manage',
    update: 'custom-fields.manage',
    delete: 'custom-fields.manage',
  },
  label: { en: 'Custom field definition' },
});
