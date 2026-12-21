/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/admin/messages/zh.ts
 * @description Chinese texts of the custom-fields admin, with the same keys as English (UI-05).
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
  'custom-fields.title': '自定义字段',
  'custom-fields.help': '无需写代码，即可为某类记录添加字段。数值随记录一起保存，并在每次保存时检查。',
  'custom-fields.entity': '记录类型',
  'custom-fields.new': '新建字段',
  'custom-fields.edit': '编辑',
  'custom-fields.archive': '归档',
  'custom-fields.purge': '清除数值',
  'custom-fields.cancel': '取消',
  'custom-fields.name': '名称',
  'custom-fields.key': '键',
  'custom-fields.keyHelp': '由字母和数字组成，以小写字母开头，例如 customerRef。之后不能更改。',
  'custom-fields.keyRule': '使用 1 到 40 个字母和数字，以小写字母开头。',
  'custom-fields.type': '类型',
  'custom-fields.types.text': '文本',
  'custom-fields.types.number': '数字',
  'custom-fields.types.date': '日期',
  'custom-fields.types.boolean': '是或否',
  'custom-fields.types.select': '列表中的一项',
  'custom-fields.options': '选项',
  'custom-fields.optionsHelp': '输入一个选项后按 Enter。最多 50 个选项。',
  'custom-fields.labelEn': '英文名称',
  'custom-fields.labelVi': '越南文名称',
  'custom-fields.labelZh': '中文名称',
  'custom-fields.required': '必填',
  'custom-fields.requiredHelp': '此字段有值之前，无法保存记录。',
  'custom-fields.position': '顺序',
  'custom-fields.positionHelp': '数字较小的字段排在前面。',
  'custom-fields.yes': '是',
  'custom-fields.no': '否',
  'custom-fields.state': '状态',
  'custom-fields.stateActive': '使用中',
  'custom-fields.stateArchived': '已归档',
  'custom-fields.empty': '没有自定义字段',
  'custom-fields.emptyHelp': '添加一个字段，让这类记录多保存一项信息。',
  'custom-fields.noEntities': '没有记录使用自定义字段',
  'custom-fields.noEntitiesHelp': '模块在 extends 中使用 customFields({ entity }) 为其记录开启自定义字段。',
  'custom-fields.formTitle': '记录的一个字段',
  'custom-fields.formHelp': '键和类型现在设定，字段创建后不能更改。',
  'custom-fields.formHelpFixed': '键和类型不能更改，因为数值已按它们保存。',
  'custom-fields.saved': '字段已保存',
  'custom-fields.archived': '字段已归档。数值仍保留在记录中。',
  'custom-fields.purging': '正在从记录中清除数值。',
  'custom-fields.leave': '有未保存的更改。要离开此页面吗？',
  'custom-fields.confirmArchive': '归档 {name}？记录保留其数值，并且不再要求填写该字段。',
  'custom-fields.confirmPurge': '从所有记录中清除 {name} 的数值，然后删除该字段？此操作无法撤销。',
  'custom-fields.control.failed': '无法读取自定义字段。',
  'custom-fields.control.none': '此记录还没有自定义字段。',
  'custom-fields.control.kept': '{key}（已归档）：{value}',
  'custom-fields.codes.module.custom-fields': '自定义字段',
  'custom-fields.codes.permission.custom-fields.manage': '管理自定义字段',
  'custom-fields.codes.permission.custom-fields.read': '查看记录的自定义字段',
};
