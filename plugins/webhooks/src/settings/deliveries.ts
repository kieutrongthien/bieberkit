/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/settings/deliveries.ts
 * @description The setting of the webhooks: how many days the log of deliveries is kept (WH-05, SET-01).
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

export const retentionDays: SettingDef<number> = defineSetting({
  key: 'webhooks.retention-days',
  type: 'number',
  default: 30,
  min: 1,
  max: 3650,
  env: 'WEBHOOKS_RETENTION_DAYS',
  group: 'webhooks',
  label: {
    en: 'Days that the log of deliveries is kept',
    vi: 'Số ngày giữ nhật ký gửi webhook',
    zh: '投递记录的保留天数',
  },
});

export const webhookSettings: readonly SettingDef[] = [retentionDays];
