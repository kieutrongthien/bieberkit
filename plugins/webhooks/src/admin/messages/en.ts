/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/admin/messages/en.ts
 * @description English texts of the webhooks screens.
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
  'webhooks.title': 'Webhooks',
  'webhooks.help':
    'Send the events of this workspace to other systems as they happen, signed so that the receiver can trust them.',
  'webhooks.new': 'New endpoint',
  'webhooks.edit': 'Edit',
  'webhooks.remove': 'Delete',
  'webhooks.rotate': 'Change the secret',
  'webhooks.enable': 'Turn on',
  'webhooks.disable': 'Turn off',
  'webhooks.name': 'Name',
  'webhooks.url': 'URL',
  'webhooks.events': 'Events',
  'webhooks.enabled': 'Status',
  'webhooks.on': 'On',
  'webhooks.off': 'Off',
  'webhooks.empty': 'No endpoints',
  'webhooks.emptyHelp': 'Add an endpoint to start sending events to another system.',
  'webhooks.saved': 'Endpoint saved',
  'webhooks.removed': 'Endpoint deleted',
  'webhooks.leave': 'You have unsaved changes. Leave this page?',
  'webhooks.cancel': 'Cancel',
  'webhooks.confirmRemove': 'Delete the endpoint {name}? Its log stays.',
  'webhooks.confirmRotate': 'Change the secret of {name}? The old secret stops working at once.',
  'webhooks.formTitle': 'Where to send events',
  'webhooks.formHelp': 'Each event that matches is sent to the URL as a signed POST of JSON.',
  'webhooks.urlHelp': 'An https address. The receiver must answer 200 to 299 within a few seconds.',
  'webhooks.eventsHelp':
    'Type a name and press Enter: * for every event, crm.deal.won for one, crm.deal.* for a group.',
  'webhooks.secretTitle': 'Signing secret',
  'webhooks.secretHelp':
    'Copy this secret now and keep it safe. It is not shown again. The receiver uses it to check the signature.',
  'webhooks.secretDone': 'I have copied it',
  'webhooks.logTitle': 'Deliveries',
  'webhooks.logHelp': 'Every attempt to send an event, newest first.',
  'webhooks.allEndpoints': 'All endpoints',
  'webhooks.logEmpty': 'No deliveries yet',
  'webhooks.logEmptyHelp': 'An attempt appears here when an event reaches an endpoint.',
  'webhooks.loadMore': 'Load more',
  'webhooks.event': 'Event',
  'webhooks.endpoint': 'Endpoint',
  'webhooks.attempt': 'Attempt',
  'webhooks.status': 'Result',
  'webhooks.status.success': 'Delivered',
  'webhooks.status.failed': 'Failed, will retry',
  'webhooks.status.dead': 'Gave up',
  'webhooks.code': 'HTTP status',
  'webhooks.duration': 'Time',
  'webhooks.error': 'Error',
  'webhooks.time': 'When',
  'webhooks.codes.module.webhooks': 'Webhooks',
  'webhooks.codes.permission.webhooks.manage': 'Manage webhook endpoints',
  'webhooks.codes.permission.webhooks.read': 'Read webhook endpoints and deliveries',
};
