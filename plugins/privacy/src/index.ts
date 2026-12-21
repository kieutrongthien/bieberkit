/**
 * BieberKit
 *
 * @file        plugins/privacy/src/index.ts
 * @description Declares the privacy plugin and its consent endpoints.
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
import { Consent } from './entities/consent.ts';
import { Request } from './entities/request.ts';
import { accessJob } from './jobs/access.ts';
import { bound } from './jobs/context.ts';
import { retentionJob } from './jobs/retention.ts';
import { routes } from './routes/index.ts';
import { createRequests } from './services/requests.ts';
import { createRetention } from './services/retention.ts';
import type { RetentionService } from './services/retention.ts';
import type { RequestsService } from './services/types.ts';
import { privacySettings } from './settings/requests.ts';

export { Request } from './entities/request.ts';
export { accessJob } from './jobs/access.ts';
export { retentionJob } from './jobs/retention.ts';
export type { RetentionService } from './services/retention.ts';
export type { RequestView, RequestsService } from './services/types.ts';

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    /** The data subject requests of a tenant (PDP-03). */
    privacyRequests: RequestsService;
    /** The sweep that anonymizes or deletes what the retention rules say (PDP-04). */
    privacyRetention: RetentionService;
  }
}

const privacy: PluginDef = definePlugin({
  name: '@bieberkit/plugin-privacy',
  version: pkg.version,
  core: '*',
  dialects: ['postgres', 'mysql', 'sqlite'],
  permissions: ['privacy.requests.read', 'privacy.requests.manage'],
  entities: [Consent, Request],
  routes,
  settings: privacySettings,
  jobs: [retentionJob, accessJob],
  schedules: [{ job: retentionJob, cron: '23 2 * * *' }],
  services: {
    privacyRequests: {
      scope: 'singleton',
      deps: ['database', 'queue', 'storage', 'settingReader', 'entities'],
      create(services) {
        const service = createRequests({
          db: services.database,
          queue: services.queue,
          storage: services.storage,
          settings: services.settingReader,
          entities: services.entities,
          accessJob,
        });
        bound.requests = service;
        return service;
      },
    },
    privacyRetention: {
      scope: 'singleton',
      deps: ['database', 'entities'],
      create(services) {
        const service = createRetention({ db: services.database, entities: services.entities });
        bound.retention = service;
        return service;
      },
    },
  },
});

export default privacy;
