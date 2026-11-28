/**
 * BieberKit
 *
 * @file        tools/message-keys.test.ts
 * @description A guard: every text that a screen of a base plugin asks for by its key is written, so that no key is ever shown on a screen (UI-05).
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

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');
const PLUGINS = ['users', 'roles', 'settings', 'media', 'notifications', 'audit-log'];

/** A key written as one text, where the translator of a plugin is called. A key that is built is checked where it is built. */
const ASKED = /\bt\(\s*'([a-z-]+\.[A-Za-z0-9._-]+)'/g;

const filesOf = (folder: string): string[] =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.test.ts') && !file.startsWith('messages/'))
    .map((file) => join(folder, file));

describe('UI-05 the texts that the screens of the base plugins ask for', () => {
  it.each(PLUGINS)('UI-05 are all written by %s', async (plugin) => {
    const folder = join(ROOT, 'plugins', plugin, 'src', 'admin');
    const found: unknown = await import(`../plugins/${plugin}/src/admin/messages/en.ts`);
    const written = new Set(Object.keys(Object(Reflect.get(Object(found), 'en'))));
    const missing = filesOf(folder).flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(ASKED)]
        .map((match) => match[1] ?? '')
        // The library has texts of its own, under names without that of a plugin.
        .filter((key) => key.startsWith(`${plugin}.`) && !written.has(key)),
    );
    expect(missing).toEqual([]);
  });
});
