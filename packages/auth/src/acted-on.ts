/**
 * BieberKit
 *
 * @file        packages/auth/src/acted-on.ts
 * @description The account that a call of Better Auth acted on, as Better Auth itself says it, so that the audit names it (AUTHZ-05).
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

import { AsyncLocalStorage } from 'node:async_hooks';

const current = new AsyncLocalStorage<{ userId?: string }>();

/** Runs one call, and gives the account that was reported while it ran, or `undefined` when the call acted on none. */
export async function withActedOn<T>(
  call: () => Promise<T>,
): Promise<{ readonly value: T; readonly userId: string | undefined }> {
  const box: { userId?: string } = {};
  const value = await current.run(box, call);
  return { value, userId: box.userId };
}

/** Reports the account that was acted on. Outside `withActedOn` it does nothing. */
export function actedOn(userId: string): void {
  const box = current.getStore();
  if (box !== undefined) box.userId = userId;
}
