/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/permissions.test.ts
 * @description Tests of the permissions of a person by area (UI-27).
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

import { describe, expect, it } from 'vitest';
import { byArea } from './permissions.ts';

const entry = (permission: string): { permission: string; roles: string[] } => ({ permission, roles: ['admin'] });

describe('UI-27 the permissions of a person by area', () => {
  it('UI-27 puts each in the area of the module in its name, in the order of the API', () => {
    expect(byArea([entry('users.read'), entry('media.read'), entry('users.manage')])).toEqual([
      ['users', [entry('users.read'), entry('users.manage')]],
      ['media', [entry('media.read')]],
    ]);
    expect(byArea([])).toEqual([]);
  });
});
