/**
 * BieberKit
 *
 * @file        packages/cache/src/adapters/purge-cloudflare/index.test.ts
 * @description Tests of the purge driver of Cloudflare, by cache tag (SEO-07).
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
import { createCloudflarePurge } from './index.ts';

function fake(status = 200, answer: unknown = { success: true }) {
  const calls: { url: string; headers: Record<string, string>; tags: string[] }[] = [];
  const fetch = async (url: string | URL, init: { headers?: unknown; body?: unknown } = {}) => {
    calls.push({ url: String(url), headers: Object(init.headers), tags: JSON.parse(String(init.body)).tags });
    return new Response(JSON.stringify(answer), { status, headers: { 'content-type': 'application/json' } });
  };
  return { fetch, calls };
}

describe('SEO-07 the Cloudflare purge driver', () => {
  it('SEO-07 purges by tag, thirty tags in a call, with the token', async () => {
    const { fetch, calls } = fake();
    const tags = Array.from({ length: 31 }, (_, index) => `t${String(index)}`);
    await createCloudflarePurge({ zone: 'zone1', token: 'secret-token', fetch }).purge(tags);
    expect(calls.map((call) => call.tags.length)).toEqual([30, 1]);
    expect(calls[0]).toMatchObject({
      url: 'https://api.cloudflare.com/client/v4/zones/zone1/purge_cache',
      headers: { authorization: 'Bearer secret-token', 'content-type': 'application/json' },
    });
  });

  it('SEO-07 fails on a refusal, also one that Cloudflare answers with 200, and never says the token', async () => {
    for (const refused of [fake(403), fake(200, { success: false })]) {
      const driver = createCloudflarePurge({ zone: 'zone1', token: 'secret-token', fetch: refused.fetch });
      const failure = await driver.purge(['a']).catch((error: unknown) => error);
      expect(failure).toMatchObject({ code: 'CACHE_PURGE_FAILED' });
      expect(JSON.stringify(failure, Object.getOwnPropertyNames(Object(failure)))).not.toContain('secret-token');
    }
  });
});
