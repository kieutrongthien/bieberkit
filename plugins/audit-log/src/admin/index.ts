/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/index.ts
 * @description The admin part of the audit log plugin: the history of a record, as a tab of the detail of every entity (UI-03, UI-34).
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

import { defineAdminPlugin } from '@bieberkit/admin-core';
import type { AdminPart, AdminView } from '@bieberkit/admin-core';

const part: AdminPart<AdminView> = defineAdminPlugin({
  name: '@bieberkit/plugin-audit-log',
  menu: [{ page: '/audit-log', group: 'system', permission: 'audit-log.read' }],
  pages: [
    {
      path: '/audit-log',
      title: 'audit-log.nav',
      permission: 'audit-log.read',
      load: () => import('./pages/AuditLog.tsx'),
    },
  ],
  homeBlocks: [
    {
      id: 'recent',
      title: 'audit-log.home.title',
      permission: 'audit-log.read',
      load: async () => ({ default: (await import('./components/HomeRecent.tsx')).HomeRecent }),
    },
  ],
  recordTabs: [
    {
      id: 'history',
      entity: '*',
      title: 'audit-log.history',
      permission: 'audit-log.read',
      load: async () => ({ default: (await import('./tabs/History.tsx')).History }),
    },
  ],
  messages: {
    en: async () => ({ default: (await import('./messages/en.ts')).en }),
    vi: async () => ({ default: (await import('./messages/vi.ts')).vi }),
    zh: async () => ({ default: (await import('./messages/zh.ts')).zh }),
  },
});

export default part;
