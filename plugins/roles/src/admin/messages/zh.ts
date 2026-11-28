/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/messages/zh.ts
 * @description The Chinese texts of the roles screens (UI-05).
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
  'roles.nav': '角色',
  'roles.list.label': '角色',
  'roles.add': '添加角色',
  'roles.loadError': '无法加载角色列表',
  'roles.empty': '暂无角色。',
  'roles.column.name': '名称',
  'roles.column.permissions': '权限数',
  'roles.column.rules': '规则',
  'roles.column.person': '姓名',
  'roles.column.email': '邮箱',
  'roles.system': '内置',
  'roles.systemNote': '内置角色：只能修改双重验证规则，且无法删除。',
  'roles.name': '角色名称',
  'roles.requireMfa': '成员必须使用双重验证',
  'roles.requireMfa.short': '双重验证',
  'roles.ipRestricted': '成员只能从允许的网络登录',
  'roles.ipRestricted.short': '限定网络',
  'roles.permissions': '权限',
  'roles.wholeModule': '{module} 的全部权限',
  'roles.new.title': '添加角色',
  'roles.new.create': '创建',
  'roles.new.created': '已添加角色',
  'roles.save': '保存',
  'roles.saved': '已保存',
  'roles.back': '全部角色',
  'roles.missing': '该角色不存在',
  'roles.tab.permissions': '权限',
  'roles.tab.members': '成员（{count}）',
  'roles.duplicate': '复制',
  'roles.duplicate.title': '复制 {name}',
  'roles.duplicate.name': '{name} 副本',
  'roles.copied': '已复制角色',
  'roles.delete': '删除',
  'roles.delete.title': '删除 {name}',
  'roles.delete.nobody': '没有人持有该角色。',
  'roles.delete.reassign': '{count} 人持有该角色。请选择替代角色。',
  'roles.delete.to': '替代角色',
  'roles.deleted': '已删除角色',
  'roles.members': '成员',
  'roles.noMembers': '暂无成员。',
  'roles.give': '分配角色',
  'roles.give.people': '人员',
  'roles.give.search': '输入姓名或邮箱',
  'roles.give.ids': '输入用户 ID',
  'roles.give.group': '仅限群组',
  'roles.give.groupHelp': '留空表示在所有范围分配。',
  'roles.take': '收回',
  'roles.take.named': '收回 {name} 的角色',
  'roles.results': '处理结果',
  'roles.result.assigned': '已分配',
  'roles.result.revoked': '已收回',
  'roles.result.unchanged': '无变化',
  'roles.result.not_found': '未找到',
  'roles.result.refused': '被拒绝',
  'roles.codes.module.roles': '角色',
  'roles.codes.permission.roles.read': '查看角色',
  'roles.codes.permission.roles.manage': '添加、修改和分配角色',
};
