#!/usr/bin/env node
/**
 * BieberKit
 *
 * @file        packages/create/src/bin.ts
 * @description The create-bieberkit executable: makes a project from its arguments and ends the process with the exit code.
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

import { createCommand } from './commands/create.ts';
import { createRunner } from './kit/run.ts';
import { terminalPrompts } from './kit/terminal.ts';
import { packageName } from './index.ts';

const run = createRunner({ name: packageName, version: '0.0.0', commands: [createCommand()], single: 'create' });

process.exitCode = await run(process.argv.slice(2), {
  stdout: (text) => void process.stdout.write(text),
  stderr: (text) => void process.stderr.write(text),
  cwd: process.cwd(),
  // The streams follow NO_COLOR and FORCE_COLOR, and a pipe or a log has no colour.
  color: process.stdout.isTTY && process.stderr.isTTY && process.stdout.hasColors() && process.stderr.hasColors(),
  ...(process.stdout.isTTY && process.stdout.columns >= 40 ? { columns: process.stdout.columns } : {}),
  ...(process.stdin.isTTY ? { prompts: terminalPrompts() } : {}),
});
