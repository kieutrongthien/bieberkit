/**
 * BieberKit
 *
 * @file        packages/auth/src/link-token.ts
 * @description The stored identifier of a reset or invitation link: a hash of the token, so that a copy of the database holds no live link (AUTH-06, USR-10).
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

/** The prefix of the identifier that Better Auth gives a reset link, and that an invitation uses too. */
export const RESET_PREFIX = 'reset-password:';

/** What the stored identifier of a reset link starts with: the token itself is never in the row (AUTH-06). */
const STORED_PREFIX = `${RESET_PREFIX}h:`;

/**
 * The identifier of a reset or invitation link as it is stored, for the token or for an identifier that Better Auth hands over. A token
 * is 24 characters of base64url, which has no colon, so an identifier that already starts with `reset-password:h:` is a stored one and
 * is returned as it is. That keeps `deleteVerificationByIdentifier` right when it is given the stored identifier of a row.
 */
export function storedResetIdentifier(identifierOrToken: string): string {
  if (identifierOrToken.startsWith(STORED_PREFIX)) return identifierOrToken;
  const token = identifierOrToken.startsWith(RESET_PREFIX)
    ? identifierOrToken.slice(RESET_PREFIX.length)
    : identifierOrToken;
  return `${STORED_PREFIX}${createHash('sha256').update(token).digest('base64url')}`;
}
