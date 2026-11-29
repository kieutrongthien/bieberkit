/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/lib/place.ts
 * @description The place of the library that is open, as the address holds it, and what the list of files asks for there (UI-31, MED-06).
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

/** Every file, the files that are in no folder, or one folder with the ones that lead to it, outermost first. */
export type Place =
  | { readonly kind: 'all' }
  | { readonly kind: 'unfiled' }
  | { readonly kind: 'folder'; readonly trail: readonly string[] };

export const ALL: Place = { kind: 'all' };
export const UNFILED: Place = { kind: 'unfiled' };

/** A folder by the ids that lead to it, or every file for no id. */
export const folderPlace = (trail: readonly string[]): Place => (trail.length === 0 ? ALL : { kind: 'folder', trail });

/** The place of `?folder=`: nothing, `unfiled`, or the ids of the folders with dots between. */
export function placeOf(query: string | undefined): Place {
  if (query === 'unfiled') return UNFILED;
  return folderPlace((query ?? '').split('.').filter((id) => id !== ''));
}

export const trailOfPlace = (place: Place): readonly string[] => (place.kind === 'folder' ? place.trail : []);

export const folderIdOf = (place: Place): string | undefined => trailOfPlace(place).at(-1);

/** The part of the address that says the place. */
export function searchOf(place: Place): Readonly<Record<string, string>> {
  if (place.kind === 'unfiled') return { folder: 'unfiled' };
  return place.kind === 'folder' ? { folder: place.trail.join('.') } : {};
}

export interface Filters {
  readonly q: string;
  readonly kind: string | undefined;
  readonly status: string | undefined;
  readonly visibility: string | undefined;
}

export const SORTS = ['newest', 'oldest', 'name', 'largest'] as const;
export type Sort = (typeof SORTS)[number];

export const PAGE_SIZE = 24;

/** The query of the list of files in a place. What is not set, and the order that the server gives anyway, are left out. */
export function filesQuery(
  place: Place,
  filters: Filters,
  sort: Sort,
): Readonly<Record<string, string | number | boolean>> {
  const folderId = folderIdOf(place);
  const chosen = Object.entries(filters).flatMap(([name, value]) =>
    typeof value === 'string' && value !== '' ? [[name, value]] : [],
  );
  return {
    pageSize: PAGE_SIZE,
    ...(folderId === undefined ? {} : { folderId }),
    ...(place.kind === 'unfiled' ? { unfiled: true } : {}),
    ...Object.fromEntries(chosen),
    ...(sort === 'newest' ? {} : { sort }),
  };
}

/** The folders that are open after `moved` went under `to`: the same folder stays open, by its new way when it went along. */
export function trailAfterMove(trail: readonly string[], moved: string, to: readonly string[]): readonly string[] {
  const at = trail.indexOf(moved);
  return at === -1 ? trail : [...to, ...trail.slice(at)];
}
