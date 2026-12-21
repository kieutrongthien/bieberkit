/**
 * BieberKit
 *
 * @file        plugins/menus/src/admin/messages/zh.ts
 * @description Defines zh messages for the menus admin screen.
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
  'menus.title': '主菜单',
  'menus.locale': '内容语言',
  'menus.load': '加载菜单',
  'menus.label': '链接名称',
  'menus.href': '站内路径',
  'menus.add': '添加链接',
  'menus.remove': '移除',
  'menus.up': '上移',
  'menus.down': '下移',
  'menus.save': '保存菜单',
  'menus.saved': '菜单已保存',
  'menus.empty': '此菜单没有链接',
  'menus.retry': '重试',
  'menus.codes.module.menus': '菜单',
  'menus.codes.permission.menus.manage': '管理公开菜单',
  'menus.codes.permission.menus.read': '查看公开菜单',
  'menus.description': '排列访客用来浏览网站的链接。',
  'menus.localeHelp': '每种内容语言有独立菜单。切换前请保存更改。',
  'menus.localeInvalid': '请输入语言标记，例如 en 或 vi。',
  'menus.links': '菜单链接',
  'menus.linksHelp': '链接按此顺序显示。请用简短清晰的文字描述目标页面。',
  'menus.emptyHelp': '添加链接，帮助访客浏览网站。',
  'menus.item': '链接 {number}',
  'menus.pathHelp': '使用以 / 开头的站内路径或安全的 https:// 地址。',
  'menus.upNamed': '上移：{name}',
  'menus.downNamed': '下移：{name}',
  'menus.removeNamed': '删除：{name}',
};
