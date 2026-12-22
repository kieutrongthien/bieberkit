/**
 * BieberKit
 *
 * @file        packages/server/src/project.test.ts
 * @description Tests of what a command says when it is run outside a BieberKit project.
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

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { loadConfig } from './project.ts';

const empty = mkdtempSync(join(tmpdir(), 'bk-no-project-'));
afterAll(() => rmSync(empty, { recursive: true, force: true }));

describe('MOD-17 a command outside a project', () => {
  // While BieberKit is in beta, the tag `latest` is an empty placeholder.
  it('MOD-17 says how to make a project with the beta tag', async () => {
    await expect(loadConfig(empty)).rejects.toMatchObject({
      code: 'BK_PROJECT_NOT_FOUND',
      fix: expect.stringContaining('pnpm create bieberkit@beta <name>'),
    });
  });
});
