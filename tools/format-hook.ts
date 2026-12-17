/**
 * BieberKit
 *
 * @file        tools/format-hook.ts
 * @description Claude Code PostToolUse hook that formats the one file the agent just wrote, so the format gate does not fail later.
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

// Reads the hook payload from stdin and runs oxfmt on that file only, from the repository root, so the ignorePatterns of
// .oxfmtrc.json still apply. It never blocks the agent: it always exits 0, and a formatter error is one line on stderr.
//
// Usage (in .claude/settings.json): node "$CLAUDE_PROJECT_DIR/tools/format-hook.ts"

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { formattable, hookFilePath } from './lib/claude-hook.ts';

const ROOT = resolve(import.meta.dirname, '..');
const OXFMT = resolve(ROOT, 'node_modules/.bin/oxfmt');

function main(): void {
  let path: string | undefined;
  try {
    path = hookFilePath(JSON.parse(readFileSync(0, 'utf8')));
  } catch {
    return;
  }
  if (path === undefined) return;
  const rel = relative(ROOT, isAbsolute(path) ? path : resolve(ROOT, path))
    .split(sep)
    .join('/');
  if (rel.startsWith('..') || rel.split('/').includes('node_modules') || !formattable(rel)) return;
  if (!existsSync(resolve(ROOT, rel)) || !existsSync(OXFMT)) return;
  const result = spawnSync(OXFMT, ['--no-error-on-unmatched-pattern', rel], { cwd: ROOT, encoding: 'utf8' });
  if (result.status !== 0) {
    const reason = (result.stderr || result.stdout || String(result.error ?? '')).trim().split('\n')[0] ?? '';
    process.stderr.write(`format-hook: oxfmt could not format ${rel}: ${reason}\n`);
  }
}

main();
