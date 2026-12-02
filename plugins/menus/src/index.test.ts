/**
 * BieberKit
 *
 * @file        plugins/menus/src/index.test.ts
 * @description Proves localized site composition and editorial permissions.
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

import { DEFAULT_TENANT, OutboxEntry, runInUnitOfWork } from '@bieberkit/data/orm';
import { createTestApp, describeDialects } from '@bieberkit/testing';
import { expect, it } from 'vitest';
import menus, { seedMainMenu } from './index.ts';

const MAIN = '/api/v1/menus/main/';
const page = (locale: string) => '/api/v1/site/pages/home?locale=' + locale;

describeDialects('Localized main menu composition', ({ open }) => {
  it('COMP-01 composes ordered localized menu links and preserves an edited main menu on reseed', async () => {
    const app = await createTestApp({
      modules: [menus.module],
      open,
      tenant: DEFAULT_TENANT,
      roles: { editor: ['menus.read', 'menus.manage'], viewer: ['menus.read'] },
    });
    try {
      const visitor = app.anonymous();
      const editor = await app.actingAs(app.newUser(), ['editor']);
      const viewer = await app.actingAs(app.newUser(), ['viewer']);
      const first = { label: 'Home', href: '/en/' };
      const second = { label: 'About', href: '/en/about?q=a#intro' };
      await seedMainMenu(app.db, 'en', [first]);
      await Promise.all([
        seedMainMenu(app.db, 'vi', [{ label: 'Trang chủ', href: '/vi/' }]),
        seedMainMenu(app.db, 'vi', [{ label: 'Trang chủ', href: '/vi/' }]),
      ]);

      expect((await visitor.get(MAIN + 'en')).status).toBe(401);
      expect((await editor.post('/api/v1/menus/site-menus', { locale: 'en', items: '[]' })).status).toBe(404);
      expect((await viewer.put(MAIN + 'en', { items: [second, first] })).status).toBe(403);
      expect((await visitor.get(page('en'))).body).toEqual({ data: { 'menus.main': [first] } });
      expect((await visitor.get(page('vi'))).body).toEqual({
        data: { 'menus.main': [{ label: 'Trang chủ', href: '/vi/' }] },
      });

      for (const href of [
        '//other.example',
        String.raw`/\other.example`,
        '/%2fother.example',
        '/a/..//other.example',
        'javascript:alert(1)',
        '/%00',
      ]) {
        expect((await editor.put(MAIN + 'en', { items: [{ label: 'Unsafe', href }] })).status).toBe(400);
      }
      expect((await editor.put(MAIN + 'en', { items: [second, first] })).status).toBe(200);
      await seedMainMenu(app.db, 'en', [first]);

      expect((await viewer.get(MAIN + 'en')).body).toEqual({ data: { items: [second, first] } });
      expect((await visitor.get(page('en'))).headers['cache-tag']).toContain('menus:main');
      await app.services.cache.tags(['menus:main']).flush();
      expect((await visitor.get(page('en'))).body).toEqual({ data: { 'menus.main': [second, first] } });
      expect((await visitor.get(page('zh'))).body).toEqual({ data: { 'menus.main': [] } });

      const purges = await runInUnitOfWork(app.db, (em) => em.find(OutboxEntry, { event: 'site.purge' }));
      expect(purges.map(({ payload }) => JSON.parse(payload))).toEqual(
        Array.from({ length: 3 }, () => ({ tags: ['menus:main'] })),
      );
    } finally {
      await app.close();
    }
  });
});
