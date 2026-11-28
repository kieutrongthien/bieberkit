/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/useAction.ts
 * @description A change that a person asks for on a screen of a plugin: busy while it runs, a note when it is done, and the refusal to show when it is not (UI-25).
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

import { App } from 'antd';
import { useCallback, useState } from 'react';

export interface Action {
  /** Runs a change. It answers whether it went through, and shows `done` when it did. */
  readonly run: (task: () => Promise<unknown>, done?: string) => Promise<boolean>;
  readonly busy: boolean;
  /** What the last change threw, for `<Refusal>`. */
  readonly failure: unknown;
  readonly clear: () => void;
}

export function useAction(): Action {
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<unknown>(undefined);
  const run = useCallback(
    async (task: () => Promise<unknown>, done?: string): Promise<boolean> => {
      setBusy(true);
      setFailure(undefined);
      try {
        await task();
        if (done !== undefined) void message.success(done);
        return true;
      } catch (error) {
        setFailure(error);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [message],
  );
  const clear = useCallback(() => setFailure(undefined), []);
  return { run, busy, failure, clear };
}
