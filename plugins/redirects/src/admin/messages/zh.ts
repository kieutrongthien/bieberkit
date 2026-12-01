/**
 * BieberKit
 *
 * @file        plugins/redirects/src/admin/messages/zh.ts
 * @description Declares the redirects plugin and its consent endpoints.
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
  'redirects.codes.permission.redirects.manage': '管理公开重定向',
  'redirects.codes.permission.redirects.read': '查看公开重定向',
};
