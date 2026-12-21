/**
 * BieberKit
 *
 * @file        registry/admin/src/blocks/dashboard-counts/messages.ts
 * @description The texts of the dashboard block in English, Vietnamese and Chinese. Keys begin with app., the name of the admin part of a project (UI-05).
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

import type { Texts } from '@bieberkit/admin-core';

export const en: Texts = {
  'app.dashboardCounts.title': 'Totals',
  'app.dashboardCounts.unavailable': 'The totals of this kind of record are not available.',
  'app.dashboardCounts.none': 'No value',
};

export const vi: Texts = {
  'app.dashboardCounts.title': 'Tổng số',
  'app.dashboardCounts.unavailable': 'Chưa có tổng số cho loại bản ghi này.',
  'app.dashboardCounts.none': 'Chưa có giá trị',
};

export const zh: Texts = {
  'app.dashboardCounts.title': '总数',
  'app.dashboardCounts.unavailable': '此类记录暂无总数。',
  'app.dashboardCounts.none': '无值',
};
