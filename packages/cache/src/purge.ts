/**
 * BieberKit
 *
 * @file        packages/cache/src/purge.ts
 * @description The contract of the purge of a CDN: what a driver does when a publish changes the data behind some tags (SEO-07).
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

import { cacheError } from './contract.ts';

export interface PurgeDriver {
  /** Tells the shared cache in front of the site to drop what is kept under these tags. */
  purge(tags: readonly string[]): Promise<void>;
}

/** The `fetch` that a driver calls: that of `http.fetch`, which keeps calls away from private addresses (SEC-06). */
export type PurgeFetch = (
  url: string | URL,
  init?: { readonly method?: string; readonly headers?: Record<string, string>; readonly body?: string },
) => Promise<Response>;

/** For a project with no shared cache in front of it. */
export const noPurge: PurgeDriver = { purge: async () => undefined };

/** What a driver throws, so that the job of the purge is tried again. It never carries a secret. */
export function purgeFailed(message: string): Error {
  return cacheError('CACHE_PURGE_FAILED', 502, message, 'Check the address and the secret of the CDN purge.');
}
