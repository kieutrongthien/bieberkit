/**
 * BieberKit
 *
 * @file        plugins/menus/src/admin/messages/en.ts
 * @description Defines en messages for the menus admin screen.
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
  'menus.title': 'Main menu',
  'menus.locale': 'Content language',
  'menus.load': 'Load menu',
  'menus.label': 'Link label',
  'menus.href': 'Site path',
  'menus.add': 'Add link',
  'menus.remove': 'Remove',
  'menus.up': 'Move up',
  'menus.down': 'Move down',
  'menus.save': 'Save menu',
  'menus.saved': 'Menu saved',
  'menus.empty': 'No links in this menu',
  'menus.retry': 'Try again',
  'menus.codes.module.menus': 'Menus',
  'menus.codes.permission.menus.manage': 'Manage public menus',
  'menus.codes.permission.menus.read': 'Read public menus',
  'menus.description': 'Arrange the links visitors use to find their way around your site.',
  'menus.localeHelp': 'Each content language has its own menu. Save your changes before switching.',
  'menus.localeInvalid': 'Enter a language tag such as en or vi.',
  'menus.links': 'Menu links',
  'menus.linksHelp': 'Links appear in this order. Use short labels that tell visitors where they lead.',
  'menus.emptyHelp': 'Add a link to help visitors explore your site.',
  'menus.item': 'Link {number}',
  'menus.pathHelp': 'Use a site path starting with /, or a secure https:// address.',
  'menus.upNamed': 'Move up: {name}',
  'menus.downNamed': 'Move down: {name}',
  'menus.removeNamed': 'Remove: {name}',
};
