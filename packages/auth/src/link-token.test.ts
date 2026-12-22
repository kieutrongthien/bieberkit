/**
 * BieberKit
 *
 * @file        packages/auth/src/link-token.test.ts
 * @description Tests of the pure function that gives the stored identifier of a link (AUTH-06).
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

import { expect, it } from 'vitest';
import { storedResetIdentifier } from './link-token.ts';

const TOKEN = 'Zm9vYmFyYmF6cXV4MTIzNDU2';

it('AUTH-06 the stored identifier of a link names the hash of its token and not the token', () => {
  const stored = storedResetIdentifier(`reset-password:${TOKEN}`);
  expect(stored).toMatch(/^reset-password:h:[\w-]{43}$/);
  expect(stored).not.toContain(TOKEN);
});

it('AUTH-06 a token, and its identifier as Better Auth names it, give the same stored identifier', () => {
  expect(storedResetIdentifier(TOKEN)).toBe(storedResetIdentifier(`reset-password:${TOKEN}`));
});

it('AUTH-06 hashing a stored identifier gives it back, so that a delete by the identifier of a row finds the row', () => {
  const stored = storedResetIdentifier(TOKEN);
  expect(storedResetIdentifier(stored)).toBe(stored);
});

it('AUTH-06 two tokens never share a stored identifier', () => {
  expect(storedResetIdentifier(TOKEN)).not.toBe(storedResetIdentifier(`${TOKEN}x`));
});
