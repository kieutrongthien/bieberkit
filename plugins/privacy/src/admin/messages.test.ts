/**
 * BieberKit
 *
 * @file        plugins/privacy/src/admin/messages.test.ts
 * @description Checks that the texts of the privacy requests screen exist in all three languages, and that each text a screen asks for is written (UI-05).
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

const ASKED = /\btext\(\s*'(privacy\.[A-Za-z0-9._-]+)'/g;

const sources = readdirSync(import.meta.dirname, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.test.ts') && !file.startsWith('messages/'))
  .map((file) => readFileSync(join(import.meta.dirname, file), 'utf8'));

it('UI-05 every text that a screen of the privacy plugin asks for is written in English', () => {
  const asked = sources.flatMap((source) => [...source.matchAll(ASKED)].map((match) => match[1] ?? ''));
  expect(asked.length).toBeGreaterThan(20);
  expect(asked.filter((key) => !(key in en))).toEqual([]);
});

it('UI-05 Vietnamese and Chinese have the same texts as English, none empty', () => {
  const keys = Object.keys(en).toSorted();
  expect(Object.keys(vi).toSorted()).toEqual(keys);
  expect(Object.keys(zh).toSorted()).toEqual(keys);
  expect(Object.values({ ...vi, ...zh }).filter((text) => text === '')).toEqual([]);
});

it('PDP-03 the screen names the four states, the three kinds and the two permissions', () => {
  for (const key of [
    'status.open',
    'status.in_progress',
    'status.completed',
    'status.rejected',
    'kind.access',
    'kind.correction',
    'kind.deletion',
    'codes.permission.privacy.requests.manage',
    'codes.permission.privacy.requests.read',
  ])
    expect({ key, written: `privacy.${key}` in en }).toEqual({ key, written: true });
});
