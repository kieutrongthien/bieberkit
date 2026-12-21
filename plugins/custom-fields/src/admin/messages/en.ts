/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/admin/messages/en.ts
 * @description English texts of the custom-fields admin: the reference of the other languages (UI-05).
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

export const en: Texts = {
  'custom-fields.title': 'Custom fields',
  'custom-fields.help':
    'Add fields to a kind of record without code. The values are saved with the record and checked every time it is saved.',
  'custom-fields.entity': 'Kind of record',
  'custom-fields.new': 'New field',
  'custom-fields.edit': 'Edit',
  'custom-fields.archive': 'Archive',
  'custom-fields.purge': 'Remove the values',
  'custom-fields.cancel': 'Cancel',
  'custom-fields.name': 'Name',
  'custom-fields.key': 'Key',
  'custom-fields.keyHelp':
    'Letters and digits, starting with a lower case letter, such as customerRef. It cannot change later.',
  'custom-fields.keyRule': 'Use 1 to 40 letters and digits, starting with a lower case letter.',
  'custom-fields.type': 'Type',
  'custom-fields.types.text': 'Text',
  'custom-fields.types.number': 'Number',
  'custom-fields.types.date': 'Date',
  'custom-fields.types.boolean': 'Yes or no',
  'custom-fields.types.select': 'One of a list',
  'custom-fields.options': 'Choices',
  'custom-fields.optionsHelp': 'Type a choice and press Enter. Up to 50 choices.',
  'custom-fields.labelEn': 'Name in English',
  'custom-fields.labelVi': 'Name in Vietnamese',
  'custom-fields.labelZh': 'Name in Chinese',
  'custom-fields.required': 'Needed',
  'custom-fields.requiredHelp': 'A record cannot be saved with these fields until this one has a value.',
  'custom-fields.position': 'Order',
  'custom-fields.positionHelp': 'Fields with a smaller number come first.',
  'custom-fields.yes': 'Yes',
  'custom-fields.no': 'No',
  'custom-fields.state': 'State',
  'custom-fields.stateActive': 'In use',
  'custom-fields.stateArchived': 'Archived',
  'custom-fields.empty': 'No custom fields',
  'custom-fields.emptyHelp': 'Add a field to give this kind of record one more thing to keep.',
  'custom-fields.noEntities': 'No record has custom fields',
  'custom-fields.noEntitiesHelp':
    'A module turns custom fields on for its record with customFields({ entity }) under extends.',
  'custom-fields.formTitle': 'A field of the record',
  'custom-fields.formHelp': 'The key and the type are set now and cannot change after the field is made.',
  'custom-fields.formHelpFixed': 'The key and the type cannot change: values were saved under them.',
  'custom-fields.saved': 'Field saved',
  'custom-fields.archived': 'Field archived. The values stay with the records.',
  'custom-fields.purging': 'The values are being removed from the records.',
  'custom-fields.leave': 'You have unsaved changes. Leave this page?',
  'custom-fields.confirmArchive': 'Archive {name}? Records keep its values and the field is no longer asked for.',
  'custom-fields.confirmPurge':
    'Remove the values of {name} from every record, and then the field? This cannot be undone.',
  'custom-fields.control.failed': 'The custom fields could not be read.',
  'custom-fields.control.none': 'This record has no custom fields yet.',
  'custom-fields.control.kept': '{key} (archived): {value}',
  'custom-fields.codes.module.custom-fields': 'Custom fields',
  'custom-fields.codes.permission.custom-fields.manage': 'Manage custom fields',
  'custom-fields.codes.permission.custom-fields.read': 'Read the custom fields of a record',
};
