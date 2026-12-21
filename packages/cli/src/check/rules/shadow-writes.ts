/**
 * BieberKit
 *
 * @file        packages/cli/src/check/rules/shadow-writes.ts
 * @description Rule shadow-writes: a native write that sets a compared field and leaves its shadow column out is reported (DATA-21).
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

import type { EntityDef } from '@bieberkit/data';
import { closingParen, lineAt, maskCode, matchesInCode } from '../code.ts';
import type { Rule, Violation } from '../rule.ts';
import { isCode, violation } from '../rule.ts';

/** A call of the entity manager that writes without the hooks that fill a shadow column, and the place of its data among the arguments. */
const NATIVE_WRITE = /\.\s*(nativeUpdate|nativeInsertMany|nativeInsert|insertMany|insert)\s*\(/g;

const dataIndex = (method: string): number => (method === 'nativeUpdate' ? 2 : 1);

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The text of each argument of a call, split on the commas that are not inside a bracket. `masked` and `kept` have the same offsets. */
function argumentsOf(masked: string, kept: string, open: number, close: number): string[] {
  const found: string[] = [];
  let depth = 0;
  let from = open + 1;
  for (let i = open + 1; i < close; i += 1) {
    const c = masked[i];
    if (c === '(' || c === '{' || c === '[') depth += 1;
    else if (c === ')' || c === '}' || c === ']') depth -= 1;
    else if (c === ',' && depth === 0) {
      found.push(kept.slice(from, i));
      from = i + 1;
    }
  }
  found.push(kept.slice(from, close));
  return found;
}

/** The compared fields of an entity that keep a shadow column: folded text, not encrypted (the compiler of `@bieberkit/data`). */
function comparedFields(entity: EntityDef<string>): string[] {
  return Object.entries(entity.fields)
    .filter(
      ([, def]) =>
        (def.kind === 'string' || def.kind === 'email') &&
        def.encrypted !== true &&
        (def.compare === 'ci' || def.compare === 'ci_ai'),
    )
    .map(([name]) => name);
}

/** Whether `argument` names the entity: its full name or its table as a string, or its class name as an identifier. */
function names(entity: EntityDef<string>, argument: string): boolean {
  const klass = entity.name.slice(entity.name.indexOf('.') + 1);
  return (
    new RegExp(`(['"\`])(?:${escape(entity.name)}|${escape(entity.table)})\\1`).test(argument) ||
    new RegExp(`(?<![\\w$.])${escape(klass)}(?![\\w$])`).test(argument)
  );
}

/** Whether the object text sets the property `name`, in the long form, the short form or as a string key. */
const sets = (data: string, name: string): boolean =>
  new RegExp(`(?<![\\w$.])(?:${escape(name)}|['"\`]${escape(name)}['"\`])\\s*(?=[:,}])`).test(data);

export const shadowWritesRule: Rule = {
  name: 'shadow-writes',
  summary:
    'A native write (nativeUpdate, insert) that sets a compared field and leaves its shadow column out is reported (DATA-21).',
  run: async ({ files, app }) => {
    const candidates = files.filter(isCode).filter((file) => matchesInCode(file.text, NATIVE_WRITE).length > 0);
    if (candidates.length === 0) return [];
    const { entities } = await app();
    const compared = entities
      .map((entity) => ({ entity, fields: comparedFields(entity) }))
      .filter(({ fields }) => fields.length > 0);
    if (compared.length === 0) return [];
    const found: Violation[] = [];
    for (const file of candidates) {
      const masked = maskCode(file.text);
      const kept = maskCode(file.text, { keepStrings: true });
      for (const call of matchesInCode(file.text, NATIVE_WRITE)) {
        const method = call[1] ?? '';
        const open = call.index + call[0].length - 1;
        const close = closingParen(masked, open);
        if (close === -1) continue;
        const args = argumentsOf(masked, kept, open, close);
        const target = args[0] ?? '';
        const data = args[dataIndex(method)] ?? '';
        for (const { entity, fields } of compared) {
          if (!names(entity, target)) continue;
          for (const field of fields) {
            if (!sets(data, field) || sets(data, `${field}Cmp`)) continue;
            found.push(
              violation(
                'shadow-writes',
                'BK_DATA_SHADOW_NATIVE_WRITE',
                file.path,
                lineAt(file.text, call.index),
                `${method} sets ${entity.name}.${field} and leaves its shadow column ${field}Cmp out, so lookups would use the old text.`,
                'Use bulkInsert and bulkUpdate from @bieberkit/data/orm, which keep the shadow columns right (DATA-21).',
              ),
            );
          }
        }
      }
    }
    return found;
  },
};
