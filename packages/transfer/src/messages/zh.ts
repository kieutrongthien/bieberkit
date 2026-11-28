/**
 * BieberKit
 *
 * @file        packages/transfer/src/messages/zh.ts
 * @description The sentences in Chinese of what is wrong with a row of an import (IO-02, UI-40).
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

/** By the rule of the schema (`rule.*`), the kind of a cell (`cell.*`) or the code of the error. A `{value}` is filled in. */
export const zh: Readonly<Record<string, string>> = {
  'rule.required': '此值为必填项。',
  'rule.additionalProperties': '此字段不属于这类数据。',
  'rule.type': '此值的类型不对。',
  'rule.minLength': '至少填写 {limit} 个字符。',
  'rule.maxLength': '最多填写 {limit} 个字符。',
  'rule.minimum': '请填写不小于 {limit} 的数字。',
  'rule.maximum': '请填写不大于 {limit} 的数字。',
  'rule.enum': '请填写以下值之一：{allowedValues}。',
  'rule.const': '请填写 {allowedValue}。',
  'rule.minProperties': '没有可更改的内容。',
  'rule.anyOf': '此值的格式不正确。',
  'rule.format': '此值的格式不正确。',
  'rule.pattern': '此值的格式不正确。',
  'rule.uniqueItems': '有重复的值。',
  'rule.minItems': '至少填写 {limit} 个值。',
  'rule.maxItems': '最多填写 {limit} 个值。',
  'rule.email': '请填写邮箱地址，例如 name@example.com。',
  'rule.date': '请按 YYYY-MM-DD 填写日期，例如 2026-03-09。',
  'rule.dateTime': '请填写带时区的日期时间，例如 2026-03-09T08:30:00+07:00。',
  'rule.uuid': '请填写记录的 id。',
  'rule.decimal': '请填写小数点前最多 {whole} 位、小数点后最多 {scale} 位的数字。',
  'rule.money': '请按 12.50 EUR 的格式填写金额。',
  'rule.json': '请将此值写成 JSON。',
  'rule.file': '请使用已上传且你可以使用的文件。',
  'rule.accept': '此字段不接受这种类型的文件。',
  'cell.integer': '请只用数字填写整数，例如 42。',
  'cell.decimal': '请用小数点填写数字，例如 1234.50。',
  'cell.boolean': '请填写 true 或 false、yes 或 no、1 或 0。',
  TRANSFER_DUPLICATE_KEY: '文件中前面的某一行已有相同的值。',
  'conflict.unique': '已存在具有相同值的记录。',
  'conflict.reference': '该记录引用了不存在的内容，或仍在被使用。',
  HTTP_CONFLICT: '此数据与现有数据冲突。',
  HTTP_VALIDATION_FAILED: '此行无效。',
  HTTP_FORBIDDEN: '你无权执行此操作。',
  AUTHZ_DENIED: '你无权执行此操作。',
  AUTHZ_FIELD_FORBIDDEN: '你无权使用这些字段。',
  AUTH_MFA_REQUIRED: '此操作需要两步验证。',
  DATA_RECORD_NOT_FOUND: '记录不存在。',
  DATA_REFERENCE_NOT_VISIBLE: '引用的记录（{entity}）不存在，或你无权查看。',
  DATA_VERSION_STALE: '写入此行时记录已被他人更改。请重新导入。',
  DATA_TENANT_MISMATCH: '此行指定的租户与你的租户不同。',
  DATA_TENANT_IMMUTABLE: '记录所属的租户无法更改。',
  DATA_TENANT_REQUIRED: '请选择要导入到的租户。',
  DATA_UUID_INVALID: '请填写记录的 id。',
  DATA_INPUT_INVALID: '无法写入此值。',
};
