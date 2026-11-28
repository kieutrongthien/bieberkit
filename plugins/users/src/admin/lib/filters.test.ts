/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/filters.test.ts
 * @description Tests of the filter of the people by when they were added (UI-27).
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
import { sinceOf } from './filters.ts';

const NOW = Date.parse('2026-11-28T15:45:12.000Z');

describe('UI-27 the people who were added lately', () => {
  it('UI-27 counts whole days, from the start of the first one', () => {
    expect(sinceOf('7', NOW)).toBe('2026-11-21T00:00:00.000Z');
    expect(sinceOf('90', NOW)).toBe('2026-08-30T00:00:00.000Z');
  });

  it('UI-27 no choice, and a word that is no number of days, filter nothing', () => {
    expect(sinceOf(undefined, NOW)).toBeUndefined();
    for (const word of ['', 'x', '-1', '1.5', '0']) expect(sinceOf(word, NOW)).toBeUndefined();
  });
});
