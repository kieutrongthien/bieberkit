/**
 * BieberKit
 *
 * @file        packages/admin-core/src/look.test.ts
 * @description Tests of what a part may say about how the admin looks: only what is safe to draw is taken (UI-06, UI-14, UI-33).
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
import { composeAdmin } from './compose.ts';
import { mergeLooks, readLook } from './look.ts';

const look = async () => ({ default: async () => ({}) });

describe('UI-06 UI-33 what is said about how the admin looks', () => {
  it('UI-33 takes a name, a picture, a language, a colour and a mode', () => {
    const said = {
      name: 'Acme Works',
      logo: '/brand/logo.svg',
      locale: 'vi',
      primary: '#0a7d55',
      mode: 'auto',
    };
    expect(readLook(said)).toEqual(said);
    expect(readLook({ logo: 'data:image/png;base64,iVBORw0KGgo=' })).toEqual({
      logo: 'data:image/png;base64,iVBORw0KGgo=',
    });
  });

  it('UI-14 SEC-01 leaves out what the admin would not draw, and each of the rest holds', () => {
    // The policy of the admin loads a picture of its own origin or in the address itself, and nothing else.
    for (const logo of [
      'https://cdn.example.test/logo.png',
      '//evil.example/x.png',
      'javascript:alert(1)',
      'logo.png',
      '',
    ])
      expect(readLook({ logo, name: 'Kept' })).toEqual({ name: 'Kept' });
    expect(readLook({ name: '  ', locale: 'xx', primary: 'red', mode: 'sepia' })).toEqual({});
    expect(readLook({ name: 'x'.repeat(61) })).toEqual({});
    for (const nothing of [null, undefined, 'text', 7, []]) expect(readLook(nothing)).toEqual({});
  });

  it('UI-33 takes a dark logo, a favicon and a tagline by language, and each holds to the same rules', () => {
    const said = {
      logoDark: '/brand/logo-dark.svg',
      favicon: 'data:image/png;base64,iVBORw0KGgo=',
      tagline: { en: 'Run the shop', vi: 'Quản lý cửa hàng' },
    };
    expect(readLook(said)).toEqual(said);
    expect(
      readLook({
        logoDark: 'https://cdn.example.test/x.png',
        favicon: 'javascript:alert(1)',
        tagline: { en: 'Kept', xx1: 'tag', vi: '', zh: 'x'.repeat(121), fr: 7 },
      }),
    ).toEqual({ tagline: { en: 'Kept' } });
    for (const tagline of ['text', ['x'], null, {}, { 'not a tag': 'x' }]) expect(readLook({ tagline })).toEqual({});
  });

  it('UI-35 puts the looks of the parts together, a later one over an earlier one', () => {
    expect(mergeLooks([{ name: 'One', locale: 'vi' }, { name: 'Two' }])).toEqual({ name: 'Two', locale: 'vi' });
    expect(mergeLooks([])).toEqual({});
  });

  it('UI-35 `look` is a slot of a part', () => {
    // A project without a sign in has a problem of its own, so only those of this part are asked.
    const { problems } = composeAdmin([{ name: '@acme/plugin-brand', look }]);
    expect(problems.filter((problem) => problem.plugin === '@acme/plugin-brand')).toEqual([]);
  });
});
