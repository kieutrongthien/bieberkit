/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/screens/content-document.ts
 * @description Converts between Tiptap and the stored content format.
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

import { CONTENT_VERSION, ContentError } from '@bieberkit/content';
import type { Block, Content, ContentDocument, Inline, ListBody } from '@bieberkit/content';
import type { JSONContent } from '@tiptap/core';

function runsToEditor(runs: readonly Inline[]): JSONContent[] {
  return runs.flatMap(({ text, marks = [], href }) => {
    if (text === '') return [];
    return [
      {
        type: 'text',
        text,
        marks: [...marks.map((type) => ({ type })), ...(href === undefined ? [] : [{ type: 'link', attrs: { href } }])],
      },
    ];
  });
}

function paragraph(runs: readonly Inline[]): JSONContent {
  return { type: 'paragraph', content: runsToEditor(runs) };
}

function listToEditor(list: ListBody): JSONContent {
  return {
    type: list.ordered ? 'orderedList' : 'bulletList',
    content: list.items.map((item) => ({
      type: 'listItem',
      content: [paragraph(item.content), ...(item.list === undefined ? [] : [listToEditor(item.list)])],
    })),
  };
}

function blockToEditor(block: Block): JSONContent {
  switch (block.type) {
    case 'paragraph':
      return paragraph(block.content);
    case 'heading':
      return { type: 'heading', attrs: { level: block.level }, content: runsToEditor(block.content) };
    case 'quote':
      return { type: 'blockquote', attrs: { cite: block.cite }, content: [paragraph(block.content)] };
    case 'list':
      return listToEditor(block);
    case 'table':
      return {
        type: 'table',
        content: block.rows.map((row, index) => ({
          type: 'tableRow',
          content: row.map((cell) => ({
            type: block.header && index === 0 ? 'tableHeader' : 'tableCell',
            content: [paragraph(cell)],
          })),
        })),
      };
    default:
      return { type: 'bkBlock', attrs: { block } };
  }
}

export function toEditor(document: ContentDocument): JSONContent {
  return { type: 'doc', content: document.blocks.map(blockToEditor) };
}

function incompatible(node: JSONContent, path: string): never {
  throw new ContentError('CONTENT_INVALID', [
    { path, message: 'Unsupported editor node or structure: ' + (node.type ?? '') },
  ]);
}

function attribute(node: JSONContent, name: string): unknown {
  return node.attrs?.[name];
}

function runsFromEditor(node: JSONContent, path: string): unknown[] {
  return (node.content ?? []).map((run, index) => {
    const runPath = path + '.' + String(index);
    if (run.type !== 'text' || typeof run.text !== 'string') return incompatible(run, runPath);
    const marks = run.marks ?? [];
    const link = marks.find((mark) => mark.type === 'link');
    const styles = marks.filter((mark) => mark.type !== 'link').map((mark) => mark.type);
    return {
      text: run.text,
      ...(styles.length === 0 ? {} : { marks: styles }),
      ...(link === undefined ? {} : { href: attribute(link, 'href') }),
    };
  });
}

function paragraphIn(node: JSONContent, path: string): JSONContent {
  const held = node.content?.[0];
  if (held?.type !== 'paragraph') return incompatible(node, path);
  return held;
}

function listFromEditor(node: JSONContent, path: string): unknown {
  if (node.type !== 'orderedList' && node.type !== 'bulletList') return incompatible(node, path);
  const start = attribute(node, 'start');
  if (start !== undefined && start !== 1) return incompatible(node, path);

  return {
    ordered: node.type === 'orderedList',
    items: (node.content ?? []).map((item, index) => {
      const itemPath = path + '.items.' + String(index);
      if (item.type !== 'listItem' || (item.content?.length ?? 0) > 2) return incompatible(item, itemPath);
      const nested = item.content?.[1];
      return {
        content: runsFromEditor(paragraphIn(item, itemPath), itemPath),
        ...(nested === undefined ? {} : { list: listFromEditor(nested, itemPath) }),
      };
    }),
  };
}

function tableFromEditor(node: JSONContent, path: string): unknown {
  const header = node.content?.[0]?.content?.[0]?.type === 'tableHeader';
  return {
    type: 'table',
    header,
    rows: (node.content ?? []).map((row, index) => {
      if (row.type !== 'tableRow') return incompatible(row, path);
      return (row.content ?? []).map((cell) => {
        const kind = header && index === 0 ? 'tableHeader' : 'tableCell';
        if (
          cell.type !== kind ||
          cell.content?.length !== 1 ||
          (attribute(cell, 'colspan') ?? 1) !== 1 ||
          (attribute(cell, 'rowspan') ?? 1) !== 1
        )
          return incompatible(cell, path);
        return runsFromEditor(paragraphIn(cell, path), path);
      });
    }),
  };
}

function blockFromEditor(node: JSONContent, path: string): unknown {
  switch (node.type) {
    case 'paragraph':
      return { type: 'paragraph', content: runsFromEditor(node, path) };
    case 'heading':
      return { type: 'heading', level: attribute(node, 'level'), content: runsFromEditor(node, path) };
    case 'blockquote': {
      if (node.content?.length !== 1) return incompatible(node, path);
      const cite = attribute(node, 'cite');
      return {
        type: 'quote',
        content: runsFromEditor(paragraphIn(node, path), path),
        ...(cite == null ? {} : { cite }),
      };
    }
    case 'orderedList':
    case 'bulletList': {
      const list = listFromEditor(node, path);
      if (typeof list !== 'object' || list === null) return incompatible(node, path);
      return { ...list, type: 'list' };
    }
    case 'table':
      return tableFromEditor(node, path);
    case 'bkBlock':
      return attribute(node, 'block');
    default:
      return incompatible(node, path);
  }
}

export function fromEditor(tree: JSONContent, content: Content): ContentDocument {
  if (tree.type !== 'doc') return incompatible(tree, 'blocks');
  return content.parse({
    version: CONTENT_VERSION,
    blocks: (tree.content ?? []).map((block, index) => blockFromEditor(block, 'blocks[' + String(index) + ']')),
  });
}

const WORDS = new Intl.Segmenter(undefined, { granularity: 'word' });

/** The words and the characters of the text of a document. A character is a code point, and a space or a line break is not one. */
export function countText(text: string): { readonly words: number; readonly characters: number } {
  let words = 0;
  for (const part of WORDS.segment(text)) if (part.isWordLike === true) words += 1;
  return { words, characters: Array.from(text.replace(/\s/g, '')).length };
}
