/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/look.ts
 * @description What an administrator set about how the admin looks, asked of the parts before the first screen and again when it changes (UI-06, UI-33, UI-35).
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

import { mergeLooks, readLook } from '@bieberkit/admin-core';
import type { AdminClient, AdminPart, Look } from '@bieberkit/admin-core';
import { createContext, useContext } from 'react';
import type { Context } from 'react';

/** The admin opens without the look after this long: a server that is slow must not leave the screen empty (UI-19). */
const WAIT_MS = 3000;

export async function loadLook<C>(parts: readonly AdminPart<C>[], client: AdminClient): Promise<Look> {
  const asked = parts.flatMap((part) =>
    part.look === undefined
      ? []
      : [
          part
            .look()
            .then((loaded) => loaded.default(client))
            .then(readLook)
            .catch((): Look => ({})),
        ],
  );
  if (asked.length === 0) return {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<readonly Look[]>((resolve) => {
    timer = setTimeout(() => resolve([]), WAIT_MS);
  });
  const looks = await Promise.race([Promise.all(asked), late]);
  clearTimeout(timer);
  return mergeLooks(looks);
}

export interface Looked {
  readonly look: Look;
  readonly refresh: () => Promise<void>;
}

export const LookContext: Context<Looked> = createContext<Looked>({ look: {}, refresh: () => Promise.resolve() });

export function useLook(): Look {
  return useContext(LookContext).look;
}

/** For a screen that changes what the look is made of, so that it shows at once. */
export function useRefreshLook(): () => Promise<void> {
  return useContext(LookContext).refresh;
}
