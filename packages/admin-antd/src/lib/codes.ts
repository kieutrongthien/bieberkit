/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/codes.ts
 * @description The name that a person reads for a code, such as a permission or an action of the audit log (UI-39).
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

import { labelText } from '@bieberkit/admin-core';
import type { MetaEntity, Texts } from '@bieberkit/admin-core';

export type CodeKind = 'permission' | 'module' | 'audit' | 'entity' | 'value' | 'field';

/** What the name of a code is made from. */
export interface CodeSources {
  /** The texts of the plugins in the language that is on. */
  readonly texts: Texts;
  readonly entities: readonly MetaEntity[];
  readonly locale: string;
  /** The word of a standard verb, such as `read`, or nothing for another one. */
  readonly verb: (name: string) => string | undefined;
}

/** A key of a written label is `<plugin>.codes.<kind>.<code>`. */
const KEY = /^[^.]+\.codes\.([a-z]+)\.(.+)$/;

const indexes = new WeakMap<Texts, ReadonlyMap<string, string>>();

/** The written labels of every part by `<kind>.<code>`, whichever part writes them. Made once for the texts of a language. */
function written(texts: Texts): ReadonlyMap<string, string> {
  let found = indexes.get(texts);
  if (found === undefined) {
    const labels = new Map<string, string>();
    for (const [key, text] of Object.entries(texts)) {
      const [, kind, code] = KEY.exec(key) ?? [];
      if (kind !== undefined && code !== undefined && text !== '') labels.set(`${kind}.${code}`, text);
    }
    indexes.set(texts, labels);
    found = labels;
  }
  return found;
}

/** `price_list`, `price-list` or `priceList` as "Price list". */
function wordsOf(code: string): string {
  const words = code
    .replaceAll(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replaceAll(/[._-]+/g, ' ')
    .trim()
    .toLowerCase();
  return words === '' ? code : `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

const plain = (name: string): string => name.replaceAll(/[._-]/g, '').toLowerCase();

/** `module.entity.verb` or `module.verb` as "Entity: verb", with the label of the entity when the metadata has it. */
function actionLabel(sources: CodeSources, code: string): string {
  const parts = code.split('.');
  const verb = parts.pop() ?? '';
  const [module, ...rest] = parts;
  if (module === undefined) return wordsOf(verb);
  const resource = rest.join('.');
  const entity = sources.entities.find((candidate) => plain(candidate.name) === plain(`${module}.${resource}`));
  const subject =
    entity === undefined
      ? wordsOf(resource === '' ? module : resource)
      : labelText(entity.label, sources.locale, entity.name);
  return `${subject}: ${sources.verb(verb) ?? wordsOf(verb).toLowerCase()}`;
}

/** The name that a part wrote for a code, or nothing when `codeLabel` would make one. */
export function writtenLabel(sources: Pick<CodeSources, 'texts'>, kind: CodeKind, code: string): string | undefined {
  return written(sources.texts).get(`${kind}.${code}`);
}

/**
 * The name of a field of an entity: what a part writes as `<plugin>.codes.field.<entity>.<key>`, else the words of its key. The
 * key of a relation ends in `Id`, which says nothing to the person who reads it.
 */
export function fieldLabel(
  sources: Pick<CodeSources, 'texts'>,
  entity: string,
  field: { readonly key: string; readonly kind: string },
): string {
  const label = writtenLabel(sources, 'field', `${entity}.${field.key}`);
  if (label !== undefined) return label;
  return wordsOf(field.kind === 'belongsTo' ? field.key.replace(/(?<=.)Id$/, '') : field.key);
}

/** The name of a code: the one that a part writes, or one made from the metadata, or the code as words. Never nothing for a code. */
export function codeLabel(sources: CodeSources, kind: CodeKind, code: string): string {
  const label = writtenLabel(sources, kind, code);
  if (label !== undefined) return label;
  if (kind === 'permission' || kind === 'audit') return actionLabel(sources, code);
  if (kind === 'entity') {
    const entity = sources.entities.find((candidate) => candidate.name === code);
    if (entity !== undefined) return labelText(entity.label, sources.locale, entity.name);
  }
  return wordsOf(code);
}
