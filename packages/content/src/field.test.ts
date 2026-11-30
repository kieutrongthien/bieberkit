/**
 * BieberKit
 *
 * @file        packages/content/src/field.test.ts
 * @description Checks the Zod schema and metadata of a stored content field.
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

import { describe, expect, it } from 'vitest';
import { contentFieldOptions } from './index.ts';

describe('CNT-01 stored content field', () => {
  it('provides JSON column metadata, the lazy widget and the strict document validator', () => {
    const field = contentFieldOptions();
    expect(field).toMatchObject({ column: { type: 'json' }, admin: { widget: 'content' } });
    const value = { version: 1, blocks: [{ type: 'paragraph', content: [{ text: 'Tiếng Việt' }] }] };
    expect(field.zod.safeParse(value)).toEqual({ success: true, data: value });
    for (const blocks of [
      [{ type: 'html', html: '<p>unsafe</p>' }],
      [{ type: 'cta', href: 'javascript:bad', label: 'See details' }],
    ]) {
      expect(field.zod.safeParse({ version: 1, blocks }).success).toBe(false);
    }
  });
});
