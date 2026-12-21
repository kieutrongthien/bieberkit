/**
 * BieberKit
 *
 * @file        registry/admin/src/blocks/approval-panel/decision.ts
 * @description What the approval panel asks of a person before a move, as functions that need no React: which texts a move needs, and the body that it sends (MOD-06).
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

import type { MetaTransition } from '@bieberkit/admin-core';

export type Tone = 'primary' | 'danger' | 'default';

/** `approve` is the main move and `reject` the one that asks for care. A move of another name is plain. */
export function toneOf(name: string): Tone {
  if (name === 'approve') return 'primary';
  if (name === 'reject') return 'danger';
  return 'default';
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The texts that a move asks for: the required properties of its input that are text, in the order that the schema lists them. */
export function askedKeys(transition: Pick<MetaTransition, 'input'>): string[] {
  const schema = transition.input;
  if (schema === undefined || !isRecord(schema['properties'])) return [];
  const required = Array.isArray(schema['required']) ? schema['required'] : [];
  return Object.entries(schema['properties']).flatMap(([key, property]) =>
    required.includes(key) && isRecord(property) && property['type'] === 'string' ? [key] : [],
  );
}

/** The keys that are still empty, once the spaces at the ends are gone. */
export function missingKeys(keys: readonly string[], values: Readonly<Record<string, string>>): string[] {
  return keys.filter((key) => (values[key] ?? '').trim() === '');
}

/** The body of the move: the texts, trimmed. A move that asks for nothing sends nothing. */
export function inputOf(
  keys: readonly string[],
  values: Readonly<Record<string, string>>,
): Record<string, string> | undefined {
  if (keys.length === 0) return undefined;
  return Object.fromEntries(keys.map((key) => [key, (values[key] ?? '').trim()]));
}
