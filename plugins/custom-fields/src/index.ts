/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/index.ts
 * @description The custom-fields plugin: fields that an administrator adds to an entity that opted in, kept in one JSON column and checked on every write (MOD-10).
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

import { definePlugin } from '@bieberkit/core';
import type { PluginDef } from '@bieberkit/core';
import pkg from '../package.json' with { type: 'json' };
import { Definition } from './entities/definition.ts';
import { purgeJob } from './jobs/purge.ts';
import { routes } from './routes/index.ts';
import { bound } from './services/bound.ts';
import { createCustomFields } from './services/definitions.ts';
import type { CustomFieldsService } from './services/types.ts';
export { customFields, FIELD, tableOf } from './services/extension.ts';
export type { CustomFieldsOptions } from './services/extension.ts';
export { Definition, FIELD_TYPES } from './entities/definition.ts';
export { purgeJob } from './jobs/purge.ts';
export { filterValue, fits, isDate, problemsOf } from './services/rules.ts';
export type { Rule } from './services/rules.ts';
export type {
  CustomFieldsService,
  DefinitionChanges,
  DefinitionView,
  FieldType,
  NewDefinition,
  RecordsPage,
  RecordsQuery,
  ValueProblem,
} from './services/types.ts';

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    /** The definitions of custom fields in a tenant, the check of a write against them, and the purge of a key (MOD-10). */
    customFields: CustomFieldsService;
  }
}

const plugin: PluginDef = definePlugin({
  name: '@bieberkit/plugin-custom-fields',
  version: pkg.version,
  core: '*',
  dialects: ['postgres', 'mysql', 'sqlite'],
  permissions: ['custom-fields.read', 'custom-fields.manage'],
  entities: [Definition],
  routes,
  jobs: [purgeJob],
  services: {
    customFields: {
      scope: 'singleton',
      deps: ['database', 'queue'],
      create(services) {
        const service = createCustomFields({ db: services.database, queue: services.queue, purgeJob });
        bound.current = service;
        return service;
      },
    },
  },
});

export default plugin;
