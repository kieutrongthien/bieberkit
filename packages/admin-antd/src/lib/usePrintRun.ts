/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/usePrintRun.ts
 * @description Asks the server for the PDF of a record, waits for it and saves it: one document at a time, and stops when the person leaves (MOD-14, DOC-03, DOC-06).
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

import { askDocument, cancelDocument, documentProblem, readDocument } from '@bieberkit/admin-core';
import type { AdminClient, DocumentAnswer, MessageKey } from '@bieberkit/admin-core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useClient } from './context.ts';
import { downloadFrom } from './download.ts';
import { waitFor } from './wait-for.ts';

export type PrintStep =
  | { readonly step: 'idle' }
  | { readonly step: 'preparing'; readonly slow: boolean }
  | { readonly step: 'ready' }
  | { readonly step: 'failed'; readonly problem: MessageKey };

export interface PrintRun {
  readonly state: PrintStep;
  readonly start: (document: string, recordId: string, language: string) => void;
  /** Back to the start. A render that still waits is cancelled. */
  readonly reset: () => void;
}

/** The answer when the file is made or there will be none, and nothing while the server works on it. */
async function ended(
  client: AdminClient,
  id: string,
): Promise<Exclude<DocumentAnswer, { readonly state: 'rendering' }> | undefined> {
  const answer = await readDocument(client, id);
  return answer.state === 'rendering' ? undefined : answer;
}

interface Running {
  readonly abort: AbortController;
  id?: string;
  done: boolean;
}

export function usePrintRun(): PrintRun {
  const client = useClient();
  const [state, setState] = useState<PrintStep>({ step: 'idle' });
  const running = useRef<Running>(undefined);

  const stop = useCallback((): void => {
    const run = running.current;
    running.current = undefined;
    if (run === undefined) return;
    run.abort.abort();
    // What nobody waits for is not made, or is removed. If this fails, the server removes it after its time.
    if (!run.done && run.id !== undefined) void cancelDocument(client, run.id).catch(() => undefined);
  }, [client]);
  useEffect(() => stop, [stop]);

  const start = (document: string, recordId: string, language: string): void => {
    stop();
    const run: Running = { abort: new AbortController(), done: false };
    running.current = run;
    const { signal } = run.abort;
    const show = (next: PrintStep): void => {
      if (!signal.aborted) setState(next);
    };
    show({ step: 'preparing', slow: false });
    void (async () => {
      try {
        const id = await askDocument(client, document, recordId, language);
        run.id = id;
        // The person left while it was asked for, so the id was not there to cancel then.
        if (signal.aborted) {
          await cancelDocument(client, id);
          return;
        }
        const answer = await waitFor(
          () => ended(client, id),
          signal,
          () => show({ step: 'preparing', slow: true }),
        );
        if (answer === undefined) return;
        run.done = true;
        if (answer.state === 'done') {
          downloadFrom(answer.file.url, answer.file.name);
          show({ step: 'ready' });
        } else if (answer.state === 'failed') show({ step: 'failed', problem: documentProblem(answer.code) });
      } catch (error) {
        show({ step: 'failed', problem: documentProblem(error) });
      }
    })();
  };

  const reset = (): void => {
    stop();
    setState({ step: 'idle' });
  };

  return { state, start, reset };
}
