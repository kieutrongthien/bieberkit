/**
 * BieberKit
 *
 * @file        packages/admin-core/src/inline.ts
 * @description The lines of a record that its form edits: where they start from, what is sent, what is wrong with them and how a conflict sees them (MOD-09, UI-11).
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

import { same } from './drafts.ts';
import { problemOf } from './validation.ts';
import type { ValueProblem } from './validation.ts';
import type { MetaEntity, MetaInline, Row } from './types.ts';

/** A line as a form holds it: the values of its fields, and the id of the line when it exists. */
export type Line = Record<string, unknown>;

/** The most lines that a record holds (MOD-09). */
export const MAX_LINES = 200;

/** The collections that a person may change: the user may make, change or remove lines, and the record may be written. */
export const editableInline = (entity: MetaEntity): readonly MetaInline[] =>
  (entity.inline ?? []).filter((inline) => inline.can.create || inline.can.update || inline.can.delete);

/** The lines that the form starts from: those of the row, with an id, or none. */
export function initialLines(entity: MetaEntity, row?: Row): Record<string, Line[]> {
  const out: Record<string, Line[]> = {};
  for (const inline of entity.inline ?? []) {
    const given = row?.[inline.name];
    out[inline.name] = Array.isArray(given)
      ? given.flatMap((line): Line[] =>
          typeof line === 'object' && line !== null && !Array.isArray(line)
            ? [Object.fromEntries(Object.entries(line))]
            : [],
        )
      : [];
  }
  return out;
}

const empty = (value: unknown): boolean => value === undefined || value === null || value === '';

/**
 * The lines as the body of a save: the fields of the form of each line that have a value (an empty one of an optional field is `null`
 * for a line that exists, so that it can be cleared), and the id of a line that exists. A collection that the form did not change is not
 * sent, so that a save of the other fields does not touch the lines (`changed` names the collections that were).
 */
export function linesBody(
  entity: MetaEntity,
  lines: Readonly<Record<string, readonly Line[]>>,
  changed: ReadonlySet<string>,
): Record<string, Row[]> {
  const body: Record<string, Row[]> = {};
  for (const inline of editableInline(entity)) {
    if (!changed.has(inline.name)) continue;
    body[inline.name] = (lines[inline.name] ?? []).map((line) => {
      const out: Record<string, unknown> = {};
      if (typeof line['id'] === 'string') out['id'] = line['id'];
      // A field that the person may only read is not sent: the server refuses a write of it, whatever its value.
      for (const field of inline.fields.filter((one) => !one.readOnly)) {
        const value = line[field.key];
        if (empty(value)) {
          if (typeof line['id'] === 'string' && !field.required) out[field.key] = null;
          continue;
        }
        out[field.key] = value;
      }
      return out;
    });
  }
  return body;
}

/** What is wrong with one line, by the key of the field, in the order of the fields. */
export function lineProblems(inline: MetaInline, line: Readonly<Line>): { key: string; problem: ValueProblem }[] {
  return inline.fields
    .filter((field) => !field.readOnly)
    .flatMap((field) => {
      const problem = problemOf(field, line[field.key]);
      return problem === undefined ? [] : [{ key: field.key, problem }];
    });
}

/** Whether the collection is changed from where it started: another number of lines, another id or another value. */
export function linesChanged(inline: MetaInline, start: readonly Line[], now: readonly Line[]): boolean {
  if (start.length !== now.length) return true;
  return now.some((line, at) => {
    const before = start[at];
    if (before === undefined || before['id'] !== line['id']) return true;
    return inline.fields.some((field) => !same(before[field.key], line[field.key]));
  });
}

/** What both sides changed in the lines. Without a `field` it is the line itself: `undefined` is the side that removed it. */
export interface LineConflict {
  readonly id: string;
  readonly field: string | undefined;
  readonly mine: unknown;
  readonly theirs: unknown;
}

/**
 * The three-way merge of the lines of one collection after a 412 (UI-18), as `reapply` does it for the fields of the record. `base` is
 * what the person opened, `mine` what the form holds and `theirs` the lines as they are now. The lines of the others stay, with their
 * version, and a change of mine is put on top. Nothing that one side did goes in silence: a line that I removed and others changed stays,
 * one that I changed and others removed comes back as a new line, and both are in `conflicts`.
 */
export function reapplyLines(
  inline: MetaInline,
  base: readonly Line[],
  mine: readonly Line[],
  theirs: readonly Line[],
): { lines: Line[]; conflicts: LineConflict[] } {
  const fields = inline.fields.filter((field) => !field.readOnly);
  const byId = (lines: readonly Line[]): Map<unknown, Line> =>
    new Map(lines.filter((line) => typeof line['id'] === 'string').map((line) => [line['id'], line]));
  const [started, held, now] = [byId(base), byId(mine), byId(theirs)];
  const changed = (from: Line, to: Line): boolean => fields.some((field) => !same(from[field.key], to[field.key]));
  const lines: Line[] = [];
  const conflicts: LineConflict[] = [];
  for (const their of theirs) {
    const id = String(their['id']);
    const start = started.get(id);
    const my = held.get(id);
    if (start === undefined) lines.push(their);
    else if (my === undefined) {
      if (!changed(start, their)) continue;
      lines.push(their);
      conflicts.push({ id, field: undefined, mine: undefined, theirs: their });
    } else {
      const line: Line = { ...their };
      for (const { key } of fields) {
        if (same(my[key], start[key])) continue;
        line[key] = my[key];
        if (!same(their[key], start[key]) && !same(their[key], my[key]))
          conflicts.push({ id, field: key, mine: my[key], theirs: their[key] });
      }
      lines.push(line);
    }
  }
  for (const my of mine) {
    const id = my['id'];
    if (typeof id !== 'string') lines.push(my);
    else if (!now.has(id) && changed(started.get(id) ?? {}, my)) {
      lines.push(Object.fromEntries(fields.map((field) => [field.key, my[field.key]])));
      conflicts.push({ id, field: undefined, mine: my, theirs: undefined });
    }
  }
  return { lines, conflicts };
}

/** The defaults of a new line. */
export const newLine = (inline: MetaInline): Line =>
  Object.fromEntries(
    inline.fields.filter((field) => field.default !== undefined).map((field) => [field.key, field.default]),
  );
