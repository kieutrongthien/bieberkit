/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/lib/media-picker.test.ts
 * @description The calls and rules of the picture picker of the editor: which files are offered, and which address a page may keep.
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

import { createAdminClient } from '@bieberkit/admin-core';
import { describe, expect, it } from 'vitest';
import { pictureAddress, pictureQuery, readPicture, usableAddress } from './media-picker.ts';

const row = { id: 'a1', kind: 'image', status: 'ready', visibility: 'public', filename: 'sea.jpg', alt: 'The sea' };

describe('CMS-UX-04 the picture picker of the editor', () => {
  it('offers the pictures that are ready and public, and nothing else', () => {
    expect(readPicture(row)).toEqual({ id: 'a1', filename: 'sea.jpg', alt: 'The sea' });
    expect(readPicture({ ...row, visibility: 'private' })).toBeUndefined();
    expect(readPicture({ ...row, status: 'pending' })).toBeUndefined();
    expect(readPicture({ ...row, kind: 'document' })).toBeUndefined();
    expect(readPicture({ ...row, id: 1 })).toBeUndefined();
  });

  it('asks the library for those pictures, by name when a person searches', () => {
    expect(pictureQuery('')).toEqual({ kind: 'image', status: 'ready', visibility: 'public', pageSize: 12 });
    expect(pictureQuery('  sea ')).toEqual({
      kind: 'image',
      status: 'ready',
      visibility: 'public',
      pageSize: 12,
      q: 'sea',
    });
  });

  it('keeps an address that a page may show: https, or a path of this site', () => {
    expect(usableAddress('https://cdn.example.test/sea.jpg')).toBe(true);
    expect(usableAddress('/media/sea.jpg')).toBe(true);
    expect(usableAddress('http://cdn.example.test/sea.jpg')).toBe(false);
    expect(usableAddress('//cdn.example.test/sea.jpg')).toBe(false);
    expect(usableAddress('javascript:alert(1)')).toBe(false);
    expect(usableAddress('')).toBe(false);
  });

  it('reads the address of a file from the library', async () => {
    const urls: string[] = [];
    const client = createAdminClient({
      baseUrl: 'https://admin.example.test',
      fetch: async (input) => {
        urls.push(new URL(input instanceof Request ? input.url : input).pathname);
        return Response.json({ url: 'https://cdn.example.test/sea.jpg' });
      },
    });
    await expect(pictureAddress(client, 'a1')).resolves.toBe('https://cdn.example.test/sea.jpg');
    expect(urls).toEqual(['/api/v1/media/media/a1/url']);
  });
});
