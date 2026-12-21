/**
 * BieberKit
 *
 * @file        packages/create/src/kit/style.test.ts
 * @description Tests of the styles of the terminal: colour only when asked for, and the same words without it.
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
import { createStyle } from './style.ts';

describe('section 5.3 the terminal styles', () => {
  it('5.3 a style that is off gives back the text it was given, so a pipe and a CI log hold no escape codes', () => {
    const style = createStyle(false);
    expect([
      style.bold('a'),
      style.dim('b'),
      style.red('c'),
      style.green('d'),
      style.yellow('e'),
      style.cyan('f'),
    ]).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    expect(style.enabled).toBe(false);
  });

  it('5.3 a style that is on wraps the text in a code and the reset of that code, and nothing else', () => {
    const style = createStyle(true);
    const escape = String.fromCharCode(27);
    expect(style.red('x')).toBe(`${escape}[31mx${escape}[39m`);
    expect(style.bold('x')).toBe(`${escape}[1mx${escape}[22m`);
    expect(style.dim('x')).toBe(`${escape}[2mx${escape}[22m`);
    expect(style.enabled).toBe(true);
  });

  it('5.3 an empty text stays empty, and the width of a styled text is that of the plain one', () => {
    const style = createStyle(true);
    expect(style.cyan('')).toBe('');
    expect(style.plain(style.green('ok'))).toBe('ok');
    expect(style.plain(style.bold(style.red('boom')))).toBe('boom');
  });
});
