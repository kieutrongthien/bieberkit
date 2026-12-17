/**
 * BieberKit
 *
 * @file        tools/lib/claude-hook.test.ts
 * @description Tests the reading of a Claude Code hook payload and the choice of the files that the format hook formats.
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
import { formattable, hookFilePath } from './claude-hook.ts';

describe('hookFilePath', () => {
  it('reads the file path of an Edit or Write payload', () => {
    expect(hookFilePath({ tool_input: { file_path: '/repo/a.ts' } })).toBe('/repo/a.ts');
  });

  it('gives undefined for a payload without a file path', () => {
    expect(hookFilePath({ tool_input: {} })).toBeUndefined();
    expect(hookFilePath({ tool_input: { file_path: 3 } })).toBeUndefined();
    expect(hookFilePath('nonsense')).toBeUndefined();
    expect(hookFilePath(null)).toBeUndefined();
  });
});

describe('formattable', () => {
  it('formats the kinds oxfmt handles', () => {
    for (const path of [
      'packages/core/src/a.ts',
      'a.tsx',
      'b.mjs',
      'c.json',
      'docs/x.md',
      '.github/x.yml',
      'site.css',
    ]) {
      expect(formattable(path)).toBe(true);
    }
  });

  it('leaves every other kind alone', () => {
    for (const path of ['tools/bootstrap.sh', 'Dockerfile', 'migrations/1.sql', 'LICENSE', 'image.png']) {
      expect(formattable(path)).toBe(false);
    }
  });
});
