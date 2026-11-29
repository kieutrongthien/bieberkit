/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/lib/drag.test.ts
 * @description Tests of what is dragged over the library: files of the library, one of its folders, or files of the computer (UI-31).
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
import { carry, dragged, droppable, kindOfDrag } from './drag.ts';

/** The part of a `DataTransfer` that a drag uses. A browser gives the types while the pointer is over, and the data at the drop. */
function transfer(types: Record<string, string> = {}) {
  const held = new Map(Object.entries(types));
  return {
    get types(): string[] {
      return [...held.keys()];
    },
    getData: (type: string): string => held.get(type) ?? '',
    setData: (type: string, value: string): void => void held.set(type, value),
  };
}

describe('UI-31 what is dragged over the library', () => {
  it('UI-31 carries the files of the library, or one folder, and says which while the pointer is over', () => {
    const files = transfer();
    carry(files, { files: ['f1', 'f2'] });
    expect([kindOfDrag(files.types), dragged(files)]).toEqual(['files', { files: ['f1', 'f2'] }]);
    const folder = transfer();
    carry(folder, { folder: 'd1' });
    expect([kindOfDrag(folder.types), dragged(folder)]).toEqual(['folder', { folder: 'd1' }]);
    expect(kindOfDrag(['Files'])).toBe('upload');
    expect([kindOfDrag(['text/plain']), dragged(transfer({ 'text/plain': 'x' }))]).toEqual([undefined, undefined]);
    expect(dragged(transfer({ 'application/x-bk-media-files': 'not json' }))).toBeUndefined();
  });

  it('UI-31 lets a folder go nowhere inside itself', () => {
    const path = ['a', 'b', 'c'];
    expect(droppable({ folder: 'b' }, path)).toBe(false);
    expect(droppable({ folder: 'c' }, path)).toBe(false);
    expect(droppable({ folder: 'z' }, path)).toBe(true);
    expect(droppable({ folder: 'b' }, [])).toBe(true);
    expect(droppable({ files: ['f1'] }, path)).toBe(true);
  });
});
