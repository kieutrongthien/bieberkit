/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/appearance.test.ts
 * @description Tests of the appearance that a person chooses and the browser keeps (UI-06).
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

import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveAppearance, savedAppearance } from './appearance.ts';

const storing = (values: Map<string, string>): unknown => ({
  localStorage: {
    getItem: (key: string): string | null => values.get(key) ?? null,
    setItem: (key: string, value: string): void => void values.set(key, value),
  },
});

const refuse = (): never => {
  throw new Error('The browser keeps nothing.');
};

afterEach(() => vi.unstubAllGlobals());

describe('UI-06 the appearance of a person', () => {
  it('UI-06 is kept under bk-admin-appearance and read back', () => {
    const values = new Map<string, string>();
    vi.stubGlobal('window', storing(values));
    expect(savedAppearance()).toBeUndefined();
    saveAppearance('dark');
    expect(values.get('bk-admin-appearance')).toBe('dark');
    expect(savedAppearance()).toBe('dark');
  });

  it('UI-06 a stored word that is no choice is no choice', () => {
    vi.stubGlobal('window', storing(new Map([['bk-admin-appearance', 'sepia']])));
    expect(savedAppearance()).toBeUndefined();
  });

  it('UI-06 a browser that refuses storage opens the admin and forgets the choice', () => {
    vi.stubGlobal('window', { localStorage: { getItem: refuse, setItem: refuse } });
    expect(savedAppearance()).toBeUndefined();
    expect(() => saveAppearance('light')).not.toThrow();
  });
});
