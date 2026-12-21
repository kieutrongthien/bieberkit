/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/screens/content-extensions.ts
 * @description Configures the Tiptap schema to edit stored BieberKit blocks.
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

import { Extension, Node } from '@tiptap/core';
import type { Editor, Extensions } from '@tiptap/core';
import { createTable, TableCell, TableHeader, TableKit } from '@tiptap/extension-table';
import type { Node as ProseNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { StarterKit } from '@tiptap/starter-kit';

export const contentBlock: Node = Node.create({
  name: 'bkBlock',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes: () => ({ block: { default: null, rendered: false } }),
  renderHTML: () => ['div', { 'data-content-block': '' }],
});

const quote = Node.create({
  name: 'blockquote',
  group: 'block',
  content: 'paragraph',
  defining: true,
  addAttributes: () => ({ cite: { default: null, rendered: false } }),
  parseHTML: () => [{ tag: 'blockquote' }],
  renderHTML: () => ['blockquote', 0],
});

/** A document of one empty paragraph: what an editor shows before anything is written. */
export function isBlankDocument(doc: ProseNode): boolean {
  const only = doc.childCount === 1 ? doc.firstChild : null;
  return only !== null && only.type.name === 'paragraph' && only.content.size === 0;
}

/**
 * Says what the empty editor is for, in the first paragraph, while a person may write in it. The text is asked when it is drawn, so
 * that it follows the language of the admin.
 */
export function contentPlaceholder(text: () => string): Extension {
  return Extension.create({
    name: 'bkPlaceholder',
    addProseMirrorPlugins() {
      const { editor } = this;
      return [
        new Plugin({
          key: new PluginKey('bkPlaceholder'),
          props: {
            decorations: ({ doc }) =>
              editor.isEditable && isBlankDocument(doc) && doc.firstChild !== null
                ? DecorationSet.create(doc, [
                    Decoration.node(0, doc.firstChild.nodeSize, {
                      class: 'bk-editor-empty',
                      'data-placeholder': text(),
                    }),
                  ])
                : null,
          },
        }),
      ];
    },
  });
}

export function contentExtensions(block: Node = contentBlock): Extensions {
  return [
    StarterKit.configure({
      blockquote: false,
      codeBlock: false,
      hardBreak: false,
      heading: { levels: [2, 3, 4, 5, 6] },
      horizontalRule: false,
      link: { openOnClick: false },
      trailingNode: false,
      underline: false,
    }),
    quote,
    TableKit.configure({ table: { renderWrapper: true }, tableCell: false, tableHeader: false }),
    TableCell.extend({ content: 'paragraph' }),
    TableHeader.extend({ content: 'paragraph' }),
    block,
  ];
}

export function insertContentTable(editor: Editor): void {
  editor
    .chain()
    .command(({ tr }) => {
      // The stored document only supports tables at its top level.
      const { $to } = tr.selection;
      const position = $to.depth === 0 ? $to.pos : $to.after(1);
      tr.insert(position, createTable(editor.schema, 3, 2, true));
      tr.setSelection(TextSelection.near(tr.doc.resolve(position + 1), 1));
      return true;
    })
    .focus()
    .scrollIntoView()
    .run();
}
