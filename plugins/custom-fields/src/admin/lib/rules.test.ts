/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/admin/lib/rules.test.ts
 * @description Tests of what the custom-fields admin knows without a browser: reading definitions, their labels, and how one value changes the object of a record (CF-07).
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

import { expect, it } from 'vitest';
import { keptKeys, labelOf, optedIn, optionsOf, readDefinitions, shown, valuesOf, withValue } from './rules.ts';

const row = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'a',
  entity: 'sales.Invoice',
  key: 'color',
  label: { en: 'Color', vi: 'Màu' },
  type: 'select',
  options: ['red', 'green'],
  required: false,
  position: 2,
  archived: false,
  version: 3,
  ...extra,
});

it('CF-07 reads the definitions of an answer and leaves out a row that is not one', () => {
  const found = readDefinitions({
    data: [row(), { id: 'b' }, row({ id: 'c', type: 'table' }), row({ id: 'd', options: null })],
  });
  expect(found.map((definition) => definition.id)).toEqual(['a', 'd']);
  expect(found[0]).toMatchObject({ key: 'color', options: ['red', 'green'], version: 3, archived: false });
  expect(found[1]?.options).toEqual([]);
  expect(readDefinitions(undefined)).toEqual([]);
});

it('CF-07 names a field in the language of the person, then in English, then by its key', () => {
  const definition = { key: 'color', label: { en: 'Color', vi: 'Màu' } };
  expect(labelOf(definition, 'vi')).toBe('Màu');
  expect(labelOf(definition, 'zh')).toBe('Color');
  expect(labelOf({ key: 'color', label: {} }, 'zh')).toBe('color');
});

it('CF-07 a value that is emptied leaves the object, and the keys that are not touched stay, an archived one too', () => {
  const values = { color: 'red', size: 3, old: 'kept' };
  expect(withValue(values, 'color', 'green')).toEqual({ color: 'green', size: 3, old: 'kept' });
  expect(withValue(values, 'size', undefined)).toEqual({ color: 'red', old: 'kept' });
  expect(withValue(values, 'color', '')).toEqual({ size: 3, old: 'kept' });
  expect(withValue(values, 'color', null)).toEqual({ size: 3, old: 'kept' });
  expect(withValue({}, 'flag', false)).toEqual({ flag: false });
  expect(withValue({}, 'size', 0)).toEqual({ size: 0 });
});

it('CF-07 a record that has no values reads as an empty object', () => {
  expect(valuesOf(null)).toEqual({});
  expect(valuesOf([1])).toEqual({});
  expect(valuesOf({ a: 1 })).toEqual({ a: 1 });
});

it('CF-07 the keys that no active definition draws are shown as text and sent back', () => {
  expect(keptKeys({ color: 'red', old: 1 }, [{ key: 'color' }])).toEqual(['old']);
  expect(shown('x')).toBe('x');
  expect(shown(4)).toBe('4');
  expect(shown({ a: 1 })).toBe('{"a":1}');
});

it('CF-07 the entities that opted in are the ones with a field of the widget custom-fields', () => {
  const entities = [
    { name: 'sales.Invoice', fields: [{ widget: 'text' }, { widget: 'custom-fields' }] },
    { name: 'sales.Order', fields: [{ widget: 'text' }] },
    { name: 'sales.Quote', fields: [{ widget: 'readonly', declaredWidget: 'custom-fields' }] },
  ];
  expect(optedIn(entities).map((entity) => entity.name)).toEqual(['sales.Invoice', 'sales.Quote']);
});

it('CF-07 the options are trimmed and kept once', () => {
  expect(optionsOf([' red ', 'red', '', 'green'])).toEqual(['red', 'green']);
  expect(optionsOf(undefined)).toEqual([]);
});
