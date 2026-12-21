/**
 * BieberKit
 *
 * @file        plugins/redirects/src/admin/messages/zh.ts
 * @description Labels for the redirects admin screen in zh.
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
  'redirects.title': '重定向',
  'redirects.source': '来源路径',
  'redirects.target': '目标地址',
  'redirects.status': '状态',
  'redirects.save': '保存规则',
  'redirects.clear': '清空表单',
  'redirects.edit': '编辑',
  'redirects.remove': '删除',
  'redirects.confirm': '是否删除此重定向？',
  'redirects.empty': '暂无重定向规则',
  'redirects.retry': '重试',
  'redirects.actions': '操作',
  'redirects.targetRequired': '更改目标地址',
  'redirects.410': '页面已删除 (410)',
  'redirects.301': '永久重定向 (301)',
  'redirects.302': '临时重定向 (302)',
  'redirects.307': '临时重定向 (307)',
  'redirects.308': '永久重定向 (308)',
  'redirects.codes.module.redirects': '重定向',
  'redirects.codes.permission.redirects.manage': '管理公开重定向',
  'redirects.codes.permission.redirects.read': '查看公开重定向',
  'redirects.help': '页面移动后保持旧链接可用，或告知访客页面已移除。',
  'redirects.new': '新建重定向',
  'redirects.emptyHelp': '页面地址变更时添加重定向，让读者仍能找到内容。',
  'redirects.saved': '重定向已保存',
  'redirects.removed': '重定向已删除',
  'redirects.leave': '有未保存的更改。离开此页面？',
  'redirects.confirmNamed': '删除来自{source}的重定向？',
  'redirects.destinationTitle': '访客的去向',
  'redirects.destinationHelp': '选择访客打开旧地址时应发生什么。',
  'redirects.sourceHelp': '以 / 开头的旧站内路径，创建后无法修改。',
  'redirects.statusHelp': '长期移动使用永久，短期变更使用临时，没有替代页面时使用已移除。',
  'redirects.removedHelp': '访客将收到页面已移除的响应，无需目标地址。',
  'redirects.cancel': '取消',
};
