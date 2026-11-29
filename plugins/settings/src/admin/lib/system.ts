/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/lib/system.ts
 * @description The calls and rules of the system screen: what the server says about itself, read with care, and the search of its variables (UI-29, CFG-05).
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

import type { AdminClient } from '@bieberkit/admin-core';

const BASE = '/api/v1/settings/system';

export interface Service {
  readonly name: string;
  readonly driver: string;
  readonly status: string;
  readonly problem?: string;
}

export interface InstalledPlugin {
  readonly name: string;
  readonly version: string;
  readonly permissions: readonly string[];
}

export interface Variable {
  readonly key: string;
  readonly description: string;
  readonly secret: boolean;
  readonly set: boolean;
  readonly value?: string;
  readonly default?: string;
}

export interface Report {
  /** What the application says of itself, by name, each as a line of text. */
  readonly application: Readonly<Record<string, string>>;
  readonly services: readonly Service[];
  readonly plugins: readonly InstalledPlugin[];
  readonly variables: readonly Variable[];
}

export interface TestMail {
  readonly sent: boolean;
  readonly to: string;
  readonly problem?: string;
}

type Row = Readonly<Record<string, unknown>>;

const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null;
const rowOf = (value: unknown): Row => (isRow(value) ? value : {});
const rowsOf = (value: unknown): readonly Row[] => (Array.isArray(value) ? value.filter(isRow) : []);
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const texts = (value: unknown): readonly string[] => (Array.isArray(value) ? value.map(text) : []);
const optional = <Key extends string>(row: Row, key: Key): Partial<Record<Key, string>> => {
  const value = row[key];
  // The key is the one that was asked for.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return (typeof value === 'string' ? { [key]: value } : {}) as Partial<Record<Key, string>>;
};

export function readReport(value: unknown): Report {
  const report = rowOf(value);
  return {
    application: Object.fromEntries(
      Object.entries(rowOf(report['application'])).map(([name, said]) => [
        name,
        Array.isArray(said) ? texts(said).join(', ') : text(said),
      ]),
    ),
    services: rowsOf(report['services']).map((row) => ({
      name: text(row['name']),
      driver: text(row['driver']),
      status: text(row['status']),
      ...optional(row, 'problem'),
    })),
    plugins: rowsOf(report['plugins']).map((row) => ({
      name: text(row['name']),
      version: text(row['version']),
      permissions: texts(row['permissions']),
    })),
    variables: rowsOf(report['variables']).map((row) => ({
      key: text(row['key']),
      description: text(row['description']),
      secret: row['secret'] === true,
      set: row['set'] === true,
      ...optional(row, 'value'),
      ...optional(row, 'default'),
    })),
  };
}

export function findVariables(variables: readonly Variable[], search: string): readonly Variable[] {
  const wanted = search.trim().toLowerCase();
  return wanted === ''
    ? variables
    : variables.filter((item) => `${item.key} ${item.description}`.toLowerCase().includes(wanted));
}

export interface SystemApi {
  report(): Promise<Report>;
  testMail(): Promise<TestMail>;
}

const dataOf = (body: unknown): unknown => rowOf(body)['data'];

export function systemApi(client: AdminClient): SystemApi {
  return {
    report: async () => readReport(dataOf(await client.request('GET', BASE))),
    async testMail() {
      const found = rowOf(dataOf(await client.request('POST', `${BASE}/test-mail`, { body: {} })));
      return { sent: found['sent'] === true, to: text(found['to']), ...optional(found, 'problem') };
    },
  };
}
