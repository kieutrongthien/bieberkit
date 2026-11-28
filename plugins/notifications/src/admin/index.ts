/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/index.ts
 * @description The admin part of the notifications plugin: the inbox with its count in the header, and sending (UI-30, UI-34).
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
  name: '@bieberkit/plugin-notifications',
  menu: [
    { page: '/inbox', icon: 'inbox', group: 'content', permission: 'notifications.read-own' },
    { page: '/send-notification', icon: 'send', group: 'content', permission: 'notifications.send' },
  ],
  pages: [
    {
      path: '/inbox',
      title: 'notifications.nav',
      permission: 'notifications.read-own',
      load: () => import('./pages/Inbox.tsx'),
    },
    {
      path: '/send-notification',
      title: 'notifications.send.nav',
      permission: 'notifications.send',
      load: () => import('./pages/Send.tsx'),
    },
  ],
  headerActions: [{ id: 'bell', permission: 'notifications.read-own', load: () => import('./components/Bell.tsx') }],
  messages: {
    en: async () => ({ default: (await import('./messages/en.ts')).en }),
    vi: async () => ({ default: (await import('./messages/vi.ts')).vi }),
    zh: async () => ({ default: (await import('./messages/zh.ts')).zh }),
  },
});

export default part;
