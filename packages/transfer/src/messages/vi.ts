/**
 * BieberKit
 *
 * @file        packages/transfer/src/messages/vi.ts
 * @description The sentences in Vietnamese of what is wrong with a row of an import (IO-02, UI-40).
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
export const vi: Readonly<Record<string, string>> = {
  'rule.required': 'Cần có giá trị này.',
  'rule.additionalProperties': 'Trường này không thuộc dữ liệu này.',
  'rule.type': 'Giá trị này không đúng loại.',
  'rule.minLength': 'Viết ít nhất {limit} ký tự.',
  'rule.maxLength': 'Viết tối đa {limit} ký tự.',
  'rule.minimum': 'Viết một số không nhỏ hơn {limit}.',
  'rule.maximum': 'Viết một số không lớn hơn {limit}.',
  'rule.enum': 'Viết một trong các giá trị: {allowedValues}.',
  'rule.const': 'Viết {allowedValue}.',
  'rule.minProperties': 'Không có gì để thay đổi.',
  'rule.anyOf': 'Giá trị này chưa viết đúng dạng.',
  'rule.format': 'Giá trị này chưa viết đúng dạng.',
  'rule.pattern': 'Giá trị này chưa viết đúng dạng.',
  'rule.uniqueItems': 'Có giá trị bị lặp lại.',
  'rule.minItems': 'Viết ít nhất {limit} giá trị.',
  'rule.maxItems': 'Viết tối đa {limit} giá trị.',
  'rule.email': 'Viết một địa chỉ email, ví dụ ten@example.com.',
  'rule.date': 'Viết ngày theo dạng YYYY-MM-DD, ví dụ 2026-03-09.',
  'rule.dateTime': 'Viết ngày giờ kèm múi giờ, ví dụ 2026-03-09T08:30:00+07:00.',
  'rule.uuid': 'Viết id của một bản ghi.',
  'rule.decimal': 'Viết một số có tối đa {whole} chữ số trước dấu chấm và {scale} chữ số sau.',
  'rule.money': 'Viết số tiền theo dạng 12.50 EUR.',
  'rule.json': 'Viết giá trị dưới dạng JSON.',
  'rule.file': 'Dùng một tệp đã tải lên và bạn được dùng.',
  'rule.accept': 'Trường này không nhận loại tệp này.',
  'cell.integer': 'Viết số nguyên chỉ gồm chữ số, ví dụ 42.',
  'cell.decimal': 'Viết số với dấu chấm thập phân, ví dụ 1234.50.',
  'cell.boolean': 'Viết true hoặc false, yes hoặc no, 1 hoặc 0.',
  TRANSFER_DUPLICATE_KEY: 'Một dòng trước đó trong tệp có cùng giá trị.',
  'conflict.unique': 'Đã có bản ghi mang giá trị này.',
  'conflict.reference': 'Bản ghi trỏ tới thứ không tồn tại, hoặc đang được dùng ở nơi khác.',
  HTTP_CONFLICT: 'Dữ liệu này xung đột với dữ liệu đã có.',
  HTTP_VALIDATION_FAILED: 'Dòng này không hợp lệ.',
  HTTP_FORBIDDEN: 'Bạn không được phép làm việc này.',
  AUTHZ_DENIED: 'Bạn không được phép làm việc này.',
  AUTHZ_FIELD_FORBIDDEN: 'Bạn không được dùng các trường này.',
  AUTH_MFA_REQUIRED: 'Việc này cần xác thực hai lớp.',
  DATA_RECORD_NOT_FOUND: 'Bản ghi không tồn tại.',
  DATA_REFERENCE_NOT_VISIBLE: 'Bản ghi được tham chiếu ({entity}) không có, hoặc bạn không được xem.',
  DATA_VERSION_STALE: 'Bản ghi bị người khác sửa trong lúc ghi dòng này. Hãy nhập lại dòng.',
  DATA_TENANT_MISMATCH: 'Dòng này ghi một tenant khác với tenant của bạn.',
  DATA_TENANT_IMMUTABLE: 'Không đổi được tenant của một bản ghi.',
  DATA_TENANT_REQUIRED: 'Hãy chọn tenant để nhập vào.',
  DATA_UUID_INVALID: 'Viết id của một bản ghi.',
  DATA_INPUT_INVALID: 'Không ghi được giá trị này.',
};
