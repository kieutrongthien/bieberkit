/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/lib/autosave.test.ts
 * @description The rule of the automatic save of the editor of a publication: when it runs, when it waits, and how the choice is kept.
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
import { AUTOSAVE_DELAY_MS, autosaveKey, autosaveOn, shouldAutosave, storeAutosave } from './autosave.ts';

const ready = { enabled: true, canSave: true, valid: true, dirty: true, titled: true, busy: false, failed: false };

describe('CMS-UX-03 the automatic save of the editor', () => {
  it('saves a change that is valid, titled and idle', () => {
    expect(shouldAutosave(ready)).toBe(true);
  });

  it.each([
    ['it is switched off', { enabled: false }],
    ['the person may not save', { canSave: false }],
    ['the document is not valid', { valid: false }],
    ['nothing changed', { dirty: false }],
    ['the title is empty', { titled: false }],
    ['a call is running', { busy: true }],
    ['the last save failed and nothing changed since', { failed: true }],
  ])('waits when %s', (_name, change) => {
    expect(shouldAutosave({ ...ready, ...change })).toBe(false);
  });

  it('waits a moment, so that a person who types is not saved at each key', () => {
    expect(AUTOSAVE_DELAY_MS).toBeGreaterThanOrEqual(1000);
  });

  it('is on until a person switches it off, and keeps the choice', () => {
    const held = new Map<string, string>();
    const storage = {
      getItem: (key: string) => held.get(key) ?? null,
      setItem: (key: string, value: string) => void held.set(key, value),
    };
    expect(autosaveOn(storage)).toBe(true);
    storeAutosave(storage, false);
    expect(held.get(autosaveKey)).toBe('off');
    expect(autosaveOn(storage)).toBe(false);
    storeAutosave(storage, true);
    expect(autosaveOn(storage)).toBe(true);
  });
});
