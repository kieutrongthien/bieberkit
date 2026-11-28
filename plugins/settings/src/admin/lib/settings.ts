/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/lib/settings.ts
 * @description The calls and rules of the settings screen: which control a setting needs, what the control holds, and the file of an import (UI-29, SET-01 to SET-07, OPS-03).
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

import { listOf, queryOf } from '@bieberkit/admin-core';
import type { AdminClient } from '@bieberkit/admin-core';

const BASE = '/api/v1/settings';

export type Localized = Readonly<Record<string, string>>;

export interface Setting {
  readonly key: string;
  readonly type: string;
  readonly label: Localized;
  readonly description: Localized;
  readonly group: string;
  readonly scope: string;
  readonly secret: boolean;
  readonly values: readonly string[];
  readonly default: unknown;
  readonly value: unknown;
  /** Whether a stored value is in use, and not the default. */
  readonly hasValue: boolean;
}

export type Control = 'boolean' | 'enum' | 'number' | 'string' | 'secret' | 'lines' | 'json';

/** What a control holds while it is edited. `null` is an emptied number. */
export type Draft = string | number | boolean | null;

export interface ImportEntry {
  readonly key: string;
  readonly value?: unknown;
  readonly secret?: boolean;
}

export interface ImportLine {
  readonly key: string;
  readonly result: string;
  readonly code?: string;
  readonly message?: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

const localized = (value: unknown): Localized =>
  isRecord(value) ? Object.fromEntries(Object.entries(value).map(([locale, item]) => [locale, text(item)])) : {};

export function readSetting(row: Record<string, unknown>): Setting | undefined {
  if (typeof row['key'] !== 'string') return undefined;
  return {
    key: row['key'],
    type: text(row['type']),
    label: localized(row['label']),
    description: localized(row['description']),
    group: text(row['group']) || 'general',
    scope: text(row['scope']),
    secret: row['secret'] === true,
    values: Array.isArray(row['values']) ? row['values'].map(text) : [],
    default: row['default'],
    value: row['value'],
    hasValue: row['hasValue'] === true,
  };
}

export const textOf = (texts: Localized, locale: string, key: string): string => texts[locale] ?? texts['en'] ?? key;

/** The settings by group: `general` first, the others in the order in which the API first names them. */
export function groupsOf(settings: readonly Setting[]): readonly (readonly [string, readonly Setting[]])[] {
  const found = new Map<string, Setting[]>();
  for (const setting of settings) found.set(setting.group, [...(found.get(setting.group) ?? []), setting]);
  return [...found].toSorted(([a], [b]) => Number(b === 'general') - Number(a === 'general'));
}

const isTexts = (value: unknown): boolean => Array.isArray(value) && value.every((item) => typeof item === 'string');

export function controlOf(setting: Setting): Control {
  if (setting.secret) return 'secret';
  if (setting.type === 'boolean' || setting.type === 'enum' || setting.type === 'number') return setting.type;
  if (setting.type === 'string') return 'string';
  if (typeof setting.default === 'number') return 'number';
  return isTexts(setting.default) && isTexts(setting.value) ? 'lines' : 'json';
}

export function draftOf(setting: Setting): Draft {
  const { value } = setting;
  switch (controlOf(setting)) {
    case 'secret':
      return '';
    case 'boolean':
      return value === true;
    case 'number':
      return typeof value === 'number' ? value : null;
    case 'lines':
      return Array.isArray(value) ? value.join('\n') : '';
    case 'json':
      return JSON.stringify(value, null, 2) ?? '';
    default:
      return text(value);
  }
}

/** The value that a draft stands for. A text that is not JSON throws, where JSON is wanted. */
export function valueOf(setting: Setting, draft: Draft): unknown {
  const control = controlOf(setting);
  if (control === 'lines')
    return String(draft)
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '');
  if (control === 'json') return JSON.parse(String(draft)) as unknown;
  return draft;
}

export interface Pending {
  readonly changes: readonly { readonly key: string; readonly value: unknown }[];
  /** The keys whose text is not the JSON that is wanted. */
  readonly bad: readonly string[];
}

/**
 * What one save of the page sends: each draft that differs from what is stored, in the order of the settings. A secret that was
 * not typed and a number that was emptied are no change.
 */
export function pendingOf(settings: readonly Setting[], drafts: ReadonlyMap<string, Draft>): Pending {
  const changes: { key: string; value: unknown }[] = [];
  const bad: string[] = [];
  for (const setting of settings) {
    const draft = drafts.get(setting.key);
    if (draft === undefined || draft === null || draft === draftOf(setting)) continue;
    try {
      changes.push({ key: setting.key, value: valueOf(setting, draft) });
    } catch {
      bad.push(setting.key);
    }
  }
  return { changes, bad };
}

/** The entries of a file: an export, or a list of entries. Anything else gives none. */
export function toImport(content: string): readonly ImportEntry[] | undefined {
  let body: unknown;
  try {
    body = JSON.parse(content);
  } catch {
    return undefined;
  }
  const list: unknown = Array.isArray(body) ? body : isRecord(body) ? body['settings'] : undefined;
  if (!Array.isArray(list)) return undefined;
  const entries: ImportEntry[] = [];
  for (const item of list) {
    if (!isRecord(item) || typeof item['key'] !== 'string') return undefined;
    entries.push({
      key: item['key'],
      ...('value' in item ? { value: item['value'] } : {}),
      ...(item['secret'] === true ? { secret: true } : {}),
    });
  }
  return entries;
}

export interface SettingsApi {
  /** Every declared setting: the API gives them page by page. */
  list(): Promise<readonly Setting[]>;
  save(key: string, value: unknown): Promise<void>;
  reset(key: string): Promise<void>;
  exportStored(): Promise<unknown>;
  importStored(entries: readonly ImportEntry[], dryRun: boolean): Promise<readonly ImportLine[]>;
}

const one = (key: string): string => `${BASE}/settings/${encodeURIComponent(key)}`;

const readLine = (row: Record<string, unknown>): ImportLine => ({
  key: text(row['key']),
  result: text(row['result']),
  ...(typeof row['code'] === 'string' ? { code: row['code'] } : {}),
  ...(typeof row['message'] === 'string' ? { message: row['message'] } : {}),
});

export function settingsApi(client: Pick<AdminClient, 'request'>): SettingsApi {
  return {
    async list() {
      const rows: Setting[] = [];
      let cursor: string | undefined;
      do {
        const page = listOf(
          await client.request('GET', `${BASE}/settings${queryOf({ pageSize: 100, cursor })}`),
          readSetting,
        );
        rows.push(...page.rows);
        cursor = page.nextCursor;
      } while (cursor !== undefined);
      return rows;
    },
    async save(key, value) {
      await client.request('PUT', one(key), { body: { value } });
    },
    async reset(key) {
      await client.request('DELETE', one(key));
    },
    exportStored: () => client.request('GET', `${BASE}/export`),
    async importStored(entries, dryRun) {
      const body = await client.request('POST', `${BASE}/import${dryRun ? '?dryRun=true' : ''}`, {
        body: { settings: entries },
      });
      const results: unknown = isRecord(body) ? body['results'] : undefined;
      return Array.isArray(results) ? results.filter(isRecord).map(readLine) : [];
    },
  };
}
