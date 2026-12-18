/**
 * BieberKit
 *
 * @file        plugins/privacy/src/settings/requests.ts
 * @description The setting of the privacy plugin: how many days a person waits for the answer to a request (PDP-03).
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

export const dueDays: SettingDef<number> = defineSetting({
  key: 'privacy.request.due-days',
  type: 'number',
  default: 30,
  min: 1,
  max: 365,
  group: 'privacy',
  label: {
    en: 'Days to answer a privacy request',
    vi: 'Số ngày để trả lời một yêu cầu về dữ liệu cá nhân',
    zh: '回复隐私请求的天数',
  },
});

export const privacySettings: readonly SettingDef[] = [dueDays];
