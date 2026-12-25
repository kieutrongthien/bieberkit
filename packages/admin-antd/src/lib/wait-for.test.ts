/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/wait-for.test.ts
 * @description Tests of the wait for work that the server does in the background.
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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { waitFor } from './wait-for.ts';

describe('API-14 the wait for work in the background', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('API-14 asks until there is an answer', async () => {
    const answers = [undefined, undefined, 'made'];
    const read = vi.fn<() => Promise<string | undefined>>(() => Promise.resolve(answers.shift()));
    const waited = waitFor(read, new AbortController().signal);
    await vi.runAllTimersAsync();
    expect(await waited).toBe('made');
    expect(read).toHaveBeenCalledTimes(3);
  });

  it('API-14 a call that fails is tried again, and the third failure in a row ends the wait', async () => {
    const failing = vi.fn<() => Promise<undefined>>(() => Promise.reject(new Error('no answer')));
    const waited = waitFor(failing, new AbortController().signal).catch((error: unknown) => error);
    await vi.runAllTimersAsync();
    expect(await waited).toBeInstanceOf(Error);
    expect(failing).toHaveBeenCalledTimes(3);
  });

  it('API-14 it stops asking when the person leaves, and says when it takes long', async () => {
    const read = vi.fn<() => Promise<undefined>>(() => Promise.resolve(undefined));
    const slow = vi.fn<() => void>();
    const abort = new AbortController();
    const waited = waitFor(read, abort.signal, slow);
    await vi.advanceTimersByTimeAsync(40_000);
    expect(slow).toHaveBeenCalled();
    abort.abort();
    expect(await waited).toBeUndefined();
    const asked = read.mock.calls.length;
    await vi.advanceTimersByTimeAsync(20_000);
    expect(read).toHaveBeenCalledTimes(asked);
  });
});
