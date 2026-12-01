/**
 * BieberKit
 *
 * @file        plugins/redirects/src/admin/messages/en.ts
 * @description Declares the redirects plugin and its consent endpoints.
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
  'redirects.codes.permission.redirects.manage': 'Manage public redirects',
  'redirects.codes.permission.redirects.read': 'Read public redirects',
};
