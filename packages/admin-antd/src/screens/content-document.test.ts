/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/screens/content-document.test.ts
 * @description Checks round trips between Tiptap and the stored content format.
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

import { contentFieldOptions, createContent, defineBlock } from '@bieberkit/content';
import { getSchema } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { countText, fromEditor, toEditor } from './content-document.ts';
import { contentExtensions, isBlankDocument } from './content-extensions.ts';

const content = createContent();

describe('CNT-04 document conversion', () => {
  it('preserves Vietnamese text, inline marks, nested lists, table cells and atomic blocks', () => {
    const runs = [{ text: 'Tiếng Việt có dấu', marks: ['bold', 'italic'], href: '/vi/' }];
    const stored = content.parse({
      version: 1,
      blocks: [
        { type: 'heading', level: 2, content: runs },
        { type: 'paragraph', content: [{ text: 'thương mại' }] },
        { type: 'quote', cite: 'Nguyễn', content: [{ text: 'đường' }] },
        {
          type: 'list',
          ordered: true,
          items: [{ content: runs, list: { ordered: false, items: [{ content: [{ text: 'nguyễn' }] }] } }],
        },
        { type: 'table', header: true, rows: [[runs], [[{ text: 'thương mại' }]]] },
        { type: 'image', image: { src: '/photo.png', alt: 'Ảnh' }, caption: 'Ảnh minh họa' },
        { type: 'gallery', images: [{ src: '/photo.png', alt: 'Ảnh' }] },
        { type: 'video', url: 'https://youtu.be/dQw4w9WgXcQ', title: 'Video' },
        { type: 'cta', label: 'Xem thêm', href: '/vi/about', text: 'Chi tiết' },
      ],
    });
    const tree = toEditor(stored);
    expect(tree.content?.map(({ type }) => type)).toEqual([
      'heading',
      'paragraph',
      'blockquote',
      'orderedList',
      'table',
      'bkBlock',
      'bkBlock',
      'bkBlock',
      'bkBlock',
    ]);
    const node = getSchema(contentExtensions()).nodeFromJSON(tree);
    node.check();
    expect(fromEditor(node.toJSON(), content)).toEqual(stored);
  });

  it('validates links after editing the JSON tree', () => {
    const tree = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'unsafe link', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] },
          ],
        },
      ],
    };
    expect(() => fromEditor(tree, content)).toThrow('href');
  });

  it('rejects unsupported structure instead of silently dropping rich content', () => {
    expect(() => fromEditor({ type: 'doc', content: [{ type: 'unknown' }] }, content)).toThrow('unknown');
  });

  it('round trips a document with no blocks', () => {
    expect(fromEditor(toEditor({ version: 1, blocks: [] }), content)).toEqual({ version: 1, blocks: [] });
  });

  it('preserves the payload of a registered custom atomic block through the editor schema', () => {
    const withCustom = createContent({
      blocks: [
        defineBlock({
          type: 'news.card',
          schema: contentFieldOptions().zod,
          render: () => ({ tag: 'section', children: ['Custom card'] }),
        }),
      ],
    });
    const stored = withCustom.parse({
      version: 1,
      blocks: [
        {
          type: 'news.card',
          data: { version: 1, blocks: [{ type: 'paragraph', content: [{ text: 'Nội dung' }] }] },
        },
      ],
    });
    const node = getSchema(contentExtensions()).nodeFromJSON(toEditor(stored));
    node.check();
    expect(fromEditor(node.toJSON(), withCustom)).toEqual(stored);
  });
});

describe('CMS-UX-04 the count under the editor', () => {
  it('CMS-UX-04 counts the words and the characters that a person wrote, in any script', () => {
    expect(countText('')).toEqual({ words: 0, characters: 0 });
    expect(countText('   \n ')).toEqual({ words: 0, characters: 0 });
    expect(countText('Hello big world')).toEqual({ words: 3, characters: 13 });
    expect(countText('Xin chào bạn')).toEqual({ words: 3, characters: 10 });
    expect(countText('你好 世界').words).toBe(2);
  });

  it('CMS-UX-04 a character is a code point, and a line break is not a character', () => {
    expect(countText('a\nb').characters).toBe(2);
    expect(countText('😀😀').characters).toBe(2);
  });
});

describe('CMS-UX-04 the empty editor says what it is for', () => {
  const schema = getSchema(contentExtensions());
  const doc = (children: unknown[]) => schema.nodeFromJSON({ type: 'doc', content: children });

  it('is blank for one empty paragraph and for nothing else', () => {
    expect(isBlankDocument(doc([{ type: 'paragraph' }]))).toBe(true);
    expect(isBlankDocument(doc([{ type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] }]))).toBe(false);
    expect(isBlankDocument(doc([{ type: 'paragraph' }, { type: 'paragraph' }]))).toBe(false);
    expect(isBlankDocument(doc([{ type: 'heading', attrs: { level: 2 } }]))).toBe(false);
  });
});
