/**
 * BieberKit
 *
 * @file        plugins/users/src/settings/invitations.ts
 * @description The options of the invitations that an administrator can set. Each starts from the variable of the server that had it before (SET-05, USR-10, IO-06).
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

/** The invitations of an import that are sent in a minute, when nothing says otherwise (IO-06). */
export const DEFAULT_PER_MINUTE = 30;

export const inviteTtlDays: SettingDef<number> = defineSetting({
  key: 'users.invite.ttl-days',
  type: 'number',
  default: 7,
  min: 1,
  max: 30,
  env: 'USERS_INVITE_TTL_DAYS',
  group: 'users',
  label: { en: 'Days that an invitation lasts', vi: 'Số ngày lời mời có hiệu lực', zh: '邀请有效天数' },
  description: {
    en: 'For the invitations sent from now on.',
    vi: 'Áp dụng cho lời mời gửi từ lúc này.',
    zh: '仅适用于此后发送的邀请。',
  },
});

export const invitesPerMinute: SettingDef<number> = defineSetting({
  key: 'users.import.invites-per-minute',
  type: 'number',
  default: DEFAULT_PER_MINUTE,
  min: 1,
  max: 1000,
  env: 'USERS_IMPORT_INVITES_PER_MINUTE',
  group: 'users',
  label: {
    en: 'Invitations of an import sent each minute',
    vi: 'Số lời mời gửi mỗi phút khi nhập danh sách',
    zh: '导入时每分钟发送的邀请数',
  },
  description: {
    en: 'Keep it below what your mail server takes.',
    vi: 'Nên thấp hơn mức máy chủ email của bạn cho phép.',
    zh: '请低于邮件服务器允许的数量。',
  },
});

export const userSettings: readonly SettingDef[] = [inviteTtlDays, invitesPerMinute];
