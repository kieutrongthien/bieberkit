/**
 * BieberKit
 *
 * @file        tools/bundle-docs.ts
 * @description Writes the docs and the llms.txt that each package carries (spec section 22.1): node tools/bundle-docs.ts.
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

import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { bundleDocs, packagesOf } from './lib/bundle-docs.ts';

// Usage: node tools/bundle-docs.ts
// Run by `pnpm build` before the packages are built. The `docs/` folders are not committed: they are made from `docs/` of the repository,
// so that each tarball carries the text of its own version.

const ROOT = resolve(import.meta.dirname, '..');

for (const facts of packagesOf(ROOT)) rmSync(join(ROOT, facts.dir, 'docs'), { recursive: true, force: true });
const files = bundleDocs(ROOT);
for (const file of files) {
  mkdirSync(dirname(join(ROOT, file.path)), { recursive: true });
  writeFileSync(join(ROOT, file.path), file.content);
}
process.stdout.write(`docs:bundle wrote ${files.length} files\n`);
