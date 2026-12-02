/**
 * BieberKit
 *
 * @file        packages/content/src/module-blocks.ts
 * @description Declares and validates module content blocks (CNT-01).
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

/// <reference types="node" />

import type { ModuleDef } from '@bieberkit/core';
import type { Content } from './content.ts';
import { ContentError } from './errors.ts';
import type { BlockDef } from './types.ts';
export { defineBlock } from './content.ts';
export type { Content } from './content.ts';
export type { BlockDef } from './types.ts';

declare module '@bieberkit/core' {
  interface ModuleContributions {
    readonly blocks?: readonly BlockDef[];
  }

  interface ServiceRegistry {
    readonly content: Content;
  }
}

function isBlock(value: unknown): value is BlockDef {
  if (typeof value !== 'object' || value === null || !('type' in value) || !('schema' in value)) return false;
  const schema = value.schema;
  return (
    typeof value.type === 'string' &&
    typeof schema === 'object' &&
    schema !== null &&
    '_zod' in schema &&
    'render' in value &&
    typeof value.render === 'function'
  );
}

/** Collects the blocks of a module and checks that the module owns each name. */
export function moduleContentBlocks(module: ModuleDef): readonly BlockDef[] {
  const blocks = module.contributions['blocks'];
  if (blocks === undefined) return [];
  if (!Array.isArray(blocks) || !blocks.every(isBlock)) {
    throw new ContentError('CONTENT_BLOCK_INVALID', [
      { path: module.name, message: 'Declare content blocks with defineBlock.' },
    ]);
  }
  for (const block of blocks) {
    if (!block.type.startsWith(module.name + '.')) {
      throw new ContentError('CONTENT_BLOCK_INVALID', [
        { path: block.type, message: 'Use the module namespace ' + module.name + '.' },
      ]);
    }
  }
  return blocks;
}
