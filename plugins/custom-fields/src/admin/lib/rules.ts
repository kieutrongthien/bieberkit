/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/admin/lib/rules.ts
 * @description What the admin of custom fields knows without a browser: the shape of a definition as the API sends it, its label by language, and how one value changes the object of values (CF-07).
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

export type FieldType = 'text' | 'number' | 'date' | 'boolean' | 'select';

export interface DefinitionRow {
  readonly id: string;
  readonly entity: string;
  readonly key: string;
  readonly label: Readonly<Record<string, string>>;
  readonly type: FieldType;
  readonly options: readonly string[];
  readonly required: boolean;
  readonly position: number;
  readonly archived: boolean;
  readonly version: number;
}

export const FIELD_TYPES: readonly FieldType[] = ['text', 'number', 'date', 'boolean', 'select'];

/** The entity opts in through a field whose widget is this one. */
export const WIDGET = 'custom-fields';

const isType = (value: unknown): value is FieldType => FIELD_TYPES.some((type) => type === value);

const labelsOf = (value: unknown): Record<string, string> =>
  Object.fromEntries(
    Object.entries(Object(value)).flatMap(([language, text]) => (typeof text === 'string' ? [[language, text]] : [])),
  );

/** The definitions of an answer of the API, without the rows that are not definitions. */
export function readDefinitions(input: unknown): DefinitionRow[] {
  const data: unknown = Reflect.get(Object(input), 'data');
  if (!Array.isArray(data)) return [];
  return data.flatMap((row: unknown) => {
    const [id, entity, key, type, options, required, position, archived, version]: unknown[] = [
      'id',
      'entity',
      'key',
      'type',
      'options',
      'required',
      'position',
      'archived',
      'version',
    ].map((name) => Reflect.get(Object(row), name));
    if (typeof id !== 'string' || typeof entity !== 'string' || typeof key !== 'string' || !isType(type)) return [];
    return [
      {
        id,
        entity,
        key,
        label: labelsOf(Reflect.get(Object(row), 'label')),
        type,
        options: Array.isArray(options) ? options.filter((option): option is string => typeof option === 'string') : [],
        required: required === true,
        position: typeof position === 'number' ? position : 0,
        archived: archived === true,
        version: typeof version === 'number' ? version : 1,
      },
    ];
  });
}

/** The name of a field in the language of the person: that language, then English, then the key. */
export function labelOf(definition: Pick<DefinitionRow, 'key' | 'label'>, language: string): string {
  return definition.label[language] ?? definition.label['en'] ?? definition.key;
}

/** What the record holds now. The API sends `null` for a record that has no values. */
export function valuesOf(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? { ...value } : {};
}

/**
 * The object after one key changes. A key that is emptied leaves the object: an update replaces the object, so the keys that this
 * screen does not draw (an archived one) stay as they are, and a value that is not there is not sent as `null`.
 */
export function withValue(
  values: Readonly<Record<string, unknown>>,
  key: string,
  next: unknown,
): Record<string, unknown> {
  const { [key]: _old, ...rest } = values;
  return next === undefined || next === null || next === '' ? rest : { ...rest, [key]: next };
}

/** The keys that the object holds and that no active definition draws: the control shows them as text and sends them back. */
export function keptKeys(
  values: Readonly<Record<string, unknown>>,
  active: readonly Pick<DefinitionRow, 'key'>[],
): string[] {
  const drawn = new Set(active.map((definition) => definition.key));
  return Object.keys(values).filter((key) => !drawn.has(key));
}

/** The entities that opted in, which are the ones whose form has the field of the widget. */
export function optedIn<
  E extends {
    readonly name: string;
    readonly fields: readonly { readonly widget: string; readonly declaredWidget?: string }[];
  },
>(entities: readonly E[]): E[] {
  return entities.filter((entity) =>
    entity.fields.some((field) => field.widget === WIDGET || field.declaredWidget === WIDGET),
  );
}

/** The options of a select, as one value to a line or separated by commas. */
export function optionsOf(input: readonly string[] | undefined): string[] {
  return [...new Set((input ?? []).map((option) => option.trim()).filter((option) => option !== ''))];
}

/** A stored value as a person reads it, for a key that no definition draws any more. */
export function shown(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value) ?? '';
}
