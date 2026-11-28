/**
 * BieberKit
 *
 * @file        packages/server/src/listen.ts
 * @description Which addresses a process listens on: dev on this machine alone, the roles of production on every one, and APP_HOST (spec 5.2).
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

export interface ListenHosts {
  /** What the web role listens on. `localhost` is both loopback addresses. `undefined` is every address. */
  readonly web: string | undefined;
  /** What the server of the metrics listens on, which binds one address. `undefined` is every address. */
  readonly metrics: string | undefined;
}

/**
 * A development server answers this machine alone: whoever shares its network has no business with it. The roles of production
 * answer on every address, since their proxy and their scraper are other containers; the metrics port is never published (OBS-04).
 */
export function listenHostsOf(role: string, host: string | undefined): ListenHosts {
  if (host !== undefined) return { web: host, metrics: host };
  return role === 'dev' ? { web: 'localhost', metrics: '127.0.0.1' } : { web: undefined, metrics: undefined };
}
