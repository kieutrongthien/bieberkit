/**
 * BieberKit
 *
 * @file        plugins/redirects/src/admin/messages/en.ts
 * @description Labels for the redirects admin screen in en.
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
  'redirects.title': 'Redirects',
  'redirects.source': 'Source path',
  'redirects.target': 'Destination',
  'redirects.status': 'Status',
  'redirects.save': 'Save rule',
  'redirects.clear': 'Clear form',
  'redirects.edit': 'Edit',
  'redirects.remove': 'Remove',
  'redirects.confirm': 'Remove this redirect?',
  'redirects.empty': 'No redirect rules',
  'redirects.retry': 'Try again',
  'redirects.actions': 'Actions',
  'redirects.targetRequired': 'Change the destination',
  'redirects.410': 'Page removed (410)',
  'redirects.301': 'Permanent redirect (301)',
  'redirects.302': 'Found (302)',
  'redirects.307': 'Temporary redirect (307)',
  'redirects.308': 'Permanent redirect (308)',
  'redirects.codes.module.redirects': 'Redirects',
  'redirects.codes.permission.redirects.manage': 'Manage public redirects',
  'redirects.codes.permission.redirects.read': 'Read public redirects',
  'redirects.help': 'Keep existing links working when a page moves, or tell visitors that it has been removed.',
  'redirects.new': 'New redirect',
  'redirects.emptyHelp': 'Add a redirect when a page address changes so readers can still find it.',
  'redirects.saved': 'Redirect saved',
  'redirects.removed': 'Redirect removed',
  'redirects.leave': 'You have unsaved changes. Leave this page?',
  'redirects.confirmNamed': 'Remove the redirect from {source}?',
  'redirects.destinationTitle': 'Where visitors go',
  'redirects.destinationHelp': 'Choose what should happen when someone opens the old address.',
  'redirects.sourceHelp': 'The old site path, beginning with /. It cannot be changed after creation.',
  'redirects.statusHelp':
    'Use permanent for a lasting move, temporary for a short change, or removed when there is no replacement.',
  'redirects.removedHelp': 'Visitors see a page-removed response. No destination is needed.',
  'redirects.cancel': 'Cancel',
};
