/**
 * BieberKit
 *
 * @file        plugins/workflows/src/admin/messages.test.ts
 * @description Checks that the texts of the workflows screens exist in all three languages, and that each text a screen asks for is written (UI-05).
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

const ASKED = /\btext\(\s*'(workflows\.[A-Za-z0-9._-]+)'/g;

const sources = readdirSync(import.meta.dirname, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.test.ts') && !file.startsWith('messages/'))
  .map((file) => readFileSync(join(import.meta.dirname, file), 'utf8'));

it('UI-05 every text that a screen of the workflows plugin asks for is written in English', () => {
  const asked = sources.flatMap((source) => [...source.matchAll(ASKED)].map((match) => match[1] ?? ''));
  expect(asked.length).toBeGreaterThan(15);
  expect(asked.filter((key) => !(key in en))).toEqual([]);
});

it('UI-05 Vietnamese and Chinese have the same texts as English, none empty', () => {
  const keys = Object.keys(en).toSorted();
  expect(Object.keys(vi).toSorted()).toEqual(keys);
  expect(Object.keys(zh).toSorted()).toEqual(keys);
  expect(Object.values({ ...vi, ...zh }).filter((text) => text === '')).toEqual([]);
});

it('WF-06 the screen names the seven statuses of a run, and the two permissions', () => {
  for (const key of [
    'status.running',
    'status.waiting',
    'status.compensating',
    'status.completed',
    'status.compensated',
    'status.failed',
    'status.cancelled',
    'codes.permission.workflows.manage',
    'codes.permission.workflows.read',
  ])
    expect({ key, written: `workflows.${key}` in en }).toEqual({ key, written: true });
});
