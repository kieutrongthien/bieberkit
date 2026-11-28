/**
 * BieberKit
 *
 * @file        packages/cache/src/adapters/purge-webhook/index.ts
 * @description The purge driver that posts the changed tags to a webhook, signed so that the other side can tell it is ours (SEO-07).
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
import { purgeFailed } from '../../purge.ts';
import type { PurgeDriver, PurgeFetch } from '../../purge.ts';

export interface WebhookPurgeOptions {
  readonly url: string;
  /** Signs the call: `x-bk-signature: t=<seconds>,v1=<hex HMAC-SHA256 of "t.body">`. */
  readonly secret: string;
  readonly fetch: PurgeFetch;
  readonly now?: () => number;
}

export function createWebhookPurge(options: WebhookPurgeOptions): PurgeDriver {
  const now = options.now ?? Date.now;
  return {
    async purge(tags) {
      if (tags.length === 0) return;
      const body = JSON.stringify({ tags });
      const time = String(Math.floor(now() / 1000));
      const signature = createHmac('sha256', options.secret).update(`${time}.${body}`).digest('hex');
      const answer = await options.fetch(options.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-bk-signature': `t=${time},v1=${signature}` },
        body,
      });
      if (!answer.ok) throw purgeFailed(`The purge webhook answered ${String(answer.status)}.`);
    },
  };
}
