/**
 * BieberKit
 *
 * @file        packages/admin-core/src/lists.ts
 * @description The generic list: filters as the query of the API, saved views, the CSV export and the outcome of a bulk call (UI-03).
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

import type { DraftStorage } from './drafts.ts';
import { fillText } from './i18n.ts';
import { en } from './messages/en.ts';
import type { MetaEntity } from './types.ts';

export type FilterOperator = 'eq' | 'ne' | 'in' | 'lt' | 'lte' | 'gt' | 'gte' | 'null';

/** One condition of the list. `value` is the text of the control; for `in` it is a comma separated list, for `null` it is `true` or `false`. */
export interface Filter {
  readonly field: string;
  readonly op: FilterOperator;
  readonly value: string;
}

const OPERATORS: readonly FilterOperator[] = ['eq', 'ne', 'in', 'lt', 'lte', 'gt', 'gte', 'null'];
const WORDS: readonly FilterOperator[] = ['eq', 'ne', 'in', 'null'];
const RANGES: readonly FilterOperator[] = ['eq', 'ne', 'lt', 'lte', 'gt', 'gte', 'null'];

const NUMBER = /^-?\d+(\.\d+)?$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The operators that the API takes for a kind of field, in the order that a person expects them. */
export function operatorsOf(kind: string): readonly FilterOperator[] {
  switch (kind) {
    case 'int':
    case 'decimal':
    case 'date':
    case 'dateTime':
      return RANGES;
    case 'boolean':
      return ['eq', 'null'];
    case 'belongsTo':
      return ['eq', 'in', 'null'];
    default:
      return WORDS;
  }
}

/** Why the API would refuse a filter: a key of the messages of the admin, and what stands in its text. */
export interface FilterFault {
  readonly key: `filter.${'notOpen' | 'condition' | 'wholeNumber' | 'number' | 'yesOrNo' | 'day' | 'choice'}`;
  /** `field` is the key of the field. A screen puts the name of the field in its place. */
  readonly values: { readonly field: string };
}

function valueFault(kind: string, values: readonly string[] | undefined, text: string): FilterFault['key'] | undefined {
  switch (kind) {
    case 'int':
      return /^-?\d+$/.test(text) ? undefined : 'filter.wholeNumber';
    case 'decimal':
      return NUMBER.test(text) ? undefined : 'filter.number';
    case 'boolean':
      return text === 'true' || text === 'false' ? undefined : 'filter.yesOrNo';
    case 'date':
      return DAY.test(text) && !Number.isNaN(Date.parse(text)) ? undefined : 'filter.day';
    case 'dateTime':
      return (DAY.test(text) || /^\d{4}-\d{2}-\d{2}T/.test(text)) && !Number.isNaN(Date.parse(text))
        ? undefined
        : 'filter.day';
    case 'oneOf':
      return values === undefined || values.includes(text) ? undefined : 'filter.choice';
    default:
      return undefined;
  }
}

/** Why the API would refuse the filter, or `undefined` when it would not. A filter that is refused is not sent: the person is told first. */
export function filterFault(entity: MetaEntity, filter: Filter): FilterFault | undefined {
  const field = entity.fields.find((candidate) => candidate.key === filter.field);
  const found = ((): FilterFault['key'] | undefined => {
    if (field === undefined || !field.filterable) return 'filter.notOpen';
    if (!operatorsOf(field.kind).includes(filter.op)) return 'filter.condition';
    if (filter.op === 'null') return valueFault('boolean', undefined, filter.value);
    const items = filter.op === 'in' ? filter.value.split(',') : [filter.value];
    return items.map((item) => valueFault(field.kind, field.values, item)).find((one) => one !== undefined);
  })();
  return found === undefined ? undefined : { key: found, values: { field: filter.field } };
}

/** The refusal of `filterFault` as an English sentence, for a log or an error. A screen takes the key, for the language of the person. */
export function filterProblem(entity: MetaEntity, filter: Filter): string | undefined {
  const fault = filterFault(entity, filter);
  return fault === undefined ? undefined : `${fillText(en[fault.key], fault.values)} (${filter.op}: ${filter.value})`;
}

/** The filters as the query of the API: `filter[field][op]=value`. A filter that the API would refuse throws, so the caller checks them first. */
export function filterParams(entity: MetaEntity, filters: readonly Filter[]): Record<string, string> {
  const params: Record<string, string> = {};
  for (const filter of filters) {
    const problem = filterProblem(entity, filter);
    if (problem !== undefined) throw new Error(problem);
    params[`filter[${filter.field}][${filter.op}]`] = filter.value;
  }
  return params;
}

