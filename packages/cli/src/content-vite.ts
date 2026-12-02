/**
 * BieberKit
 *
 * @file        packages/cli/src/content-vite.ts
 * @description Provides enabled plugins’ portable content blocks to Vite (CNT-01).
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

import { resolve, sep } from 'node:path';
import { loadProject } from '@bieberkit/server';
import type { Plugin } from 'vite';

const id = 'virtual:bieberkit/content-blocks';
const resolved = '\0' + id;

/** Bundles only the portable entries of the enabled plugins, in boot order. */
export function bieberkitContent(): Plugin {
  let root = process.cwd();
  return {
    name: 'bieberkit-content',
    configResolved(config) {
      root = resolve(config.root);
    },
    resolveId(source) {
      return source === id ? resolved : null;
    },
    async load(source) {
      if (source !== resolved) return null;
      const { contentEntries } = await loadProject(root);
      const names = contentEntries.map((_entry, index) => `blocks${String(index)}`);
      const imports = contentEntries.map(
        (entry, index) => `import { blocks as ${names[index]} } from ${JSON.stringify(entry.split(sep).join('/'))};`,
      );
      return `${imports.join('\n')}\nexport const blocks = [${names.map((name) => '...' + name).join(', ')}];\n`;
    },
  };
}
