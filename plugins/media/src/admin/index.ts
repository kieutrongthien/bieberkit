/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/index.ts
 * @description The admin part of the media plugin: the control of every file and image field (UI-11, UI-34).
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

const control = async (): Promise<{ default: AdminView }> => ({
  default: (await import('./fields/FileControl.tsx')).FileControl,
});

const part: AdminPart<AdminView> = defineAdminPlugin({
  name: '@bieberkit/plugin-media',
  menu: [{ page: '/media', group: 'content', permission: 'media.read' }],
  pages: [{ path: '/media', title: 'media.nav', permission: 'media.read', load: () => import('./pages/Media.tsx') }],
  homeBlocks: [
    {
      id: 'storage',
      title: 'media.home.title',
      // The limits of the library are for who may give it files.
      permission: 'media.upload',
      load: async () => ({ default: (await import('./components/HomeStorage.tsx')).HomeStorage }),
    },
  ],
  fields: [
    { id: 'file', widget: 'file', load: control },
    { id: 'image', widget: 'image', load: control },
  ],
  messages: {
    en: async () => ({ default: (await import('./messages/en.ts')).en }),
    vi: async () => ({ default: (await import('./messages/vi.ts')).vi }),
    zh: async () => ({ default: (await import('./messages/zh.ts')).zh }),
  },
});

export default part;
