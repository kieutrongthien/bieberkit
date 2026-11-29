/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/useLeaveGuard.ts
 * @description Asks before a page with unsaved changes is left, in the application and in the browser (UI-17).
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

import { useBlocker } from '@tanstack/react-router';
import { useT } from './language.tsx';

export function useLeaveGuard(
  dirty: boolean,
  leaving?: { readonly current: boolean },
  /** The screen keeps what is typed while only the query of its address changes, such as the part of it that is open. */
  keepsQuery: boolean = false,
): void {
  const t = useT();
  const holds = (): boolean => dirty && leaving?.current !== true;
  useBlocker({
    shouldBlockFn: ({ current, next }) =>
      holds() && !(keepsQuery && current.pathname === next.pathname) ? !window.confirm(t('form.leave')) : false,
    enableBeforeUnload: holds,
  });
}
