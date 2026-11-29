/**
 * BieberKit
 *
 * @file        packages/transfer/src/settings.ts
 * @description The limits of the imports and exports that an administrator can set. Each starts from the variable of the framework that has it (SET-05, IO-05).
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
import { DEFAULT_MAX_ROWS, DEFAULT_RETENTION_HOURS } from './engine.ts';

const GROUP = 'transfer';

export const transferMaxRows: SettingDef<number> = defineSetting({
  key: 'transfer.max-rows',
  type: 'number',
  default: DEFAULT_MAX_ROWS,
  min: 1,
  max: 1_000_000,
  env: 'TRANSFER_MAX_ROWS',
  group: GROUP,
  label: {
    en: 'Most rows of one import or export',
    vi: 'Số dòng tối đa mỗi lần nhập hoặc xuất',
    zh: '单次导入或导出的最大行数',
  },
});

export const transferMaxFileMb: SettingDef<number> = defineSetting({
  key: 'transfer.max-file-mb',
  type: 'number',
  default: 10,
  min: 1,
  max: 100,
  env: 'TRANSFER_MAX_FILE_MB',
  group: GROUP,
  label: { en: 'Largest file of an import (MB)', vi: 'Dung lượng tối đa của tệp nhập (MB)', zh: '导入文件上限(MB)' },
});

export const transferRetentionHours: SettingDef<number> = defineSetting({
  key: 'transfer.retention-hours',
  type: 'number',
  default: DEFAULT_RETENTION_HOURS,
  min: 1,
  max: 720,
  env: 'TRANSFER_RETENTION_HOURS',
  group: GROUP,
  label: {
    en: 'Hours that the files of an import or export are kept',
    vi: 'Số giờ giữ tệp của một lần nhập hoặc xuất',
    zh: '导入和导出文件的保留小时数',
  },
  description: {
    en: 'For the ones asked for from now on.',
    vi: 'Áp dụng cho các lần nhập, xuất từ lúc này.',
    zh: '仅适用于此后发起的导入和导出。',
  },
});

/** The declarations of the group `transfer`, contributed by this package under `settings` (ADR 0030). */
export const transferSettings: readonly SettingDef[] = [transferMaxRows, transferMaxFileMb, transferRetentionHours];

/** The limits for `createTransfers`, asked of the settings at each use, so what an administrator stores holds from the next one. */
export const transferLimits = (
  settings: SettingReader,
): {
  readonly maxRows: () => Promise<number>;
  readonly maxFileBytes: () => Promise<number>;
  readonly retentionHours: () => Promise<number>;
} => ({
  maxRows: () => settings.read(transferMaxRows),
  maxFileBytes: async () => (await settings.read(transferMaxFileMb)) * 1024 * 1024,
  retentionHours: () => settings.read(transferRetentionHours),
});
