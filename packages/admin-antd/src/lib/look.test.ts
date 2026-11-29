/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/look.test.ts
 * @description Tests of reading what the parts say about how the admin looks: the admin opens whatever they answer (UI-33, UI-35).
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

import { createAdminClient } from '@bieberkit/admin-core';
import type { Look } from '@bieberkit/admin-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadLook } from './look.ts';

// The readers here ask nothing of it.
const client = createAdminClient();
const says = (name: string, read: () => Promise<Look>) => ({
  name,
  look: async () => ({ default: read }),
});

afterEach(() => {
  vi.useRealTimers();
});

describe('UI-33 UI-35 the look that the parts give', () => {
  it('UI-35 puts together what they say, and nothing is asked where none says anything', async () => {
    const parts = [
      says('one', async () => ({ name: 'One', locale: 'vi' })),
      { name: 'silent' },
      says('two', async () => ({ name: 'Two' })),
    ];
    expect(await loadLook(parts, client)).toEqual({ name: 'Two', locale: 'vi' });
    expect(await loadLook([{ name: 'silent' }], client)).toEqual({});
  });

  it('UI-19 takes nothing from one that fails, so the admin opens all the same', async () => {
    const parts = [
      says('down', async () => {
        throw new Error('503');
      }),
      says('up', async () => ({ name: 'Up' })),
    ];
    expect(await loadLook(parts, client)).toEqual({ name: 'Up' });
  });

  it('UI-19 waits three seconds at most for an answer', async () => {
    vi.useFakeTimers();
    const asked = loadLook([says('slow', () => new Promise<Look>(() => undefined))], client);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await asked).toEqual({});
  });
});
