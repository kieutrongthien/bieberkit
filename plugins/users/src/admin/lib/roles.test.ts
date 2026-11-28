/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/roles.test.ts
 * @description Tests of what giving a role to many people did, person by person (UI-27, ROL-05).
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
import { assignmentOutcome } from './roles.ts';

const WHY = { escalation: 'Beyond your own permissions.', missing: 'No such person.', other: 'Refused.' };

describe('UI-27 giving a role to many people', () => {
  it('ROL-05 counts those who have the role now, and names each of the others with why', () => {
    const people = [
      { id: 'a', name: 'Anna' },
      { id: 'b', name: 'Bao' },
      { id: 'c', name: 'Chi' },
      { id: 'd', name: 'Dung' },
    ];
    const outcome = assignmentOutcome(
      people,
      [
        { userId: 'a', result: 'assigned' },
        { userId: 'b', result: 'unchanged' },
        { userId: 'c', result: 'refused', code: 'ROLES_ESCALATION' },
        { userId: 'd', result: 'not_found' },
      ],
      WHY,
    );
    expect(outcome).toEqual({
      done: 2,
      failed: [
        { name: 'Chi', message: 'Beyond your own permissions.' },
        { name: 'Dung', message: 'No such person.' },
      ],
    });
  });

  it('ROL-05 a person that the answer does not name was not done', () => {
    expect(assignmentOutcome([{ id: 'a', name: 'Anna' }], [], WHY)).toEqual({
      done: 0,
      failed: [{ name: 'Anna', message: 'Refused.' }],
    });
  });
});
