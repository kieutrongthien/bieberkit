/**
 * BieberKit
 *
 * @file        plugins/notifications/src/index.ts
 * @description The notifications plugin: the tables, the notifier service that other plugins send with, the routes of the signed-in person and of support, preferences, and the jobs that expand a role and prune old notifications (NTF-01 to NTF-07).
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

import type { ScopedPermission } from '@bieberkit/auth';
import { NIL_TENANT } from '@bieberkit/auth';
import { definePlugin, env } from '@bieberkit/core';
import type { PluginDef } from '@bieberkit/core';
import type { Notifier } from './services/types.ts';
import pkg from '../package.json' with { type: 'json' };
import { Notification } from './entities/notification.ts';
import { Preference } from './entities/preference.ts';
import { routes } from './routes/index.ts';
import { expandJob } from './jobs/expand.ts';
import { pruneJob } from './jobs/prune.ts';
import { subscriptions } from './events/subscriptions.ts';
import { createNotifier } from './services/notifier.ts';
export { Notification } from './entities/notification.ts';
export { Preference } from './entities/preference.ts';
export { expandJob } from './jobs/expand.ts';
export { pruneJob } from './jobs/prune.ts';
export type { Channel, Level, Notifier, SendInput, SendResult } from './services/types.ts';

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    /** Sends a notification in the transaction of the caller (NTF-01). */
    notifier: Notifier;
  }
}

/**
 * The support list is of the whole system: a notification belongs to no tenant, so a request that names one reaches no row of it
 * (NTF-07, ADR 0042). A user id is never empty.
 */
const supportRows = ({ tenantId }: { readonly tenantId?: string }) => ({
  userId: tenantId === undefined || tenantId === NIL_TENANT ? { $ne: '' } : { $eq: '' },
});

/** What a user may do with their own notifications, and the limit of the support list. */
export const scopedPermissions: Readonly<Record<string, ScopedPermission>> = {
  'notifications.read': { subject: 'notifications.Notification', action: 'read', when: supportRows },
  'notifications.manage': { subject: 'notifications.Notification', action: 'delete', when: supportRows },
  'notifications.read-own': {
    subject: 'notifications.Notification',
    action: 'read',
    when: (user) => ({ userId: user.id }),
  },
  'notifications.update-own': {
    subject: 'notifications.Notification',
    action: 'update',
    when: (user) => ({ userId: user.id }),
  },
  'notifications.delete-own': {
    subject: 'notifications.Notification',
    action: 'delete',
    when: (user) => ({ userId: user.id }),
  },
};

const plugin: PluginDef = definePlugin({
  name: '@bieberkit/plugin-notifications',
  version: pkg.version,
  core: '*',
  dialects: ['postgres', 'mysql', 'sqlite'],
  env: {
    NOTIFICATIONS_RETENTION_DAYS: env
      .int({ min: 1, max: 3650 })
      .default(90)
      .describe('Days that a read notification is kept before the prune job deletes it (NTF-05)'),
  },
  permissions: ['notifications.read', 'notifications.manage', 'notifications.send'],
  entities: [Notification, Preference],
  routes,
  jobs: [expandJob, pruneJob],
  subscriptions,
  schedules: [{ job: pruneJob, cron: '17 3 * * *' }],
  scopedPermissions,
  services: {
    notifier: {
      scope: 'singleton',
      deps: ['database', 'mail', 'pluginEnv'],
      create: (services) => {
        const days = services.pluginEnv['NOTIFICATIONS_RETENTION_DAYS'];
        return createNotifier({
          db: services.database,
          mail: services.mail,
          retentionDays: typeof days === 'number' ? days : 90,
        });
      },
    },
  },
});

export default plugin;
