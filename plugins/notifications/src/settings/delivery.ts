/**
 * BieberKit
 *
 * @file        plugins/notifications/src/settings/delivery.ts
 * @description The options of the notifications that an administrator can set: how long they are kept, and whether any goes by mail (SET-05, NTF-04, NTF-05).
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

const GROUP = 'notifications';

export const retentionDays: SettingDef<number> = defineSetting({
  key: 'notifications.retention-days',
  type: 'number',
  default: 90,
  min: 1,
  max: 3650,
  env: 'NOTIFICATIONS_RETENTION_DAYS',
  group: GROUP,
  label: {
    en: 'Days that a read notification is kept',
    vi: 'Số ngày giữ thông báo đã đọc',
    zh: '已读通知的保留天数',
  },
});

export const mailChannel: SettingDef<boolean> = defineSetting({
  key: 'notifications.channels.mail',
  type: 'boolean',
  default: true,
  // The window that sends a notification asks, so that it offers the mail only where one is sent.
  public: true,
  group: GROUP,
  label: { en: 'Notifications may go by email', vi: 'Cho phép gửi thông báo qua email', zh: '允许通过邮件发送通知' },
  description: {
    en: 'Off: nobody gets a notification by email. The bell still gets it. Mail of the account, such as invitations, is not changed.',
    vi: 'Tắt: không ai nhận thông báo qua email, nhưng vẫn thấy ở chuông. Email của tài khoản như lời mời không bị ảnh hưởng.',
    zh: '关闭后,任何人都不会通过邮件收到通知,铃铛中仍可看到。邀请等账户邮件不受影响。',
  },
});

export const notificationSettings: readonly SettingDef[] = [retentionDays, mailChannel];
