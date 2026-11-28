/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/views.ts
 * @description The saved views of a table: the filters and the sort under a name, kept by the browser of the person (UI-40).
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

export interface TableView {
  readonly name: string;
  /** The filters that are set, by their key. */
  readonly filters: Readonly<Record<string, string>>;
  readonly sort?: string;
}

const MOST = 20;

const isView = (value: unknown): value is TableView => {
  if (typeof value !== 'object' || value === null) return false;
  const name: unknown = Reflect.get(value, 'name');
  const filters: unknown = Reflect.get(value, 'filters');
  const sort: unknown = Reflect.get(value, 'sort');
  return (
    typeof name === 'string' &&
    typeof filters === 'object' &&
    filters !== null &&
    Object.values(filters).every((item) => typeof item === 'string') &&
    (sort === undefined || typeof sort === 'string')
  );
};

/** The views that the browser kept. What is no view, and a storage that refuses, give none, never an error. */
export function viewsOf(storage: Pick<Storage, 'getItem'>, key: string): TableView[] {
  try {
    const found: unknown = JSON.parse(storage.getItem(key) ?? '[]');
    return Array.isArray(found) ? found.filter(isView) : [];
  } catch {
    return [];
  }
}

export function keepViews(storage: Pick<Storage, 'setItem'>, key: string, views: readonly TableView[]): void {
  try {
    storage.setItem(key, JSON.stringify(views.slice(0, MOST)));
  } catch {
    // Not kept. The views of this visit stay on the screen.
  }
}

/** A view of a name that is there takes its place, and a new one comes last. */
export function withView(views: readonly TableView[], view: TableView): TableView[] {
  return views.some((one) => one.name === view.name)
    ? views.map((one) => (one.name === view.name ? view : one))
    : [...views, view];
}

export const withoutView = (views: readonly TableView[], name: string): TableView[] =>
  views.filter((view) => view.name !== name);
