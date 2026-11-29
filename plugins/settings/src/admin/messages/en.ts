/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/messages/en.ts
 * @description The English texts of the settings screen (UI-05).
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

export const en = {
  'settings.nav': 'Settings',
  'settings.loadError': 'The settings could not be loaded',
  'settings.none': 'No plugin declares a setting.',
  'settings.group.general': 'General',
  'settings.group.security': 'Security',
  'settings.group.appearance': 'Appearance',
  'settings.group.appearance.help': 'The name, the logo, the color and the language that people see.',
  'settings.group.media': 'Files',
  'settings.group.media.help': 'What may be uploaded to the library, and how it is kept.',
  'settings.group.users': 'People',
  'settings.group.users.help': 'Invitations.',
  'settings.group.notifications': 'Notifications',
  'settings.group.notifications.help': 'How long they are kept, and whether they may go by email.',
  'settings.group.audit-log': 'Audit log',
  'settings.group.audit-log.help': 'Exports of the record of what was done.',
  'settings.group.transfer': 'Import and export',
  'settings.group.transfer.help': 'Limits of the files of data.',
  'settings.codes.value.project': 'As the project says',
  'settings.codes.value.light': 'Light',
  'settings.codes.value.dark': 'Dark',
  'settings.codes.value.system': 'As the device',
  'settings.codes.value.webp': 'WebP',
  'settings.codes.value.avif': 'AVIF',
  'settings.scope.global': 'Whole system',
  'settings.scope.tenant': 'Per tenant',
  'settings.changed': 'Changed',
  'settings.saved': 'Saved',
  'settings.reset': 'Reset',
  'settings.reset.named': 'Reset {name}',
  'settings.reset.done': 'Back to the default',
  'settings.secret.stored': 'A value is stored. Type to replace it.',
  'settings.secret.none': 'No value stored',
  'settings.onePerLine': 'One entry on each line.',
  'settings.badJson': 'This is not valid JSON.',
  'settings.export': 'Export',
  'settings.import': 'Import',
  'settings.import.title': 'Import settings',
  'settings.import.help': 'Choose a file that was exported. You see what would change before anything is saved.',
  'settings.import.unreadable': 'This file is not an export of settings.',
  'settings.import.refused': 'Nothing is imported while an entry is invalid.',
  'settings.import.report': 'What would change',
  'settings.import.nothing': 'The file has no settings.',
  'settings.import.setting': 'Setting',
  'settings.import.change': 'Result',
  'settings.import.why': 'Reason',
  'settings.import.result.created': 'added',
  'settings.import.result.updated': 'changed',
  'settings.import.result.unchanged': 'no change',
  'settings.import.result.skipped': 'skipped',
  'settings.import.result.invalid': 'invalid',
  'settings.import.apply': 'Apply',
  'settings.import.done': 'The settings were imported',
  'settings.description': 'How the application behaves. A change takes effect when you save it.',
  'settings.group.general.help': 'What names the application, and what applies to everybody.',
  'settings.group.security.help': 'How people sign in, and how long they stay signed in.',
  'settings.retry': 'Try again',
  'settings.notSaved': '{count} settings were not saved. The reason is over each of them.',
  'settings.reset.ask': 'Reset {name}?',
  'settings.reset.text': 'The value that was saved is removed, and the default applies.',
  'settings.import.drop': 'Drop an exported file here, or choose one',
  'settings.import.choose': 'Choose a file',
  'settings.codes.value.en': 'English',
  'settings.codes.value.vi': 'Tiếng Việt',
  'settings.codes.value.zh': '中文',
  'settings.codes.module.settings': 'Settings',
  'settings.codes.permission.settings.read': 'View settings',
  'settings.codes.permission.settings.manage': 'Change settings',
  'settings.codes.audit.settings.setting.updated': 'changed a setting',
  'settings.codes.audit.settings.setting.reset': 'reset a setting to its default',
  'settings.codes.entity.settings.Setting': 'Setting',
} as const;

export type MessageKey = keyof typeof en;
