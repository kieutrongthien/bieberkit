/**
 * BieberKit
 *
 * @file        packages/site-kit/src/preview.test.ts
 * @description Tests of the signed tokens that open a draft for a short while (SITE-05).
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
import { previewToken, readPreviewToken } from './preview.ts';

const secret = 'p'.repeat(32);
const at = (seconds: number) => () => seconds * 1000;

describe('SITE-05 preview tokens', () => {
  it('SITE-05 reads what it signed, until it expires', async () => {
    const token = await previewToken({
      secret,
      subject: { entity: 'pages.Page', id: 'p1', locale: 'vi' },
      ttlSeconds: 60,
      now: at(1000),
    });
    expect(await readPreviewToken({ secret, token, now: at(1059) })).toEqual({
      entity: 'pages.Page',
      id: 'p1',
      locale: 'vi',
    });
    expect(await readPreviewToken({ secret, token, now: at(1061) })).toBeUndefined();
  });

  it('SITE-05 reads nothing that was changed, signed with another secret, or is not a token', async () => {
    const token = await previewToken({ secret, subject: { entity: 'pages.Page', id: 'p1' }, now: at(1000) });
    const [payload = '', signature = ''] = token.split('.');
    const other = btoa(JSON.stringify({ entity: 'pages.Page', id: 'p2', exp: 9_999_999 })).replaceAll('=', '');
    for (const bad of [`${other}.${signature}`, `${payload}.x`, 'nothing', '']) {
      expect(await readPreviewToken({ secret, token: bad, now: at(1001) })).toBeUndefined();
    }
    expect(await readPreviewToken({ secret: 'q'.repeat(32), token, now: at(1001) })).toBeUndefined();
  });

  it('SITE-05 lives a quarter of an hour at most, and needs a secret of 32 characters', async () => {
    await expect(previewToken({ secret, subject: { entity: 'a.B', id: '1' }, ttlSeconds: 3600 })).rejects.toThrow(
      /900/,
    );
    await expect(previewToken({ secret: 'short', subject: { entity: 'a.B', id: '1' } })).rejects.toThrow(/32/);
  });
});
