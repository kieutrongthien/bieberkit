/**
 * BieberKit
 *
 * @file        packages/cache/src/adapters/purge-webhook/index.test.ts
 * @description Tests of the purge driver that tells a webhook which tags changed, signed (SEO-07).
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

import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createWebhookPurge } from './index.ts';

interface Call {
  readonly url: string;
  readonly method: string;
  readonly headers: Record<string, string>;
  readonly body: string;
}

function fake(status = 200) {
  const calls: Call[] = [];
  const fetch = async (url: string | URL, init: { method?: string; headers?: unknown; body?: unknown } = {}) => {
    calls.push({
      url: String(url),
      method: init.method ?? 'GET',
      headers: Object(init.headers),
      body: String(init.body),
    });
    return new Response(null, { status });
  };
  return { fetch, calls };
}

describe('SEO-07 the webhook purge driver', () => {
  it('SEO-07 posts the tags, signed with the secret and the time', async () => {
    const { fetch, calls } = fake(204);
    const driver = createWebhookPurge({
      url: 'https://site.example/purge',
      secret: 's'.repeat(32),
      fetch,
      now: () => 1_700_000_000_000,
    });
    await driver.purge(['page:about', 'menu']);
    const body = JSON.stringify({ tags: ['page:about', 'menu'] });
    const signature = createHmac('sha256', 's'.repeat(32)).update(`1700000000.${body}`).digest('hex');
    expect(calls).toEqual([
      {
        url: 'https://site.example/purge',
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-bk-signature': `t=1700000000,v1=${signature}` },
        body,
      },
    ]);
  });

  it('SEO-07 sends nothing for no tags, and fails when the other side refuses, so that the job tries again', async () => {
    const ok = fake();
    await createWebhookPurge({ url: 'https://x.example', secret: 'k'.repeat(32), fetch: ok.fetch }).purge([]);
    expect(ok.calls).toEqual([]);
    const refused = createWebhookPurge({ url: 'https://x.example', secret: 'k'.repeat(32), fetch: fake(500).fetch });
    await expect(refused.purge(['a'])).rejects.toMatchObject({ code: 'CACHE_PURGE_FAILED' });
  });
});
