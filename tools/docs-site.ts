/**
 * BieberKit
 *
 * @file        tools/docs-site.ts
 * @description Writes the generated pages of the documentation site from docs/: node tools/docs-site.ts.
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
import { GENERATED_FOLDERS, siteContent } from './lib/docs-site.ts';

// Usage: node tools/docs-site.ts
// Run by `pnpm --filter @bieberkit/docs-site site:build`. The pages are not committed: `docs/` is the source (ADR 0006).

const ROOT = resolve(import.meta.dirname, '..');

for (const folder of GENERATED_FOLDERS) rmSync(join(ROOT, folder), { recursive: true, force: true });
const pages = siteContent(ROOT);
for (const page of pages) {
  mkdirSync(dirname(join(ROOT, page.path)), { recursive: true });
  writeFileSync(join(ROOT, page.path), page.content);
}
process.stdout.write(`docs-site wrote ${pages.length} pages\n`);
