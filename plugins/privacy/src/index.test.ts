/**
 * BieberKit
 *
 * @file        plugins/privacy/src/index.test.ts
 * @description Exercises visitor consent, persisted choices and withdrawal.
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

import { createTestApp } from '@bieberkit/testing';
import { runInUnitOfWork } from '@bieberkit/data/orm';
import { describe, expect, it } from 'vitest';
import privacy from './index.ts';

const path = '/api/v1/privacy/consent';
const empty = { answered: false, analytics: false, marketing: false };

describe('PDP-02 visitor consent', () => {
  it('defaults to denied, stores each choice privately and supports withdrawal on a later request', async () => {
    const app = await createTestApp({ modules: [privacy.module] });
    try {
      const get = (cookie?: string) =>
        app.server.inject({
          method: 'GET',
          url: path,
          ...(cookie === undefined ? {} : { headers: { cookie } }),
        });
      const write = (payload: Record<string, unknown>, cookie?: string) =>
        app.server.inject({
          method: 'POST',
          url: path,
          payload,
          ...(cookie === undefined ? {} : { headers: { cookie } }),
        });
      const firstRead = await get();
      expect(firstRead.statusCode).toBe(200);
      expect(JSON.parse(firstRead.body)).toEqual({ data: empty });
      expect(firstRead.headers['cache-control']).toBe('private, no-store');

      const grant = await write({ analytics: true, marketing: false, source: 'banner' });
      expect(grant.statusCode).toBe(200);
      const stored = String(grant.headers['set-cookie']);
      expect(stored).toMatch(/^__Host-bk_consent=[A-Za-z0-9_-]{43};/);
      expect(stored).toContain('HttpOnly');
      expect(stored).toContain('Secure');
      const cookie = stored.split(';')[0];
      expect(JSON.parse((await get(cookie)).body)).toEqual({
        data: { answered: true, analytics: true, marketing: false },
      });
      expect(JSON.parse((await get()).body)).toEqual({ data: empty });

      const withdrawn = await write({ analytics: false, marketing: false, source: 'preferences' }, cookie);
      expect(withdrawn.statusCode).toBe(200);
      expect(withdrawn.headers['set-cookie']).toBeUndefined();
      expect(JSON.parse((await get(cookie)).body)).toEqual({
        data: { answered: true, analytics: false, marketing: false },
      });
      expect((await write({ analytics: true, marketing: true, source: 'invalid' }, cookie)).statusCode).toBe(400);
      const crossSite = await app.server.inject({
        method: 'POST',
        url: path,
        payload: { analytics: true, marketing: true, source: 'preferences' },
        headers: { cookie: cookie ?? '', 'sec-fetch-site': 'cross-site' },
      });
      expect(crossSite.statusCode).toBe(403);
      const storedChoices = await runInUnitOfWork(app.db, async (em) => {
        const entity = em.getMetadata().getByClassName('privacy.Consent').class;
        return em.find(entity, {}, { orderBy: { id: 'asc' } });
      });
      expect(storedChoices).toEqual([
        expect.objectContaining({
          visitor: expect.stringMatching(/^[a-f0-9]{64}$/),
          createdAt: expect.any(Date),
          source: 'banner',
          analytics: true,
          marketing: false,
        }),
        expect.objectContaining({
          source: 'preferences',
          analytics: false,
          marketing: false,
        }),
      ]);
    } finally {
      await app.close();
    }
  });
});
