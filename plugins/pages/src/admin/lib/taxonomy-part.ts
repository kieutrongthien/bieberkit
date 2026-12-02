/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/lib/taxonomy-part.ts
 * @description Declares the shared taxonomy admin screens and their localized menu entries.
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
import type { AdminPart, AdminView, Locale, Texts } from '@bieberkit/admin-core';

export type TaxonomyAdminPart = AdminPart<AdminView>;

interface Labels {
  readonly title: string;
  readonly term: string;
  readonly read: string;
  readonly manage: string;
}

/** Declares the admin entry of a publication taxonomy. */
export function taxonomyAdmin(
  module: 'categories' | 'tags',
  labels: Readonly<Record<Locale, Labels>>,
): TaxonomyAdminPart {
  const path = '/' + module;
  const permission = module + '.read';
  const manage = module + '.manage';
  const title = module + '.title';
  const messages = (language: Locale): Promise<{ default: Texts }> =>
    Promise.resolve({
      default: {
        [title]: labels[language].title,
        [module + '.term']: labels[language].term,
        [module + '.codes.permission.' + permission]: labels[language].read,
        [module + '.codes.permission.' + manage]: labels[language].manage,
      },
    });

  return defineAdminPlugin({
    name: '@bieberkit/plugin-' + module,
    menu: [{ page: path, group: 'content', permission }],
    pages: [
      {
        path,
        title,
        permission,
        load: async () => ({ default: (await import('../pages/TaxonomyPage.tsx')).taxonomyPage(module) }),
      },
    ],
    messages: { en: () => messages('en'), vi: () => messages('vi'), zh: () => messages('zh') },
  });
}
