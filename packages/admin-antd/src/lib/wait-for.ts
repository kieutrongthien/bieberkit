/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/wait-for.ts
 * @description The wait for work that the server does in the background: asks until there is an answer, soon at first and then more slowly, and stops when the person leaves (API-14, IO-01, DOC-03).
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

import { pollDelay } from '@bieberkit/admin-core';

/** After this long the person is told that it takes longer than usual. */
const SLOW_MS = 30_000;
/** A call that gets no answer is tried this many times in a row before the wait ends: a connection drops for a moment. */
const TRIES = 3;

const pause = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    });
  });

/** Calls `read` until it gives something. It ends with nothing when `signal` is aborted, because nobody waits any more. */
export async function waitFor<T>(
  read: () => Promise<T | undefined>,
  signal: AbortSignal,
  onSlow?: () => void,
): Promise<T | undefined> {
  const since = Date.now();
  let missed = 0;
  for (let asked = 0; ; asked += 1) {
    await pause(pollDelay(asked), signal);
    if (signal.aborted) return undefined;
    try {
      const answer = await read();
      if (signal.aborted) return undefined;
      if (answer !== undefined) return answer;
      missed = 0;
    } catch (error) {
      missed += 1;
      if (missed >= TRIES) throw error;
    }
    if (Date.now() - since >= SLOW_MS) onSlow?.();
  }
}
