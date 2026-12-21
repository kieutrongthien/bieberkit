/**
 * BieberKit
 *
 * @file        packages/cli/src/processes.test.ts
 * @description Tests of realSpawn: a program that is teed prints to the terminal and to a file (the dev log that recent_logs reads).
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

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { realSpawn } from './processes.ts';

const folders: string[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

describe('MCP-04 a program that is teed', () => {
  it('MCP-04 prints to the terminal and keeps a copy of stdout and stderr in the file, which starts empty', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'bk-tee-'));
    folders.push(folder);
    const tee = join(folder, 'sub', 'dev.log');
    const out = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const err = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
    const script = join(folder, 'say.mjs');
    writeFileSync(script, "console.log('to stdout'); console.error('to stderr'); process.exit(3);");
    const code = await realSpawn(process.execPath, [script], { cwd: folder, tee }).exit;
    expect(code).toBe(3);
    expect(readFileSync(tee, 'utf8').split('\n').toSorted()).toEqual(['', 'to stderr', 'to stdout']);
    expect(out.mock.calls.flat().join('')).toContain('to stdout');
    expect(err.mock.calls.flat().join('')).toContain('to stderr');
  });
});
