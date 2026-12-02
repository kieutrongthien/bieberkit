/**
 * BieberKit
 *
 * @file        templates/blank/template.ts
 * @description Defines the base plugins of the blank starter (§12).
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

import type { Template } from '../../packages/create/src/scaffold/templates.ts';

export const blank: Template = {
  name: 'blank',
  description: 'The shared base of every management app.',
  plugins: [
    '@bieberkit/plugin-users',
    '@bieberkit/plugin-roles',
    '@bieberkit/plugin-settings',
    '@bieberkit/plugin-audit-log',
    '@bieberkit/plugin-notifications',
    '@bieberkit/plugin-media',
  ],
  seeds: 'the administrator account (USERS_ADMIN_EMAIL and USERS_ADMIN_PASSWORD) and the base roles admin and staff',
};
