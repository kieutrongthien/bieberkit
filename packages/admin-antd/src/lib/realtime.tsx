/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/realtime.tsx
 * @description The provider of realtime signals: one stream for the admin, queries made stale by what it says, and the hooks that screens use to listen or to stop polling (RT-03, UI-13).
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

import { keysOf, openSignalsFor } from '@bieberkit/admin-core';
import type { Signal } from '@bieberkit/admin-core';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import { useMeta, useSession } from './context.ts';

interface Realtime {
  readonly up: boolean;
  /** Adds a listener and answers the function that removes it. */
  readonly listen: (listener: (signal: Signal) => void) => () => void;
}

const RealtimeContext = createContext<Realtime>({ up: false, listen: () => () => undefined });

/**
 * Whether the stream of signals is open. A screen that polls turns its polls off while it is, and on again when it is not: a lost
 * stream, a server that has none and a browser that cannot open one all leave the polls on (RT-02).
 */
export function useRealtimeUp(): boolean {
  return useContext(RealtimeContext).up;
}

/** Calls `listener` for each signal, such as the one that tells a person that a notification came. It is not told about a lost signal. */
export function useSignals(listener: (signal: Signal) => void): void {
  const { listen } = useContext(RealtimeContext);
  const latest = useRef(listener);
  latest.current = listener;
  useEffect(() => listen((signal) => latest.current(signal)), [listen]);
}

/** The stream of one signed in person. It opens when the metadata says that the server has one, and closes with the component. */
function Stream(props: { readonly set: (up: boolean) => void; readonly emit: (signal: Signal) => void }): null {
  const queries = useQueryClient();
  const meta = useMeta();
  const realtime = meta.data?.realtime === true;
  const { set, emit } = props;
  useEffect(() => {
    if (!realtime) return undefined;
    const close = openSignalsFor(
      { realtime },
      {
        url: '/api/v1/events',
        onSignal: (signal) => {
          for (const queryKey of keysOf(signal)) void queries.invalidateQueries({ queryKey });
          emit(signal);
        },
        onUp: (first) => {
          set(true);
          // After a loss or a reset the client does not know what it missed, so what is on the screen is read again.
          if (!first) void queries.invalidateQueries();
        },
        onDown: () => set(false),
      },
    );
    return () => {
      close();
      set(false);
    };
  }, [realtime, queries, set, emit]);
  return null;
}

/** Next to the cache of queries: one stream for the whole admin, once a person is signed in (RT-03). */
export function RealtimeProvider(props: { readonly children: ReactNode }): JSX.Element {
  const [up, setUp] = useState(false);
  const listeners = useRef(new Set<(signal: Signal) => void>());
  const session = useSession();
  const value = useMemo<Realtime>(
    () => ({
      up,
      listen: (listener) => {
        listeners.current.add(listener);
        return () => void listeners.current.delete(listener);
      },
    }),
    [up],
  );
  const emit = useMemo(
    () =>
      (signal: Signal): void => {
        for (const listener of listeners.current) listener(signal);
      },
    [],
  );
  return (
    <RealtimeContext.Provider value={value}>
      {session.data == null ? null : <Stream set={setUp} emit={emit} />}
      {props.children}
    </RealtimeContext.Provider>
  );
}
