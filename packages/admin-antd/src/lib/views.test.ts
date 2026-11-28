/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/views.test.ts
 * @description Tests of the saved views of a table: filters and a sort under a name, kept by the browser (UI-40).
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
import { keepViews, viewsOf, withoutView, withView } from './views.ts';

const memory = (): {
  values: Map<string, string>;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
} => {
  const values = new Map<string, string>();
  return { values, getItem: (key) => values.get(key) ?? null, setItem: (key, value) => void values.set(key, value) };
};
const refuse = (): never => {
  throw new Error('The browser keeps nothing.');
};

describe('UI-40 the saved views of a table', () => {
  const invited = { name: 'Invited', filters: { status: 'invited' }, sort: 'name' };

  it('UI-40 are kept and read back, and one of the same name takes the place of the one before', () => {
    const storage = memory();
    keepViews(storage, 'k', withView([], invited));
    expect(viewsOf(storage, 'k')).toEqual([invited]);
    const changed = { ...invited, sort: '-name' };
    expect(withView([invited, { name: 'All', filters: {} }], changed)).toEqual([changed, { name: 'All', filters: {} }]);
    expect(withoutView([invited], 'Invited')).toEqual([]);
  });

  it('UI-40 a text that is no list of views, an entry that is no view and a storage that refuses give none', () => {
    const storage = memory();
    for (const text of ['{', '{}', '3']) {
      storage.values.set('k', text);
      expect(viewsOf(storage, 'k')).toEqual([]);
    }
    storage.values.set(
      'k',
      JSON.stringify([invited, { name: 4, filters: {} }, { name: 'x', filters: { a: 1 } }, null]),
    );
    expect(viewsOf(storage, 'k')).toEqual([invited]);
    expect(viewsOf({ getItem: refuse }, 'k')).toEqual([]);
    expect(() => keepViews({ setItem: refuse }, 'k', [invited])).not.toThrow();
  });
});
