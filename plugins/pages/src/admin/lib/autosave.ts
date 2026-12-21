/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/lib/autosave.ts
 * @description The rule of the automatic save of the editor of a publication: when a change is saved on its own, and where the choice of a person is kept.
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

/** How long a change waits for another, so that a person who types is not saved at each key. */
export const AUTOSAVE_DELAY_MS = 2500;

export const autosaveKey = 'bk-pages-autosave';

export interface AutosaveState {
  readonly enabled: boolean;
  readonly canSave: boolean;
  readonly valid: boolean;
  readonly dirty: boolean;
  /** The title is not empty: a draft without one is refused by the server. */
  readonly titled: boolean;
  /** A save, a publication or a preview is running. */
  readonly busy: boolean;
  /** The last save failed and nothing changed since: it is not tried again until the person types. */
  readonly failed: boolean;
}

export function shouldAutosave(state: AutosaveState): boolean {
  return state.enabled && state.canSave && state.valid && state.dirty && state.titled && !state.busy && !state.failed;
}

type Reader = Pick<Storage, 'getItem'>;
type Writer = Pick<Storage, 'setItem'>;

/** On, until a person switches it off. */
export function autosaveOn(storage: Reader): boolean {
  try {
    return storage.getItem(autosaveKey) !== 'off';
  } catch {
    return true;
  }
}

export function storeAutosave(storage: Writer, on: boolean): void {
  try {
    storage.setItem(autosaveKey, on ? 'on' : 'off');
  } catch {
    // A browser that keeps nothing: the choice holds until the page is read again.
  }
}
