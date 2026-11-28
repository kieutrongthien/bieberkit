/**
 * BieberKit
 *
 * @file        packages/transfer/src/messages/en.ts
 * @description The sentences in English of what is wrong with a row of an import (IO-02, UI-40).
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
export const en: Readonly<Record<string, string>> = {
  'rule.required': 'This value is required.',
  'rule.additionalProperties': 'This field is not part of this data.',
  'rule.type': 'This value is not of the right kind.',
  'rule.minLength': 'Write at least {limit} characters.',
  'rule.maxLength': 'Write at most {limit} characters.',
  'rule.minimum': 'Write a number of at least {limit}.',
  'rule.maximum': 'Write a number of at most {limit}.',
  'rule.enum': 'Write one of these values: {allowedValues}.',
  'rule.const': 'Write {allowedValue}.',
  'rule.minProperties': 'There is nothing to change.',
  'rule.anyOf': 'This value is not written in the right form.',
  'rule.format': 'This value is not written in the right form.',
  'rule.pattern': 'This value is not written in the right form.',
  'rule.uniqueItems': 'A value is there twice.',
  'rule.minItems': 'Write at least {limit} values.',
  'rule.maxItems': 'Write at most {limit} values.',
  'rule.email': 'Write an email address, such as name@example.com.',
  'rule.date': 'Write a date as YYYY-MM-DD, such as 2026-03-09.',
  'rule.dateTime': 'Write a date and time with its offset, such as 2026-03-09T08:30:00+07:00.',
  'rule.uuid': 'Write the id of a record.',
  'rule.decimal': 'Write a number with at most {whole} digits before the point and {scale} after it.',
  'rule.money': 'Write money as 12.50 EUR.',
  'rule.json': 'Write the value as JSON.',
  'rule.file': 'Use a file that was uploaded and that you may use.',
  'rule.accept': 'This field does not take this type of file.',
  'cell.integer': 'Write a whole number with digits only, such as 42.',
  'cell.decimal': 'Write a number with a point, such as 1234.50.',
  'cell.boolean': 'Write true or false, yes or no, 1 or 0.',
  TRANSFER_DUPLICATE_KEY: 'An earlier row of the file has the same value.',
  'conflict.unique': 'A record with the same value already exists.',
  'conflict.reference': 'The record refers to something that does not exist, or that is still in use.',
  HTTP_CONFLICT: 'This does not fit with data that is there.',
  HTTP_VALIDATION_FAILED: 'This row is not valid.',
  HTTP_FORBIDDEN: 'You may not do this.',
  AUTHZ_DENIED: 'You may not do this.',
  AUTHZ_FIELD_FORBIDDEN: 'You may not use these fields.',
  AUTH_MFA_REQUIRED: 'A second factor is needed for this.',
  DATA_RECORD_NOT_FOUND: 'The record does not exist.',
  DATA_REFERENCE_NOT_VISIBLE: 'The record that is referred to ({entity}) does not exist, or you may not see it.',
  DATA_VERSION_STALE: 'The record was changed by someone else while the row was written. Import it again.',
  DATA_TENANT_MISMATCH: 'The row names another tenant than yours.',
  DATA_TENANT_IMMUTABLE: 'The tenant of a record cannot change.',
  DATA_TENANT_REQUIRED: 'Choose a tenant to import into.',
  DATA_UUID_INVALID: 'Write the id of a record.',
  DATA_INPUT_INVALID: 'This value cannot be written.',
};
