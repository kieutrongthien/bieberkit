/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/appearance.ts
 * @description The appearance that a person chooses for the admin, kept in the browser (UI-06).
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

import type { AppearanceChoice } from '@bieberkit/tokens';
import { createContext, useContext } from 'react';
import type { Context } from 'react';

const STORAGE_KEY = 'bk-admin-appearance';

export const APPEARANCES: readonly AppearanceChoice[] = ['light', 'dark', 'system'];

const isChoice = (value: unknown): value is AppearanceChoice => APPEARANCES.some((choice) => choice === value);

/** What this person chose, when the browser keeps it. A browser that refuses storage just forgets the choice. */
export function savedAppearance(): AppearanceChoice | undefined {
  try {
    const found = window.localStorage.getItem(STORAGE_KEY);
    return isChoice(found) ? found : undefined;
  } catch {
    return undefined;
  }
}

export function saveAppearance(choice: AppearanceChoice): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Not kept. The next visit starts from the mode of the project.
  }
}

export interface Appearance {
  /** What the menu marks: the choice of the person, or the mode of the project. */
  readonly current: AppearanceChoice;
  /** The palette that is drawn now, which "system" has resolved. */
  readonly mode: 'light' | 'dark';
  readonly choose: (choice: AppearanceChoice) => void;
}

export const AppearanceContext: Context<Appearance> = createContext<Appearance>({
  current: 'light',
  mode: 'light',
  choose: () => undefined,
});

export function useAppearance(): Appearance {
  return useContext(AppearanceContext);
}
