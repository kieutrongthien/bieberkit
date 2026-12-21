/**
 * BieberKit
 *
 * @file        plugins/privacy/src/admin/messages/zh.ts
 * @description The Chinese texts of the privacy requests screen (UI-05).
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
  'privacy.title': '隐私请求',
  'privacy.help': '人们对其个人数据提出的请求:查看、更正或删除。每个请求都有答复期限。',
  'privacy.new': '新建请求',
  'privacy.cancel': '取消',
  'privacy.saved': '请求已创建',
  'privacy.moved': '请求已更新',
  'privacy.empty': '暂无请求',
  'privacy.emptyHelp': '有人询问其数据并由负责人记录后,请求会显示在这里。',
  'privacy.subject': '当事人',
  'privacy.subjectHelp': '用于在数据中找到此人的值,通常是电子邮件地址。',
  'privacy.kind': '请求',
  'privacy.kindHelp': '查看会生成包含此人数据的文件。删除会在你完成请求时对数据做匿名化。更正只做记录。',
  'privacy.kind.access': '查看其数据',
  'privacy.kind.correction': '更正其数据',
  'privacy.kind.deletion': '删除其数据',
  'privacy.status': '状态',
  'privacy.status.open': '待处理',
  'privacy.status.in_progress': '处理中',
  'privacy.status.completed': '已完成',
  'privacy.status.rejected': '已拒绝',
  'privacy.due': '期限',
  'privacy.overdue': '已逾期',
  'privacy.details': '详情',
  'privacy.start': '开始',
  'privacy.complete': '完成',
  'privacy.reject': '拒绝',
  'privacy.confirm.start': '开始处理 {name} 的请求?',
  'privacy.confirm.complete': '完成 {name} 的请求?',
  'privacy.confirmDeletion': '完成 {name} 的请求?其个人数据将立即匿名化且无法撤销,审计日志会保留。',
  'privacy.rejectTitle': '拒绝请求',
  'privacy.note': '原因',
  'privacy.noteHelp': '请说明原因,方便当事人和日后的读者理解。',
  'privacy.file': '文件',
  'privacy.download': '下载',
  'privacy.unmatched': '已跳过:没有可识别个人的字段的个人数据',
  'privacy.unreadable': '已跳过:你无权读取',
  'privacy.held': '因法律保全而保留',
  'privacy.codes.module.privacy': '隐私',
  'privacy.codes.permission.privacy.requests.manage': '创建并处理隐私请求',
  'privacy.codes.permission.privacy.requests.read': '查看隐私请求',
};
