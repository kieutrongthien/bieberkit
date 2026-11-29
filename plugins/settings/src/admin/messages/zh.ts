/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/messages/zh.ts
 * @description The Chinese texts of the settings screen (UI-05).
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
  'settings.nav': '设置',
  'settings.loadError': '无法加载设置',
  'settings.none': '没有插件声明设置项。',
  'settings.group.general': '常规',
  'settings.group.security': '安全',
  'settings.group.appearance': '外观',
  'settings.group.appearance.help': '用户看到的名称、徽标、颜色和语言。',
  'settings.group.media': '文件',
  'settings.group.media.help': '哪些文件可以上传到文件库,以及如何保存。',
  'settings.group.users': '用户',
  'settings.group.users.help': '邀请。',
  'settings.group.notifications': '通知',
  'settings.group.notifications.help': '保留时长,以及能否通过邮件发送。',
  'settings.group.audit-log': '审计日志',
  'settings.group.audit-log.help': '导出操作记录。',
  'settings.group.transfer': '导入和导出',
  'settings.group.transfer.help': '数据文件的限制。',
  'settings.codes.value.project': '沿用项目设置',
  'settings.codes.value.light': '浅色',
  'settings.codes.value.dark': '深色',
  'settings.codes.value.system': '跟随设备',
  'settings.codes.value.webp': 'WebP',
  'settings.codes.value.avif': 'AVIF',
  'settings.scope.global': '全系统',
  'settings.scope.tenant': '按租户',
  'settings.changed': '已修改',
  'settings.saved': '已保存',
  'settings.reset': '重置',
  'settings.reset.named': '重置 {name}',
  'settings.reset.done': '已恢复默认值',
  'settings.secret.stored': '已保存值。输入以替换。',
  'settings.secret.none': '尚未保存值',
  'settings.onePerLine': '每行一项。',
  'settings.badJson': '这不是有效的 JSON。',
  'settings.export': '导出',
  'settings.import': '导入',
  'settings.import.title': '导入设置',
  'settings.import.help': '选择导出的文件。保存前会先显示将发生的变化。',
  'settings.import.unreadable': '该文件不是设置导出文件。',
  'settings.import.refused': '只要有无效条目，就不会导入任何内容。',
  'settings.import.report': '将发生的变化',
  'settings.import.nothing': '文件中没有设置项。',
  'settings.import.setting': '设置项',
  'settings.import.change': '结果',
  'settings.import.why': '原因',
  'settings.import.result.created': '新增',
  'settings.import.result.updated': '修改',
  'settings.import.result.unchanged': '无变化',
  'settings.import.result.skipped': '跳过',
  'settings.import.result.invalid': '无效',
  'settings.import.apply': '应用',
  'settings.import.done': '设置已导入',
  'settings.description': '应用的运行方式。更改在保存后生效。',
  'settings.group.general.help': '应用的名称，以及适用于所有人的内容。',
  'settings.group.security.help': '人员如何登录，以及登录可保持多久。',
  'settings.retry': '重试',
  'settings.notSaved': '有 {count} 项设置未保存。原因显示在各项上方。',
  'settings.reset.ask': '重置“{name}”？',
  'settings.reset.text': '已保存的值将被删除，并使用默认值。',
  'settings.import.drop': '将导出的文件拖到此处，或选择文件',
  'settings.import.choose': '选择文件',
  'settings.codes.value.en': 'English',
  'settings.codes.value.vi': 'Tiếng Việt',
  'settings.codes.value.zh': '中文',
  'settings.codes.module.settings': '设置',
  'settings.codes.permission.settings.read': '查看设置',
  'settings.codes.permission.settings.manage': '修改设置',
  'settings.codes.audit.settings.setting.updated': '修改了一项设置',
  'settings.codes.audit.settings.setting.reset': '将一项设置恢复为默认值',
  'settings.codes.entity.settings.Setting': '设置',
};
