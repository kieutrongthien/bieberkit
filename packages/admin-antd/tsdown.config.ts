/**
 * BieberKit
 *
 * @file        packages/admin-antd/tsdown.config.ts
 * @description Build configuration for @bieberkit/admin-antd: ESM output with declarations.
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
  entry: { index: 'src/index.ts', 'content-editor': 'src/screens/ContentEditor.tsx' },
  // One file for each source file, in `dist`: the build of a project splits them into chunks and drops what it does not use.
  // The styles, the logo and the font stay imports, which that build resolves.
  unbundle: true,
  outDir: 'dist',
  deps: { neverBundle: [/\.css$/, /\.svg$/, /^@fontsource\//] },
  copy: [
    { from: 'src/app/app.css', to: 'dist/app' },
    { from: 'src/app/app.d.css.ts', to: 'dist/app' },
    { from: 'src/app/assets/logo.svg', to: 'dist/app/assets' },
  ],
  format: 'esm',
  platform: 'browser',
  target: 'es2024',
  dts: true,
  fixedExtension: false,
  clean: true,
});