/** The filters with these added. One takes the place of the one with the same field and operator: the API takes one of each. */
export function withFilters(filters: readonly Filter[], added: readonly Filter[]): Filter[] {
  return [
    ...filters.filter((filter) => !added.some((one) => one.field === filter.field && one.op === filter.op)),
    ...added,
  ];
}

/**
 * What a condition on a day means for a field that holds a date and a time: the day of the person, from midnight to midnight in the zone
 * of the browser. A value that is no day stays as it is.
 */
export function dayFilters(field: string, op: FilterOperator, day: string): Filter[] {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  const midnight = (after: number): string => new Date(year, month - 1, date + after).toISOString();
  if (!DAY.test(day) || Number.isNaN(Date.parse(day))) return [{ field, op, value: day }];
  switch (op) {
    case 'eq':
      return [
        { field, op: 'gte', value: midnight(0) },
        { field, op: 'lt', value: midnight(1) },
      ];
    case 'gt':
      return [{ field, op: 'gte', value: midnight(1) }];
    case 'lte':
      return [{ field, op: 'lt', value: midnight(1) }];
    default:
      return [{ field, op, value: midnight(0) }];
  }
}

/** A named set of filters and a sort that a person keeps (UI-03). An address holds the page too, and a view that is kept does not. */
export interface SavedView {
  readonly name: string;
  readonly filters: readonly Filter[];
  /** What the list is searched by (UI-11). */
  readonly q?: string;
  readonly sort?: string;
  /** The page of the list, from 1. Not set for the first. */
  readonly page?: number;
  /** One of `PAGE_SIZES`. Not set for the first of them. */
  readonly pageSize?: number;
}

const MAX_VIEWS = 20;

/** The key of the views of one user for one entity, so people who share a browser do not share views. */
export const viewsKey = (entity: string, userId: string): string => `bk-views:${userId}:${entity}`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isOperator = (value: unknown): value is FilterOperator => OPERATORS.some((operator) => operator === value);

function filtersOf(value: unknown): Filter[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const filters: Filter[] = [];
  for (const item of value) {
    if (!isRecord(item)) return undefined;
    const { field, op, value: text } = item;
    if (typeof field !== 'string' || !isOperator(op) || typeof text !== 'string') return undefined;
    filters.push({ field, op, value: text });
  }
  return filters;
}

/** The longest text that the API searches by. */
export const MAX_SEARCH = 100;

/** The search of an address or of a saved view. A router reads `q=123` as a number. */
function searchOf(value: unknown): { q?: string } {
  const text = typeof value === 'number' ? String(value) : value;
  return typeof text === 'string' && text !== '' ? { q: text.slice(0, MAX_SEARCH) } : {};
}

function viewOf(value: unknown): SavedView | undefined {
  if (!isRecord(value) || typeof value['name'] !== 'string') return undefined;
  const filters = filtersOf(value['filters']);
  if (filters === undefined) return undefined;
  const sort = value['sort'];
  return {
    name: value['name'],
    filters,
    ...searchOf(value['q']),
    ...(typeof sort === 'string' && sort !== '' ? { sort } : {}),
  };
}

/** The saved views. A storage that refuses, a text that is not JSON and an entry that is not a view give no view, never an error. */
export function loadViews(storage: DraftStorage, key: string): SavedView[] {
  try {
    const text = storage.getItem(key);
    if (text === null) return [];
    const found: unknown = JSON.parse(text);
    if (!Array.isArray(found)) return [];
    return found.map(viewOf).filter((view): view is SavedView => view !== undefined);
  } catch {
    return [];
  }
}

function keep(storage: DraftStorage, key: string, views: readonly SavedView[]): void {
  try {
    storage.setItem(key, JSON.stringify(views));
  } catch {
    // The browser keeps no views here. The list works as it did.
  }
}

/** Saves a view, without the page. A view of the same name is replaced where it stands, and beyond twenty the oldest goes. */
export function saveView(storage: DraftStorage, key: string, kept: SavedView): void {
  const { page: _page, pageSize: _pageSize, ...view } = kept;
  const views = loadViews(storage, key);
  const at = views.findIndex((candidate) => candidate.name === view.name);
  if (at === -1) views.push(view);
  else views[at] = view;
  keep(storage, key, views.slice(-MAX_VIEWS));
}

export function deleteView(storage: DraftStorage, key: string, name: string): void {
  keep(
    storage,
    key,
    loadViews(storage, key).filter((view) => view.name !== name),
  );
}

/** Whether two views hold the same search, the same filters, in the same order, and the same sort. The name and the page do not count. */
export const sameView = (a: SavedView, b: SavedView): boolean =>
  (a.sort ?? '') === (b.sort ?? '') &&
  (a.q ?? '') === (b.q ?? '') &&
  a.filters.length === b.filters.length &&
  a.filters.every(
    (filter, at) =>
      filter.field === b.filters[at]?.field && filter.op === b.filters[at].op && filter.value === b.filters[at].value,
  );

