/**
 * BieberKit
 *
 * @file        packages/admin-core/src/error-text.ts
 * @description The text of an error in the language of the person: the codes that a person meets have one, and another code keeps the text of the server (UI-05, MOD-17).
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

import { AdminApiError } from './client.ts';
import type { MessageKey } from './i18n.ts';

/** What gives a text of the admin in the language of the person, as `translator` makes it. */
type Texts = (key: MessageKey) => string;

const TEXTS: ReadonlyMap<string, MessageKey> = new Map([
  ['HTTP_CONFLICT', 'error.conflict'],
  ['HTTP_FORBIDDEN', 'error.forbidden'],
  ['AUTHZ_DENIED', 'error.forbidden'],
  ['HTTP_VALIDATION_FAILED', 'error.invalid'],
  ['DATA_VERSION_STALE', 'error.stale'],
  ['HTTP_INTERNAL', 'error.internal'],
]);

/** The text of a code that the server gave with a message, for one row of a bulk change. */
export function codeText(t: Texts, error: { readonly code: string; readonly message: string }): string {
  const key = TEXTS.get(error.code);
  return key === undefined ? error.message : t(key);
}

/** The text of what a call threw. What is no answer of the API is a server that did not answer. */
export function errorText(t: Texts, error: unknown): string {
  return error instanceof AdminApiError ? codeText(t, error) : t('gate.noAnswer');
}
