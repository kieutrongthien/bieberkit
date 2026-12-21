/**
 * BieberKit
 *
 * @file        packages/server/src/limits.test.ts
 * @description Tests of the coarse limits of every request: per address and per person or key, on the counters of the auth limiter (section 13.4, SEC-10).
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

import { createHash, randomUUID } from 'node:crypto';
import { AuthRateLimit } from '@bieberkit/auth';
import type { Limit } from '@bieberkit/auth';
import type { Logger } from '@bieberkit/core';
import { runInUnitOfWork } from '@bieberkit/data/orm';
import { afterEach, describe, expect, it } from 'vitest';
import { boot } from './boot.ts';
import type { Running } from './boot.ts';
import type { Counters } from './limits.ts';
import { ADDRESS_LIMIT, createRequestLimiters, PRINCIPAL_LIMIT } from './limits.ts';
import { makeProject, testEnv } from './testing/project.ts';
import type { Fixture } from './testing/project.ts';

const fixtures: Fixture[] = [];
const running: Running[] = [];
afterEach(async () => {
  for (const one of running.splice(0)) await one.stop();
  for (const fixture of fixtures.splice(0)) fixture.cleanup();
});

/** Counters in memory that answer as the table does: a window, a count, and the seconds to wait. */
function counters(): { storage: Counters; seen: { key: string; rule: Limit }[] } {
  const seen: { key: string; rule: Limit }[] = [];
  const counts = new Map<string, number>();
  return {
    seen,
    storage: {
      consume: async (key, rule) => {
        seen.push({ key, rule });
        const count = (counts.get(key) ?? 0) + 1;
        counts.set(key, count);
        return count > rule.max ? { allowed: false, retryAfter: 7 } : { allowed: true, retryAfter: null };
      },
    },
  };
}

describe('SEC-10 the coarse limits of section 13.4', () => {
  it('SEC-10 counts an address and a person under one hashed key each, and never keeps the address', async () => {
    const { storage, seen } = counters();
    const limiters = createRequestLimiters(storage);
    await limiters.address.hit('198.51.100.7');
    await limiters.principal.hit('7f4d2c6e-0000-4000-8000-000000000001');
    expect(seen.map((one) => one.rule)).toEqual([ADDRESS_LIMIT, PRINCIPAL_LIMIT]);
    expect(seen[0]?.key).toBe(`site:ip:${createHash('sha256').update('198.51.100.7').digest('hex')}`);
    expect(seen[1]?.key.startsWith('api:principal:')).toBe(true);
    expect(JSON.stringify(seen)).not.toContain('198.51.100.7');
  });

  it('SEC-10 refuses the request after the limit, with the seconds to wait', async () => {
    const { storage } = counters();
    const { address } = createRequestLimiters(storage, { address: { max: 2, window: 60 } });
    expect((await address.hit('203.0.113.1')).allowed).toBe(true);
    expect((await address.hit('203.0.113.1')).allowed).toBe(true);
    expect(await address.hit('203.0.113.1')).toEqual({ allowed: false, retryAfterSeconds: 7 });
    expect((await address.hit('203.0.113.2')).allowed).toBe(true);
  });

  it('SEC-10 lets the request go on, and logs, when the counters do not answer', async () => {
    const errors: unknown[] = [];
    const broken: Counters = {
      consume: async () => {
        throw new Error('no such table');
      },
    };
    const logger: Logger = {
      level: 'error',
      fatal: () => undefined,
      error: (message, fields) => void errors.push([message, fields]),
      warn: () => undefined,
      info: () => undefined,
      debug: () => undefined,
      trace: () => undefined,
      child: () => logger,
    };
    const { address, principal } = createRequestLimiters(broken, { logger });
    expect(await address.hit('203.0.113.9')).toEqual({ allowed: true });
    expect(await principal.hit('someone')).toEqual({ allowed: true });
    expect(errors).toHaveLength(2);
  });

  it('SEC-10 a project with no site is limited per address, on the shared counters', async () => {
    const fixture = makeProject({});
    fixtures.push(fixture);
    const env = await testEnv(fixture.root, {});
    expect(env['SITE_URL']).toBeUndefined();
    const one = await boot({ role: 'dev', cwd: fixture.root, env });
    running.push(one);
    await runInUnitOfWork(one.database, async (em) => {
      for (const ip of ['127.0.0.1', '::1', '::ffff:127.0.0.1']) {
        const key = `site:ip:${createHash('sha256').update(ip).digest('hex')}`;
        em.create(AuthRateLimit, { id: randomUUID(), key, count: ADDRESS_LIMIT.max, lastRequest: Date.now() });
      }
      await em.flush();
    });
    const limited = await fetch(`http://127.0.0.1:${String(one.port)}/api/v1/meta`);
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
  });
});
