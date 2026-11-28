/**
 * BieberKit
 *
 * @file        packages/transfer/src/mapping.ts
 * @description Which column of a file goes to which column of the data: suggested from the headers, and checked as the person chose it (IO-02).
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

import type { TransferColumn } from './contract.ts';
import { textCellOf } from './values.ts';

/** The columns of the data by the index of the column of the file that they take, from 0. */
export type Mapping = Readonly<Record<string, number>>;

const plain = (text: string): string => textCellOf(text.replace(/^﻿/, '')).trim().toLowerCase();

/** A header suggests the column whose key or label of any language it says. Each header and each column is taken once. */
export function suggestMapping(columns: readonly TransferColumn[], headers: readonly string[]): Mapping {
  const names = new Map<string, string>();
  for (const column of columns)
    for (const name of [column.key, ...Object.values(column.label)])
      if (!names.has(plain(name))) names.set(plain(name), column.key);
  const taken = new Map<string, number>();
  for (const [at, header] of headers.entries()) {
    const key = plain(header) === '' ? undefined : names.get(plain(header));
    if (key !== undefined && !taken.has(key)) taken.set(key, at);
  }
  return Object.fromEntries(taken);
}
