/**
 * BieberKit
 *
 * @file        packages/admin-core/src/error-text.test.ts
 * @description Tests of the text of an error in the language of the person.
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

import { describe, expect, it } from 'vitest';
import { AdminApiError } from './client.ts';
import { codeText, errorText } from './error-text.ts';
import { translator } from './i18n.ts';
import { en } from './messages/en.ts';
import { vi } from './messages/vi.ts';
import { zh } from './messages/zh.ts';

const refused = (code: string): AdminApiError => new AdminApiError(400, code, 'The text of the server.', '');

describe('UI-05 the text of an error', () => {
  it('UI-05 the codes that a person meets have a text in every language, and none is the text of the server', () => {
    const codes = [
      'HTTP_CONFLICT',
      'HTTP_FORBIDDEN',
      'AUTHZ_DENIED',
      'HTTP_VALIDATION_FAILED',
      'DATA_VERSION_STALE',
      'HTTP_INTERNAL',
    ];
    for (const code of codes) {
      const texts = [en, vi, zh].map((dictionary) => errorText(translator(dictionary), refused(code)));
      expect(new Set(texts).size).toBe(3);
      expect(texts).not.toContain('The text of the server.');
    }
  });

  it('UI-05 another code has the text of the server, and a call without an answer says so', () => {
    const t = translator(vi);
    expect(errorText(t, refused('CRM_ACCOUNT_CLOSED'))).toBe('The text of the server.');
    expect(errorText(t, refused('toString'))).toBe('The text of the server.');
    expect(errorText(t, new TypeError('Failed to fetch'))).toBe(vi['gate.noAnswer']);
    expect(errorText(t, undefined)).toBe(vi['gate.noAnswer']);
  });

  it('UI-05 a row that a bulk change refused is told the same way', () => {
    expect(codeText(translator(vi), { code: 'DATA_VERSION_STALE', message: 'x' })).toBe(vi['error.stale']);
    expect(codeText(translator(vi), { code: 'OTHER', message: 'x' })).toBe('x');
  });
});
