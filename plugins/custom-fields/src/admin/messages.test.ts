/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/admin/messages.test.ts
 * @description Tests of the texts of the custom-fields admin: every text that a screen asks for is written in English, and Vietnamese and Chinese have the same keys (CF-07, UI-05).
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

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { en } from './messages/en.ts';
import { vi } from './messages/vi.ts';
import { zh } from './messages/zh.ts';

const ASKED = /\btext\(\s*(?:'|`)(custom-fields\.[A-Za-z0-9._${}-]+)(?:'|`)/g;

const sources = readdirSync(import.meta.dirname, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.test.ts') && !file.startsWith('messages/'))
  .map((file) => readFileSync(join(import.meta.dirname, file), 'utf8'));

it('CF-07 UI-05 every text that a screen of the custom-fields plugin asks for is written in English', () => {
  const asked = sources.flatMap((source) => [...source.matchAll(ASKED)].map((match) => match[1] ?? ''));
  expect(asked.length).toBeGreaterThan(20);
  // A name that is built (`types.${kind}`) is checked for each of its values below.
  expect(asked.filter((key) => !key.includes('${') && !(key in en))).toEqual([]);
});

it('CF-07 UI-05 Vietnamese and Chinese have the same texts as English, none empty', () => {
  const keys = Object.keys(en).toSorted();
  expect(Object.keys(vi).toSorted()).toEqual(keys);
  expect(Object.keys(zh).toSorted()).toEqual(keys);
  expect(Object.values({ ...vi, ...zh }).filter((text) => text === '')).toEqual([]);
});

it('CF-07 the screen names the five types of a field and the two permissions', () => {
  for (const key of [
    'types.text',
    'types.number',
    'types.date',
    'types.boolean',
    'types.select',
    'codes.permission.custom-fields.manage',
    'codes.permission.custom-fields.read',
  ])
    expect({ key, written: `custom-fields.${key}` in en }).toEqual({ key, written: true });
});

const names = (text: string | undefined): string[] =>
  [...(text ?? '').matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? '');

it('CF-07 a text with a name in it has the same names in every language', () => {
  for (const key of Object.keys(en))
    expect({ key, vi: names(vi[key]).toSorted(), zh: names(zh[key]).toSorted() }).toEqual({
      key,
      vi: names(en[key]).toSorted(),
      zh: names(en[key]).toSorted(),
    });
});
