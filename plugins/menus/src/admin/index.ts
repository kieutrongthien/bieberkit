/**
 * BieberKit
 *
 * @file        plugins/menus/src/admin/index.ts
 * @description Declares the menus admin screen and its localized menu entry.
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
  name: '@bieberkit/plugin-menus',
  menu: [{ page: '/site-menus', icon: 'list', group: 'content', permission: 'menus.read' }],
  pages: [
    {
      path: '/site-menus',
      title: 'menus.title',
      permission: 'menus.read',
      load: () => import('./pages/MenusPage.tsx'),
    },
  ],
  messages: {
    en: async () => ({ default: (await import('./messages/en.ts')).en }),
    vi: async () => ({ default: (await import('./messages/vi.ts')).vi }),
    zh: async () => ({ default: (await import('./messages/zh.ts')).zh }),
  },
});

export default part;
