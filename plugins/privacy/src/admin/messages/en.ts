/**
 * BieberKit
 *
 * @file        plugins/privacy/src/admin/messages/en.ts
 * @description The English texts of the privacy requests screen (UI-05).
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
  'privacy.title': 'Privacy requests',
  'privacy.help':
    'What people asked about their personal data: to see it, to correct it or to delete it. Each request has a due date.',
  'privacy.new': 'New request',
  'privacy.cancel': 'Cancel',
  'privacy.saved': 'Request made',
  'privacy.moved': 'Request updated',
  'privacy.empty': 'No requests',
  'privacy.emptyHelp': 'A request appears here when someone asks about their data and an officer writes it down.',
  'privacy.subject': 'Person',
  'privacy.subjectHelp': 'The value that finds the person in the data, usually their email address.',
  'privacy.kind': 'Request',
  'privacy.kindHelp':
    'Access writes a file with the data of the person. Deletion anonymizes it when you complete the request. Correction is only recorded.',
  'privacy.kind.access': 'See their data',
  'privacy.kind.correction': 'Correct their data',
  'privacy.kind.deletion': 'Delete their data',
  'privacy.status': 'Status',
  'privacy.status.open': 'Open',
  'privacy.status.in_progress': 'In progress',
  'privacy.status.completed': 'Completed',
  'privacy.status.rejected': 'Rejected',
  'privacy.due': 'Due',
  'privacy.overdue': 'Overdue',
  'privacy.details': 'Details',
  'privacy.start': 'Start',
  'privacy.complete': 'Complete',
  'privacy.reject': 'Reject',
  'privacy.confirm.start': 'Start the request of {name}?',
  'privacy.confirm.complete': 'Complete the request of {name}?',
  'privacy.confirmDeletion':
    'Complete the request of {name}? Their personal data is anonymized at once and this cannot be undone. The audit log stays.',
  'privacy.rejectTitle': 'Reject the request',
  'privacy.note': 'Reason',
  'privacy.noteHelp': 'Say why, so the person and a later reader can understand.',
  'privacy.file': 'File',
  'privacy.download': 'Download',
  'privacy.unmatched': 'Left out: personal data with no field that names a person',
  'privacy.unreadable': 'Left out: you may not read them',
  'privacy.held': 'Spared by a legal hold',
  'privacy.codes.module.privacy': 'Privacy',
  'privacy.codes.permission.privacy.requests.manage': 'Make and move privacy requests',
  'privacy.codes.permission.privacy.requests.read': 'Read privacy requests',
};
