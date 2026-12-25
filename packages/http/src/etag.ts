/**
 * BieberKit
 *
 * @file        packages/http/src/etag.ts
 * @description Makes the weak ETags of the answers: one of the body, and one of a record that holds its version (API-08, API-13).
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

import { createHash } from 'node:crypto';

/** A short digest of a body: the same answer has the same one. */
function digestOf(body: string): string {
  return createHash('sha1').update(body).digest('base64url').slice(0, 16);
}

/** A weak ETag made of the body (API-08). */
export function weakEtag(body: string): string {
  return `W/"${digestOf(body)}"`;
}

/**
 * The ETag of one record: `W/"<version>-<digest>"`. The version is what a client sends back as `If-Match` (API-13). The digest is of the
 * answer, because two callers, or one caller before and after a change of their role, may read different fields of one version.
 */
export function recordEtag(version: unknown, data: unknown): string {
  return `W/"${String(version)}-${digestOf(JSON.stringify(data))}"`;
}