/** The search of the address for a view, so that a link opens the same list. A router writes the filters as JSON in the address. */
export function viewToSearch(view: SavedView): {
  filters?: readonly Filter[];
  q?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
} {
  return {
    ...(view.filters.length === 0 ? {} : { filters: view.filters }),
    ...(view.q === undefined || view.q === '' ? {} : { q: view.q }),
    ...(view.sort === undefined || view.sort === '' ? {} : { sort: view.sort }),
    ...(view.page === undefined || view.page <= 1 ? {} : { page: view.page }),
    ...(view.pageSize === undefined || view.pageSize === PAGE_SIZES[0] ? {} : { pageSize: view.pageSize }),
  };
}

const countOf = (value: unknown): number =>
  typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value)) ? Number(value) : 0;

/** The view that an address holds. The filters may come as the JSON text or as the array that a router has already parsed. Anything else is no filter. */
export function viewFromSearch(search: Readonly<Record<string, unknown>>): SavedView {
  let raw: unknown = search['filters'];
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = undefined;
    }
  }
  const filters = filtersOf(raw) ?? [];
  const sort = search['sort'];
  const page = countOf(search['page']);
  const pageSize = countOf(search['pageSize']);
  return {
    name: '',
    filters,
    ...searchOf(search['q']),
    ...(typeof sort === 'string' && sort !== '' ? { sort } : {}),
    ...(Number.isSafeInteger(page) && page > 1 ? { page } : {}),
    ...(PAGE_SIZES.indexOf(pageSize) > 0 ? { pageSize } : {}),
  };
}

export interface CsvColumn {
  readonly key: string;
  readonly title: string;
}

const FORMULA = /^[=+\-@\t\r]/;

function cell(value: unknown): string {
  let text: string;
  if (value === null || value === undefined) text = '';
  else if (typeof value === 'string') text = FORMULA.test(value) ? `'${value}` : value;
  else if (typeof value === 'object') text = JSON.stringify(value);
  else text = typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint' ? String(value) : '';
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * The rows as CSV (RFC 4180, CRLF). A text that a spreadsheet would run as a formula starts with a quote mark, so that an exported name
 * such as `=HYPERLINK(...)` is shown and not run (IO-04). Numbers and booleans are written as they are.
 */
export function csvOf(columns: readonly CsvColumn[], rows: readonly Readonly<Record<string, unknown>>[]): string {
  const lines = [
    columns.map((column) => cell(column.title)),
    ...rows.map((row) => columns.map((column) => cell(row[column.key]))),
  ];
  return lines.map((line) => `${line.join(',')}\r\n`).join('');
}

/** How many pages an export reads, and whether the limit cut it, so that the person is told that the file is not the whole list. */
export function exportPages(total: number, pageSize: number, limit: number): { pages: number; truncated: boolean } {
  return { pages: Math.ceil(Math.min(total, limit) / pageSize), truncated: total > limit };
}

/** One answer of the bulk route (API-14). */
export interface BulkOutcome {
  readonly id: string;
  readonly status: string;
  readonly version?: number;
  readonly error?: { readonly code: string; readonly message: string };
}

/** What worked and what did not, with the reason that the API gave for each row that failed. */
export function bulkSummary(outcomes: readonly BulkOutcome[]): {
  ok: number;
  failed: { id: string; code: string; message: string }[];
} {
  const failed = outcomes
    .filter((outcome) => outcome.status !== 'ok')
    .map((outcome) => ({
      id: outcome.id,
      code: outcome.error?.code ?? '',
      message: outcome.error?.message ?? outcome.status,
    }));
  return { ok: outcomes.length - failed.length, failed };
}

/** The sizes of a page that a person may choose. The API takes up to 100 (API-14). */
export const PAGE_SIZES: readonly number[] = [25, 50, 100];

/** How many rows of a list can be reached by a page number. The API refuses a deeper page (API-14). */
export const MAX_DEPTH = 10_000;

/** The last page that a list of `total` rows can show: 1 when it is empty, and never one that the API refuses. */
export function lastPage(total: number, pageSize: number): number {
  return Math.max(1, Math.min(Math.ceil(total / pageSize), Math.floor(MAX_DEPTH / pageSize)));
}

/** The number of rows above which a table draws only the rows in view (UI-12). */
export const VIRTUAL_ABOVE = 200;

export const shouldVirtualize = (rows: number): boolean => rows > VIRTUAL_ABOVE;
