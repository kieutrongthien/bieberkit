/**
 * BieberKit
 *
 * @file        packages/content/src/field.ts
 * @description Defines a custom field for versioned JSON content.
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

import * as z from 'zod/mini';
import { createContent } from './content.ts';
import type { Content } from './content.ts';
import { ContentError } from './errors.ts';
import { CONTENT_VERSION } from './types.ts';
import type { ContentDocument } from './types.ts';
import { MAX_BLOCKS } from './validate.ts';

export interface ContentFieldOptions {
  readonly column: { readonly type: 'json' };
  readonly jsonSchema: Readonly<Record<string, unknown>>;
  readonly zod: z.ZodMiniType<ContentDocument>;
  readonly tsType: string;
  readonly admin: { readonly widget: 'content' };
}

/** Options for f.custom() that store only a valid BieberKit document in a JSON column. */
export function contentFieldOptions(content: Content = createContent()): ContentFieldOptions {
  return {
    column: { type: 'json' },
    jsonSchema: {
      type: 'object',
      required: ['version', 'blocks'],
      additionalProperties: false,
      properties: {
        version: { type: 'integer', const: CONTENT_VERSION },
        blocks: {
          type: 'array',
          maxItems: MAX_BLOCKS,
          items: {
            type: 'object',
            properties: { type: { type: 'string' } },
            required: ['type'],
            additionalProperties: true,
          },
        },
      },
    },
    zod: z.custom<ContentDocument>(
      (input) => {
        try {
          content.parse(input);
          return true;
        } catch (error) {
          if (error instanceof ContentError) return false;
          throw error;
        }
      },
      { error: 'Enter a valid block content document.' },
    ),
    tsType: '{ version: 1; blocks: { type: string; [key: string]: unknown }[] }',
    admin: { widget: 'content' },
  };
}
