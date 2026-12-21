/**
 * BieberKit
 *
 * @file        packages/documents/src/settings.ts
 * @description The setting of the documents: how long a render and its file are kept (DOC-07, SET-05).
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

import { defineSetting } from '@bieberkit/core';
import type { SettingDef, SettingReader } from '@bieberkit/core';

export const DEFAULT_RETENTION_HOURS = 24;

export const documentsRetentionHours: SettingDef<number> = defineSetting({
  key: 'documents.retention-hours',
  type: 'number',
  default: DEFAULT_RETENTION_HOURS,
  min: 1,
  max: 168,
  env: 'DOCUMENTS_RETENTION_HOURS',
  group: 'documents',
  label: {
    en: 'Hours that a printed document is kept',
    vi: 'Số giờ giữ tài liệu đã in',
    zh: '已生成文档的保留小时数',
  },
  description: {
    en: 'For the ones asked for from now on.',
    vi: 'Áp dụng cho các lần in từ lúc này.',
    zh: '仅适用于此后发起的打印。',
  },
});

/** The declarations of the group `documents`, contributed by this package under `settings` (ADR 0030). */
export const documentsSettings: readonly SettingDef[] = [documentsRetentionHours];

/** The retention for `createDocuments`, asked of the settings at each use, so what an administrator stores holds from the next one. */
export const documentsLimits = (settings: SettingReader): { readonly retentionHours: () => Promise<number> } => ({
  retentionHours: () => settings.read(documentsRetentionHours),
});
