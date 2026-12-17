/**
 * BieberKit
 *
 * @file        tools/lib/spec.ts
 * @description Finds requirement IDs and numbered sections in the spec and the module specs, so a reader need not open a whole file.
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

export interface SpecDoc {
  /** Path from the repository root. */
  readonly path: string;
  readonly text: string;
}

export type SpecQuery =
  | { readonly kind: 'id'; readonly id: string }
  | { readonly kind: 'section'; readonly number: string };

export interface Definition {
  readonly path: string;
  /** Line number, counted from 1. */
  readonly line: number;
  /** The heading the definition sits under, without its `#` marks. */
  readonly section: string | undefined;
  readonly text: string;
}

export interface Reference {
  readonly path: string;
  readonly line: number;
  readonly text: string;
}

export interface Section {
  readonly line: number;
  readonly text: string;
}

const ID = /^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-[0-9]+$/;
const SECTION_NUMBER = /^§?([0-9]+(?:\.[0-9]+)*)$/;
const HEADING = /^(#{1,6}) (.*)$/;

/** Reads a command-line argument as a requirement ID (`MOD-16`) or a section number (`7.4`, `§7.4`). */
export function parseQuery(input: string): SpecQuery | undefined {
  const upper = input.trim().toUpperCase();
  if (ID.test(upper)) return { kind: 'id', id: upper };
  const section = SECTION_NUMBER.exec(input.trim());
  if (section?.[1] !== undefined) return { kind: 'section', number: section[1] };
  return undefined;
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Matches the ID on its own: not the end of `CMS-UX-02` for `UX-02`, nor the start of `MOD-16` for `MOD-1`. */
function mention(id: string): RegExp {
  return new RegExp(`(?<![A-Za-z0-9-])${escape(id)}(?![A-Za-z0-9])`);
}

function definitionLine(id: string): RegExp {
  return new RegExp(`^- \\*\\*${escape(id)}\\*\\*`);
}

/** Where the ID is defined, as a `- **ID** text` item, in each document. */
export function findDefinitions(docs: readonly SpecDoc[], id: string): Definition[] {
  const start = definitionLine(id);
  const found: Definition[] = [];
  for (const doc of docs) {
    const lines = doc.text.split('\n');
    let section: string | undefined;
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index] ?? '';
      const heading = HEADING.exec(line);
      if (heading !== null) section = heading[2];
      if (!start.test(line)) continue;
      const text = [line];
      // An item goes on over indented lines until a blank line or the next item.
      while (index + 1 < lines.length && /^\s+\S/.test(lines[index + 1] ?? '')) text.push(lines[++index] ?? '');
      found.push({ path: doc.path, line: index - text.length + 2, section, text: text.join('\n') });
    }
  }
  return found;
}

/** The lines that mention the ID and do not define it. */
export function findReferences(docs: readonly SpecDoc[], id: string): Reference[] {
  const named = mention(id);
  const defines = definitionLine(id);
  const found: Reference[] = [];
  for (const doc of docs) {
    doc.text.split('\n').forEach((text, index) => {
      if (named.test(text) && !defines.test(text)) found.push({ path: doc.path, line: index + 1, text: text.trim() });
    });
  }
  return found;
}

/** A numbered section, from its heading to the next heading of the same or a higher level. */
export function findSection(doc: SpecDoc, number: string): Section | undefined {
  const lines = doc.text.split('\n');
  const own = new RegExp(`^(#{1,6}) ${escape(number)}\\.? `);
  const start = lines.findIndex((line) => own.test(line));
  if (start === -1) return undefined;
  const level = own.exec(lines[start] ?? '')?.[1]?.length ?? 1;
  let end = start + 1;
  while (end < lines.length) {
    const heading = HEADING.exec(lines[end] ?? '');
    if (heading?.[1] !== undefined && heading[1].length <= level) break;
    end++;
  }
  return { line: start + 1, text: lines.slice(start, end).join('\n').trimEnd() };
}

export interface OpenItem {
  /** The heading of the milestone, without its `#` marks. */
  readonly milestone: string;
  readonly line: number;
  /** **[M]** maintainer only, **[D]** maintainer-designed area. */
  readonly tag: 'M' | 'D' | undefined;
  readonly text: string;
}

const OPEN_ITEM = /^\s*- \[ \] (?:\*\*\[([MD])\]\*\* )?(.*)$/;

/** The unticked items of the roadmap, each with the milestone it sits under. */
export function openRoadmapItems(doc: SpecDoc): OpenItem[] {
  const items: OpenItem[] = [];
  let milestone = '';
  doc.text.split('\n').forEach((line, index) => {
    const heading = HEADING.exec(line);
    if (heading?.[2] !== undefined) milestone = heading[2];
    const item = OPEN_ITEM.exec(line);
    if (item === null) return;
    const tag = item[1] === 'M' || item[1] === 'D' ? item[1] : undefined;
    items.push({ milestone, line: index + 1, tag, text: item[2] ?? '' });
  });
  return items;
}
