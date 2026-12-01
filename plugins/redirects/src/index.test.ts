/**
 * BieberKit
 *
 * @file        plugins/redirects/src/index.test.ts
 * @description Tests management and publication of public redirect rules.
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
import { BkError } from '@bieberkit/core';
import { DEFAULT_TENANT, OutboxEntry, runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import { describe, expect, it } from 'vitest';
import redirects from './index.ts';

const RULES = '/api/v1/redirects/rules';
const lookup = (path: string) => '/api/v1/redirects/lookup?' + new URLSearchParams({ path });

describe('SEO-06 admin-managed redirects', () => {
  it('matches localized paths, supports removal, and enqueues a policy purge for each edit', async () => {
    const app = await createTestApp({
      modules: [redirects.module],
      tenant: DEFAULT_TENANT,
      roles: { editor: ['redirects.read', 'redirects.manage'], viewer: ['redirects.read'] },
    });
    try {
      const visitor = app.anonymous();
      const editor = await app.actingAs(app.newUser(), ['editor']);
      const viewer = await app.actingAs(app.newUser(), ['viewer']);
      const source = '/vi/giới-thiệu-cũ';
      const target = '/vi/gioi-thieu';
      const before = await visitor.get(lookup(source));
      expect(before.status).toBe(200);
      expect(before.body).toEqual({ data: null });
      expect((await visitor.get(RULES)).status).toBe(401);
      expect((await viewer.put(RULES, { source, target, status: 301 })).status).toBe(403);
      expect((await editor.put(RULES, { source, target, status: 301 })).status).toBe(200);
      const loop = await editor.put(RULES, { source: target, target: source, status: 301 });
      expect(loop.status).toBe(400);

      const rule = await visitor.get(lookup('/vi/' + encodeURIComponent('giới-thiệu-cũ')));
      expect(rule.status).toBe(200);
      expect(rule.headers['cache-control']).toBe('private, no-store');
      expect(rule.body).toEqual({ data: { status: 301, target } });
      expect((await visitor.get(lookup('/en/giới-thiệu-cũ'))).body).toEqual({ data: null });

      expect((await viewer.get(RULES)).body).toMatchObject({
        data: [{ source: '/vi/' + encodeURIComponent('giới-thiệu-cũ'), status: 301, target }],
      });
      expect((await editor.put(RULES, { source, status: 410 })).status).toBe(200);
      expect((await visitor.get(lookup(source))).body).toEqual({ data: { status: 410 } });
      expect((await editor.delete(RULES + '?' + new URLSearchParams({ source }), 1)).status).toBe(204);
      expect((await visitor.get(lookup(source))).body).toEqual({ data: null });

      const purges = await runInUnitOfWork(app.db, (em) => em.find(OutboxEntry, { event: 'site.purge' }));
      expect(purges.map(({ payload }) => JSON.parse(payload))).toEqual(
        Array.from({ length: 3 }, () => ({ tags: ['site:policy'] })),
      );
    } finally {
      await app.close();
    }
  });

  it('rejects malformed, unsafe and self-referential rules', async () => {
    const app = await createTestApp({
      modules: [redirects.module],
      tenant: DEFAULT_TENANT,
      roles: { editor: ['redirects.read', 'redirects.manage'] },
    });
    try {
      const editor = await app.actingAs(app.newUser(), ['editor']);
      const malformed = [
        { source: '//another.example/vi', target: '/vi', status: 301 },
        { source: '/api/v1/foo', target: '/vi', status: 301 },
        { source: '/vi/old', target: 'javascript:unsafe()', status: 301 },
        { source: '/vi/old', target: '/vi/%6Fld', status: 301 },
        { source: '/vi/old', status: 301 },
        { source: '/vi/old', target: '/vi', status: 410 },
      ];
      for (const input of malformed) {
        const answer = await editor.put(RULES, input);
        expect(answer.status).toBe(400);
      }
      expect((await editor.get(RULES)).body).toMatchObject({ data: [] });
    } finally {
      await app.close();
    }
  });

  it('keeps tenant-scoped editors from changing rules of the whole site', async () => {
    const app = await createTestApp({
      modules: [redirects.module],
      roles: { editor: ['redirects.read', 'redirects.manage'] },
    });
    try {
      const editor = await app.actingAs(app.newUser(), ['editor']);
      expect((await editor.get(RULES)).status).toBe(403);
      expect((await editor.put(RULES, { source: '/vi/old', status: 410 })).status).toBe(403);
      expect((await app.anonymous().get(lookup('/vi/old'))).body).toEqual({ data: null });
    } finally {
      await app.close();
    }
  });

  it('SEO-03 preserves former published paths in the publication transaction', async () => {
    const app = await createTestApp({ modules: [redirects.module] });
    try {
      const source = '/vi/duong-cu';
      const target = '/vi/duong-moi';
      const writer = app.services.publicationRedirects;
      await expect(writer.recordMove(source, target)).rejects.toMatchObject({ code: 'REDIRECT_TRANSACTION' });
      await expect(
        runInTransaction(app.db, async () => {
          await writer.recordMove(source, target);
          expect(await writer.isReserved(source)).toBe(true);
          throw new BkError('Roll back a failed publication.', { code: 'PUBLICATION_TEST_ROLLBACK' });
        }),
      ).rejects.toMatchObject({ code: 'PUBLICATION_TEST_ROLLBACK' });
      expect((await app.anonymous().get(lookup(source))).body).toEqual({ data: null });
      await runInTransaction(app.db, () => writer.recordMove(source, target));
      expect((await app.anonymous().get(lookup(source))).body).toEqual({ data: { status: 301, target } });
      const events = await runInUnitOfWork(app.db, (em) => em.find(OutboxEntry, { event: 'site.purge' }));
      expect(events.map(({ payload }) => JSON.parse(payload))).toEqual([{ tags: ['site:policy'] }]);
    } finally {
      await app.close();
    }
  });
});
