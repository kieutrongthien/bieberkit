/**
 * BieberKit
 *
 * @file        plugins/workflows/src/admin/messages/zh.ts
 * @description The Chinese texts of the workflows screen.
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

export const zh: Texts = {
  'workflows.title': '工作流',
  'workflows.help': '在后台运行的多步骤操作。查看每个工作流进行到哪一步、为何失败，并可重试或取消。',
  'workflows.allStatuses': '所有状态',
  'workflows.empty': '还没有运行过工作流',
  'workflows.emptyHelp': '模块启动工作流后，运行记录会出现在这里。',
  'workflows.loadMore': '加载更多',
  'workflows.workflow': '工作流',
  'workflows.statusColumn': '状态',
  'workflows.status.running': '运行中',
  'workflows.status.waiting': '等待中',
  'workflows.status.compensating': '撤销中',
  'workflows.status.completed': '已完成',
  'workflows.status.compensated': '已撤销',
  'workflows.status.failed': '需要处理',
  'workflows.status.cancelled': '已取消',
  'workflows.step': '步骤',
  'workflows.attempt': '尝试',
  'workflows.wakeAt': '下一次',
  'workflows.error': '错误',
  'workflows.started': '开始时间',
  'workflows.history': '历史',
  'workflows.historyEmpty': '还没有任何运行',
  'workflows.historyEmptyHelp': '每个步骤的尝试会在发生时显示在这里。',
  'workflows.phase': '阶段',
  'workflows.phase.run': '步骤',
  'workflows.phase.compensate': '撤销',
  'workflows.outcome': '结果',
  'workflows.outcome.ok': '完成',
  'workflows.outcome.error': '失败',
  'workflows.time': '时间',
  'workflows.retry': '重试',
  'workflows.cancel': '取消运行',
  'workflows.retried': '运行将继续',
  'workflows.cancelled': '正在取消运行',
  'workflows.confirmRetry': '重试 {name}？将从失败的撤销步骤继续。',
  'workflows.confirmCancel': '取消 {name}？已完成的步骤将按相反顺序撤销。',
  'workflows.codes.module.workflows': '工作流',
  'workflows.codes.permission.workflows.manage': '重试和取消工作流运行',
  'workflows.codes.permission.workflows.read': '查看工作流运行及其历史',
};
