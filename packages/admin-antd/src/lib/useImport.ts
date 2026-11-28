/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/useImport.ts
 * @description One import that a person follows: the one that is open on the server, its state while the worker is at it, and what the person does next (IO-02).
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

import {
  checkImport,
  importProblem,
  importStep,
  openImport,
  pollDelay,
  readImport,
  removeImport,
  runImport,
  sendImport,
} from '@bieberkit/admin-core';
import type { ImportPolicy, ImportView, MessageKey } from '@bieberkit/admin-core';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useClient } from './context.ts';
import { useLanguage } from './language.tsx';

export interface ImportFollow {
  /** The import that is followed, or none: then a file is chosen. */
  readonly id: string | undefined;
  readonly view: ImportView | undefined;
  /** Looking for an import that is open, before anything is shown. */
  readonly finding: boolean;
  /** A call that the person asked for is on its way. */
  readonly acting: boolean;
  /** Why the last call did not go through. */
  readonly problem: MessageKey | undefined;
  readonly send: (file: File, language: string) => void;
  readonly check: (mapping: Readonly<Record<string, number>>, policy: ImportPolicy) => void;
  readonly run: () => void;
  /** Cancels or removes the import, and goes back to the choice of a file. */
  readonly discard: () => void;
  /** Cancels one that is writing rows. It stays, so that its counts are shown. */
  readonly stop: () => void;
  /** Goes back to the choice of a file, and leaves the import as it is. */
  readonly again: () => void;
  /** The file of the failed rows, by a link that is new: the one before lives only some minutes. */
  readonly failedFile: () => Promise<ImportView['failedFile']>;
}

export function useImport(definition: string, onChanged: () => void): ImportFollow {
  const client = useClient();
  const { locale } = useLanguage();
  const [chosen, setChosen] = useState<{ readonly id: string | undefined }>();
  const [acting, setActing] = useState(false);
  const [problem, setProblem] = useState<MessageKey>();

  // The state is the server's: a window that was closed goes on with the import that is not done.
  const open = useQuery({
    queryKey: ['transfers', 'open', definition],
    queryFn: async () => (await openImport(client, definition)) ?? null,
    gcTime: 0,
  });
  const id = chosen === undefined ? (open.data ?? undefined) : chosen.id;
  const followed = useQuery({
    queryKey: ['transfers', 'import', id],
    queryFn: () => readImport(client, id ?? ''),
    enabled: id !== undefined,
    gcTime: 0,
    refetchInterval: (query) =>
      query.state.data !== undefined && importStep(query.state.data.state).busy
        ? pollDelay(query.state.dataUpdateCount)
        : false,
  });
  const view = id === undefined ? undefined : followed.data;

  // The list behind the window shows the rows as soon as the run has written them, however it ended.
  const ended = view !== undefined && view.counts?.['created'] !== undefined && !importStep(view.state).busy;
  useEffect(() => {
    if (ended) onChanged();
    // Once for each import that ends, whatever the screen does with the function.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [ended, id]);

  const act = (call: () => Promise<void>): void => {
    setActing(true);
    setProblem(undefined);
    void (async () => {
      try {
        await call();
      } catch (error) {
        setProblem(importProblem(error));
      } finally {
        setActing(false);
      }
    })();
  };
  const reload = async (): Promise<void> => {
    await followed.refetch();
  };

  return {
    id,
    view,
    finding: chosen === undefined && open.isPending,
    acting,
    problem: problem ?? (followed.isError ? importProblem(followed.error) : undefined),
    send: (file, language) =>
      act(async () => {
        const made = await sendImport(client, { definition, file, language }, (url, init) => fetch(url, init));
        setChosen({ id: made });
      }),
    check: (mapping, policy) =>
      act(async () => {
        await checkImport(client, id ?? '', mapping, policy, locale);
        await reload();
      }),
    run: () =>
      act(async () => {
        await runImport(client, id ?? '');
        await reload();
      }),
    discard: () =>
      act(async () => {
        if (id !== undefined) await removeImport(client, id);
        setChosen({ id: undefined });
      }),
    stop: () =>
      act(async () => {
        await removeImport(client, id ?? '');
        await reload();
      }),
    again: () => {
      setProblem(undefined);
      setChosen({ id: undefined });
    },
    failedFile: async () => (await readImport(client, id ?? '')).failedFile,
  };
}
