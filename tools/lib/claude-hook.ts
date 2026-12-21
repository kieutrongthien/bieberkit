/**
 * BieberKit
 *
 * @file        tools/lib/claude-hook.ts
 * @description Reads the file path of a Claude Code hook payload, and says which files the format hook formats.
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

/** The extensions that oxfmt formats in this repository. */
const FORMATTED: ReadonlySet<string> = new Set([
  'ts',
  'tsx',
  'mts',
  'cts',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'json',
  'jsonc',
  'md',
  'mdx',
  'css',
  'yaml',
  'yml',
  'html',
]);

/** The `tool_input.file_path` of a PostToolUse payload of Edit, Write or MultiEdit. */
export function hookFilePath(payload: unknown): string | undefined {
  const input =
    typeof payload === 'object' && payload !== null && 'tool_input' in payload ? payload.tool_input : undefined;
  const path = typeof input === 'object' && input !== null && 'file_path' in input ? input.file_path : undefined;
  return typeof path === 'string' && path !== '' ? path : undefined;
}

/** Whether oxfmt formats a file of this kind. */
export function formattable(path: string): boolean {
  const name = path.split('/').pop() ?? '';
  const dot = name.lastIndexOf('.');
  return dot > 0 && FORMATTED.has(name.slice(dot + 1).toLowerCase());
}
