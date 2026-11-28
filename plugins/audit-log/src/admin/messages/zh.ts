/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/messages/zh.ts
 * @description The Chinese texts of the history tab (UI-05).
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

import type { MessageKey } from './en.ts';

export const zh: Readonly<Record<MessageKey, string>> = {
  'audit-log.history': '历史',
  'audit-log.none': '此行尚无记录',
  'audit-log.denied': '您无权查看历史',
  'audit-log.nav': '审计日志',
  'audit-log.tab.entries': '记录',
  'audit-log.tab.holds': '保留令',
  'audit-log.column.action': '操作',
  'audit-log.column.at': '时间',
  'audit-log.column.who': '操作人',
  'audit-log.column.entity': '实体',
  'audit-log.recordId': '记录 ID',
  'audit-log.actorId': '用户 ID',
  'audit-log.requestId': '请求 ID',
  'audit-log.reason': '原因',
  'audit-log.changed': '变更字段',
  'audit-log.data': '记录的数据',
  'audit-log.system': '系统',
  'audit-log.entry': '记录',
  'audit-log.missing': '该记录不存在',
  'audit-log.noEntries': '没有匹配的记录。',
  'audit-log.loadError': '无法加载审计日志',
  'audit-log.filter.from': '起始时间',
  'audit-log.filter.to': '结束时间',
  'audit-log.filter.apply': '筛选',
  'audit-log.filter.clear': '清除',
  'audit-log.filter.id': '这不是有效的 ID。',
  'audit-log.export.csv': '导出 CSV',
  'audit-log.export.ndjson': '导出 NDJSON',
  'audit-log.hold.show': '显示哪些保留令',
  'audit-log.hold.active': '生效中',
  'audit-log.hold.released': '已解除',
  'audit-log.hold.all': '全部',
  'audit-log.hold.none': '暂无保留令。',
  'audit-log.hold.what': '保留范围',
  'audit-log.hold.since': '开始时间',
  'audit-log.hold.state': '状态',
  'audit-log.hold.place': '设置保留令',
  'audit-log.hold.placed': '保留令已设置',
  'audit-log.hold.help': '指定要保留的内容：某个实体、其中一条记录，或某个用户的操作。',
  'audit-log.hold.release': '解除',
  'audit-log.hold.release.named': '解除：{name}',
  'audit-log.hold.releaseAsk': '解除此保留令？其保留的内容可能被删除。',
  'audit-log.hold.releasedNote': '保留令已解除',
  'audit-log.codes.module.audit-log': '审计日志',
  'audit-log.codes.permission.audit-log.read': '查看审计日志',
  'audit-log.codes.permission.audit-log.export': '导出审计日志',
  'audit-log.codes.permission.audit-log.hold': '设置和解除保留',
};
