/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/lib/place.test.ts
 * @description Tests of the place of the library that is open, as the address holds it, and of what the list asks for there (UI-31, MED-06).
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
import { filesQuery, folderIdOf, placeOf, searchOf, trailAfterMove } from './place.ts';

const NO_FILTERS = { q: '', kind: undefined, status: undefined, visibility: undefined };

describe('UI-31 the place that is open', () => {
  it('UI-31 is every file, the files in no folder, or a folder with the ones that lead to it', () => {
    expect(placeOf(undefined)).toEqual({ kind: 'all' });
    expect(placeOf('')).toEqual({ kind: 'all' });
    expect(placeOf('unfiled')).toEqual({ kind: 'unfiled' });
    expect(placeOf('a.b')).toEqual({ kind: 'folder', trail: ['a', 'b'] });
    for (const query of [undefined, 'unfiled', 'a.b']) {
      expect(searchOf(placeOf(query))).toEqual(query === undefined ? {} : { folder: query });
    }
    expect([folderIdOf(placeOf('a.b')), folderIdOf(placeOf('unfiled')), folderIdOf(placeOf(undefined))]).toEqual([
      'b',
      undefined,
      undefined,
    ]);
  });

  it('MED-06 asks for the files of the place, with the filters and the order, and says nothing of what is not set', () => {
    expect(filesQuery(placeOf(undefined), NO_FILTERS, 'newest')).toEqual({ pageSize: 24 });
    expect(filesQuery(placeOf('unfiled'), NO_FILTERS, 'name')).toEqual({ pageSize: 24, unfiled: true, sort: 'name' });
    expect(filesQuery(placeOf('a.b'), { ...NO_FILTERS, q: 'x', kind: 'image' }, 'largest')).toEqual({
      pageSize: 24,
      folderId: 'b',
      q: 'x',
      kind: 'image',
      sort: 'largest',
    });
  });

  it('UI-31 keeps the folder that is open when it, or one that leads to it, is moved', () => {
    // Open in a > b > c, and `b` goes under x > y.
    expect(trailAfterMove(['a', 'b', 'c'], 'b', ['x', 'y'])).toEqual(['x', 'y', 'b', 'c']);
    expect(trailAfterMove(['a', 'b'], 'b', [])).toEqual(['b']);
    expect(trailAfterMove(['a', 'b'], 'other', ['x'])).toEqual(['a', 'b']);
  });
});
