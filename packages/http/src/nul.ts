/**
 * BieberKit
 *
 * @file        packages/http/src/nul.ts
 * @description Finds the NUL characters in the parts of a request, which no database keeps as text (SEC-04).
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

import type { ValidationIssue } from '@bieberkit/data/build';

const NUL = '\u0000';

/**
 * The strings of a request part that hold a NUL character. No text of a person has one, PostgreSQL refuses it in a text and in JSON, and
 * SQLite and MySQL would keep or cut it, so it is a mistake of the request and not a failure of the server (SEC-04).
 */
export function nulIssues(value: unknown, path: string): ValidationIssue[] {
  if (typeof value === 'string')
    return value.includes(NUL) ? [{ path, keyword: 'nul', message: 'must not have a NUL character' }] : [];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, item]) =>
    key.includes(NUL)
      ? [{ path, keyword: 'nul', message: 'must not have a name with a NUL character' }]
      : nulIssues(item, `${path}.${key}`),
  );
}
