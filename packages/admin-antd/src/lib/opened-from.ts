/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/opened-from.ts
 * @description The address that a form was opened from, kept in its entry of the history, so that a save goes back to the same page and filters of the list (UI-03).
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

import { useRouterState } from '@tanstack/react-router';
import type { HistoryState } from '@tanstack/react-router';

/** A route of the admin with its query. */
export interface Place {
  readonly to: string;
  readonly search: Readonly<Record<string, unknown>>;
}

const KEY = 'bkOpenedFrom';

/** The state of a link to a form. It lives in the history of the browser, so it is there after a reload too. */
export const openedFrom = (place: Place): HistoryState => {
  const state: HistoryState & { readonly [KEY]: Place } = { [KEY]: place };
  return state;
};

/** The place that a state names, or nothing when it names none or one that is not in the admin. */
export function placeOf(state: unknown): Place | undefined {
  const place: unknown = Reflect.get(Object(state), KEY);
  if (typeof place !== 'object' || place === null) return undefined;
  const to: unknown = Reflect.get(place, 'to');
  const search: unknown = Reflect.get(place, 'search');
  if (typeof to !== 'string' || !/^\/(?!\/)/.test(to)) return undefined;
  return { to, search: Object.fromEntries(Object.entries(Object(search))) };
}

export function useOpenedFrom(): Place | undefined {
  return placeOf(useRouterState({ select: (state): unknown => state.location.state }));
}
