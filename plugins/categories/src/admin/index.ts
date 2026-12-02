/**
 * BieberKit
 *
 * @file        plugins/categories/src/admin/index.ts
 * @description Contributes the categories administration screen.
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

import { taxonomyAdmin } from '@bieberkit/plugin-pages/admin';
import type { TaxonomyAdminPart } from '@bieberkit/plugin-pages/admin';

const part: TaxonomyAdminPart = taxonomyAdmin('categories', {
  en: { title: 'Categories', term: 'category', read: 'Read categories', manage: 'Manage categories' },
  vi: { title: 'Danh mục', term: 'danh mục', read: 'Xem danh mục', manage: 'Quản lý danh mục' },
  zh: { title: '分类', term: '分类', read: '查看分类', manage: '管理分类' },
});

export default part;
