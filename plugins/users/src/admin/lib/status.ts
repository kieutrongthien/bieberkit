/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/status.ts
 * @description How the state of an account is shown (UI-27, UI-40).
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

import type { StatusTone } from '@bieberkit/admin-antd';
import type { PersonStatus } from './people.ts';

export const STATUS_TONES: Readonly<Record<PersonStatus, StatusTone>> = {
  active: 'success',
  invited: 'info',
  disabled: 'warning',
};
