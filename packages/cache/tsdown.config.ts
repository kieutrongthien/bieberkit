/**
 * BieberKit
 *
 * @file        packages/cache/tsdown.config.ts
 * @description Build configuration for @bieberkit/cache: ESM output with declarations.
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

import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    bentocache: 'src/adapters/bentocache/index.ts',
    testing: 'src/testing/index.ts',
    'purge-webhook': 'src/adapters/purge-webhook/index.ts',
    'purge-cloudflare': 'src/adapters/purge-cloudflare/index.ts',
  },
  format: 'esm',
  platform: 'node',
  target: 'node24.12',
  dts: true,
  fixedExtension: false,
  clean: true,
});
