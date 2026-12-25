/**
 * BieberKit
 *
 * @file        packages/queue/src/settings.ts
 * @description The setting of the queue: how many days a dead job is kept, which starts from a variable of the environment (Q-04, SET-01).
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

export const queueDeadRetentionDays: SettingDef<number> = defineSetting({
  key: 'queue.dead-retention-days',
  type: 'number',
  default: 30,
  min: 1,
  max: 3650,
  env: 'QUEUE_DEAD_RETENTION_DAYS',
  group: 'queue',
  label: {
    en: 'Days that a failed background job is kept',
    vi: 'Số ngày giữ tác vụ nền đã thất bại',
    zh: '失败后台任务的保留天数',
  },
  description: {
    en: 'After this it is deleted and cannot be run again.',
    vi: 'Sau thời gian này tác vụ bị xóa và không thể chạy lại.',
    zh: '超过此时间后任务将被删除,无法再次运行。',
  },
});

/** The declarations of the group `queue`, contributed by this package under `settings` (ADR 0030). */
export const queueSettings: readonly SettingDef[] = [queueDeadRetentionDays];
