/**
 * BieberKit
 *
 * @file        plugins/media/src/settings/library.ts
 * @description The options of the media library that an administrator can set. Each starts from the variable of the server that had it before (SET-05, MED-07).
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
import * as z from 'zod/mini';
import { CHECKED_TYPES, DEFAULT_ALLOWED_TYPES } from '../services/content.ts';

const GROUP = 'media';

export const maxSizeMb: SettingDef<number> = defineSetting({
  key: 'media.upload.max-size-mb',
  type: 'number',
  default: 25,
  min: 1,
  max: 5120,
  env: 'MEDIA_MAX_SIZE_MB',
  group: GROUP,
  label: { en: 'Largest file (MB)', vi: 'Dung lượng tối đa của một tệp (MB)', zh: '单个文件上限(MB)' },
});

export const allowedTypes: SettingDef<readonly string[]> = defineSetting<readonly string[]>({
  key: 'media.upload.allowed-types',
  type: 'json',
  default: DEFAULT_ALLOWED_TYPES,
  // Only a type that the storage can tell from the bytes of a file. SVG and HTML run script, so they have no rule (S-02).
  values: CHECKED_TYPES,
  parser: z.array(z.string()).check(
    z.minLength(1, 'give at least one type'),
    z.refine((types) => types.every((type) => CHECKED_TYPES.includes(type)), {
      error: `each must be one of ${CHECKED_TYPES.join(', ')}`,
    }),
  ),
  env: 'MEDIA_ALLOWED_TYPES',
  group: GROUP,
  label: { en: 'Types of file that may be uploaded', vi: 'Loại tệp được phép tải lên', zh: '允许上传的文件类型' },
});

export const tenantQuotaMb: SettingDef<number> = defineSetting({
  key: 'media.quota.tenant-mb',
  type: 'number',
  default: 0,
  min: 0,
  env: 'MEDIA_TENANT_QUOTA_MB',
  group: GROUP,
  label: { en: 'Storage of each tenant (MB)', vi: 'Dung lượng lưu trữ mỗi tenant (MB)', zh: '每个租户的存储空间(MB)' },
  description: { en: '0 is no limit.', vi: '0 là không giới hạn.', zh: '0 表示不限制。' },
});

export const pendingHours: SettingDef<number> = defineSetting({
  key: 'media.upload.pending-hours',
  type: 'number',
  default: 24,
  min: 1,
  max: 8760,
  env: 'MEDIA_PENDING_TTL_HOURS',
  group: GROUP,
  label: {
    en: 'Hours that a file may wait for its upload',
    vi: 'Số giờ một tệp được chờ tải lên',
    zh: '文件等待上传的最长小时数',
  },
  description: {
    en: 'A file whose upload was never finished is removed after this time.',
    vi: 'Quá thời gian này, tệp chưa tải lên xong sẽ bị xóa.',
    zh: '超过此时间仍未上传完成的文件会被删除。',
  },
});

const widths = z
  .array(z.int().check(z.gte(16, 'a width is at least 16'), z.lte(8192, 'a width is at most 8192')))
  .check(z.maxLength(8, 'at most 8 widths'));

/** Each text of digits as its number. Anything else is left for the check to refuse. */
const asNumbers = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map((item: unknown) => (typeof item === 'string' && /^\d+$/.test(item) ? Number(item) : item))
    : value;

export const imageWidths: SettingDef<readonly number[]> = defineSetting<readonly number[]>({
  key: 'media.images.widths',
  type: 'json',
  default: [],
  // A screen that takes one width to a line sends texts while the list is empty and cannot tell it holds numbers.
  parser: { parse: (value) => widths.parse(asNumbers(value)) },
  env: 'MEDIA_IMAGE_WIDTHS',
  group: GROUP,
  label: {
    en: 'Widths of the smaller copies of a picture',
    vi: 'Chiều rộng các bản thu nhỏ của ảnh',
    zh: '图片缩略版本的宽度',
  },
  description: {
    en: 'Copies are made for the pictures uploaded from now on. Empty makes none. The server needs the package sharp.',
    vi: 'Bản thu nhỏ được tạo cho ảnh tải lên từ lúc này. Để trống thì không tạo. Máy chủ cần có gói sharp.',
    zh: '仅对此后上传的图片生成。留空则不生成。服务器需要安装 sharp 包。',
  },
});

export const imageFormat: SettingDef<'webp' | 'avif'> = defineSetting({
  key: 'media.images.format',
  type: 'enum',
  values: ['webp', 'avif'],
  default: 'webp',
  env: 'MEDIA_IMAGE_FORMAT',
  group: GROUP,
  label: { en: 'Format of the smaller copies', vi: 'Định dạng của bản thu nhỏ', zh: '缩略版本的格式' },
});

export const auditDownloads: SettingDef<boolean> = defineSetting({
  key: 'media.audit.downloads',
  type: 'boolean',
  default: false,
  env: 'MEDIA_AUDIT_DOWNLOADS',
  group: GROUP,
  label: {
    en: 'Record who reads a private file',
    vi: 'Ghi lại ai đã đọc tệp riêng tư',
    zh: '记录谁读取了私有文件',
  },
  description: { en: 'Written to the audit log.', vi: 'Ghi vào nhật ký kiểm toán.', zh: '写入审计日志。' },
});

export const mediaSettings: readonly SettingDef[] = [
  maxSizeMb,
  allowedTypes,
  tenantQuotaMb,
  pendingHours,
  imageWidths,
  imageFormat,
  auditDownloads,
];
