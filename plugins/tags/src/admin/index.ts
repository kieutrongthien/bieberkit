/**
 * BieberKit
 *
 * @file        plugins/tags/src/admin/index.ts
 * @description Contributes the tags administration screen.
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

const part: TaxonomyAdminPart = taxonomyAdmin('tags', {
  en: { title: 'Tags', term: 'tag', read: 'Read tags', manage: 'Manage tags' },
  vi: { title: 'Thẻ', term: 'thẻ', read: 'Xem thẻ', manage: 'Quản lý thẻ' },
  zh: { title: '标签', term: '标签', read: '查看标签', manage: '管理标签' },
});

export default part;
