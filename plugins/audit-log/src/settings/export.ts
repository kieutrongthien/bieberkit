/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/settings/export.ts
 * @description The limit of an export of the audit log, which an administrator can set. It starts from the variable of the server that had it before (SET-05, AUD-03).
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
import type { SettingDef } from '@bieberkit/core';
import { DEFAULT_EXPORT_MAX } from '../routes/shared.ts';

export const exportMaxRows: SettingDef<number> = defineSetting({
  key: 'audit-log.export.max-rows',
  type: 'number',
  default: DEFAULT_EXPORT_MAX,
  min: 1,
  max: 10_000_000,
  env: 'AUDIT_LOG_EXPORT_MAX_ROWS',
  group: 'audit-log',
  label: { en: 'Most entries in one export', vi: 'Số dòng tối đa mỗi lần xuất', zh: '单次导出的最大条数' },
  description: {
    en: 'A longer export is cut, and says so.',
    vi: 'Bản xuất dài hơn sẽ bị cắt và có ghi rõ.',
    zh: '超出部分会被截断,并在结果中注明。',
  },
});
