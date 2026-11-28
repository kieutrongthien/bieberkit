/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/useExportRun.ts
 * @description One export that a person follows: the request, the wait while the worker makes the file, and the saving of it (IO-05, UI-40).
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

import { askExport, cancelExport, exportProblem, pollDelay, readExport } from '@bieberkit/admin-core';
import type { AdminClient, ExportAnswer, ExportAsked, MessageKey } from '@bieberkit/admin-core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useClient } from './context.ts';
import { downloadFrom } from './download.ts';

/** After this long the person is told that it takes longer than usual. */
const SLOW_MS = 30_000;
/** A call that gets no answer is tried this many times in a row before the wait ends: a connection drops for a moment. */
const TRIES = 3;

export type ExportStep =
  | { readonly step: 'choose' }
  | { readonly step: 'preparing'; readonly slow: boolean }
  | { readonly step: 'ready'; readonly id: string; readonly rows: number }
  | { readonly step: 'failed'; readonly problem: MessageKey };

export interface ExportRun {
  readonly state: ExportStep;
  readonly start: (asked: ExportAsked) => void;
  /** Saves the file again, by a new link: the one before lives only some minutes. */
  readonly download: () => void;
  /** Back to the choice. An export that still waits is cancelled. */
  readonly reset: () => void;
}

const pause = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    });
  });

/** Asks until the file is made or there will be none. It ends with nothing when the person stopped waiting. */
async function wait(
  client: AdminClient,
  id: string,
  signal: AbortSignal,
  onSlow: () => void,
): Promise<ExportAnswer | undefined> {
  const since = Date.now();
  let missed = 0;
  for (let asked = 0; ; asked += 1) {
    await pause(pollDelay(asked), signal);
    if (signal.aborted) return undefined;
    try {
      const answer = await readExport(client, id);
      if (answer.state !== 'exporting') return answer;
      missed = 0;
    } catch (error) {
      missed += 1;
      if (missed >= TRIES) throw error;
    }
    if (Date.now() - since >= SLOW_MS) onSlow();
  }
}

interface Running {
  readonly abort: AbortController;
  id?: string;
  done: boolean;
}

export function useExportRun(): ExportRun {
  const client = useClient();
  const [state, setState] = useState<ExportStep>({ step: 'choose' });
  const running = useRef<Running>(undefined);

  const stop = useCallback((): void => {
    const run = running.current;
    running.current = undefined;
    if (run === undefined) return;
    run.abort.abort();
    // What nobody waits for is not made, or is removed. If this fails, the server removes it after its time.
    if (!run.done && run.id !== undefined) void cancelExport(client, run.id).catch(() => undefined);
  }, [client]);
  useEffect(() => stop, [stop]);

  const start = (asked: ExportAsked): void => {
    stop();
    const run: Running = { abort: new AbortController(), done: false };
    running.current = run;
    const { signal } = run.abort;
    const show = (next: ExportStep): void => {
      if (!signal.aborted) setState(next);
    };
    show({ step: 'preparing', slow: false });
    void (async () => {
      try {
        const id = await askExport(client, asked);
        run.id = id;
        // The person stopped while it was asked for, so the id was not there to cancel then.
        if (signal.aborted) {
          await cancelExport(client, id);
          return;
        }
        const answer = await wait(client, id, signal, () => show({ step: 'preparing', slow: true }));
        if (answer === undefined) return;
        run.done = true;
        if (answer.state === 'done') {
          downloadFrom(answer.file.url, answer.file.name);
          show({ step: 'ready', id, rows: answer.rows });
        } else if (answer.state === 'failed') show({ step: 'failed', problem: exportProblem(answer.code) });
      } catch (error) {
        show({ step: 'failed', problem: exportProblem(error) });
      }
    })();
  };

  const download = (): void => {
    if (state.step !== 'ready') return;
    void (async () => {
      try {
        const answer = await readExport(client, state.id);
        if (answer.state === 'done') downloadFrom(answer.file.url, answer.file.name);
        else setState({ step: 'failed', problem: 'export.failed.other' });
      } catch (error) {
        setState({ step: 'failed', problem: exportProblem(error) });
      }
    })();
  };

  const reset = (): void => {
    stop();
    setState({ step: 'choose' });
  };

  return { state, start, download, reset };
}
