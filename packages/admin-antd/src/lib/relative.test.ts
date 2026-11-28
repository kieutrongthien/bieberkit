/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/relative.test.ts
 * @description Tests of the words for how long ago something was (UI-39).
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
import { relativeOf } from './relative.ts';

const NOW = Date.parse('2026-11-28T12:00:00.000Z');
const ago = (seconds: number, locale = 'en'): string =>
  relativeOf(new Date(NOW - seconds * 1000).toISOString(), NOW, locale);

describe('UI-40 how long ago', () => {
  it('UI-40 is now, then minutes, hours, days, months and years', () => {
    expect(ago(10)).toBe('now');
    expect(ago(5 * 60)).toBe('5 minutes ago');
    expect(ago(3 * 3600)).toBe('3 hours ago');
    expect(ago(86_400)).toBe('yesterday');
    expect(ago(9 * 86_400)).toBe('9 days ago');
    expect(ago(65 * 86_400)).toBe('2 months ago');
    expect(ago(800 * 86_400)).toBe('2 years ago');
  });

  it('UI-40 is in the language of the person, and a time that is ahead says so', () => {
    expect(ago(5 * 60, 'vi')).toBe('5 phút trước');
    expect(ago(-2 * 3600)).toBe('in 2 hours');
  });

  it('UI-40 a text that is no time is shown as it is', () => {
    expect(relativeOf('soon', NOW, 'en')).toBe('soon');
  });
});
