/**
 * BieberKit
 *
 * @file        packages/cache/src/adapters/purge-cloudflare/index.ts
 * @description The purge driver of Cloudflare: purge by cache tag, thirty tags in a call (SEO-07).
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

import { purgeFailed } from '../../purge.ts';
import type { PurgeDriver, PurgeFetch } from '../../purge.ts';

export interface CloudflarePurgeOptions {
  readonly zone: string;
  /** A token that may purge the cache of the zone, and nothing else. */
  readonly token: string;
  readonly fetch: PurgeFetch;
}

const BATCH = 30;

export function createCloudflarePurge(options: CloudflarePurgeOptions): PurgeDriver {
  const url = `https://api.cloudflare.com/client/v4/zones/${encodeURIComponent(options.zone)}/purge_cache`;
  return {
    async purge(tags) {
      for (let from = 0; from < tags.length; from += BATCH) {
        const answer = await options.fetch(url, {
          method: 'POST',
          headers: { authorization: `Bearer ${options.token}`, 'content-type': 'application/json' },
          body: JSON.stringify({ tags: tags.slice(from, from + BATCH) }),
        });
        const body: unknown = answer.ok ? await answer.json().catch(() => undefined) : undefined;
        if (!answer.ok || Reflect.get(Object(body), 'success') !== true)
          throw purgeFailed(`Cloudflare did not purge: it answered ${String(answer.status)}.`);
      }
    },
  };
}
