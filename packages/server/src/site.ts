/**
 * BieberKit
 *
 * @file        packages/server/src/site.ts
 * @description The site of a process: where fragments are kept, the job that purges after a publish, and the purge driver of the CDN (COMP-03, SEO-07).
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

import type { Cache, PurgeDriver } from '@bieberkit/cache';
import { noPurge } from '@bieberkit/cache';
import type { CoreEnv, ServiceRegistry } from '@bieberkit/core';
import { createHttpFetch, SITE_SITEMAP_TAG, warmSitemap } from '@bieberkit/http';
import type { Fragment, FragmentCache } from '@bieberkit/http';
import { defineJob } from '@bieberkit/queue';
import type { JobDef } from '@bieberkit/queue';
import { z } from 'zod';

export const fragmentCacheOf = (cache: Cache): FragmentCache => ({
  remember: (key, tags, ttlMs, load) => cache.tags(tags).remember(key, ttlMs, load),
});

/** The driver that `CDN_PURGE` names. Its adapter is loaded only when it is chosen. */
export async function purgeDriverOf(env: CoreEnv): Promise<PurgeDriver> {
  if (env.CDN_PURGE === 'webhook') {
    const url = env.CDN_PURGE_URL ?? '';
    // The site may be on a private network: its host, and no other, is allowed.
    const http = createHttpFetch({ allow: [new URL(url).hostname] });
    const { createWebhookPurge } = await import('@bieberkit/cache/purge-webhook');
    return createWebhookPurge({
      url,
      secret: env.SITE_REVALIDATE_SECRET ?? '',
      fetch: (to, init) => http.fetch(to, init),
    });
  }
  if (env.CDN_PURGE === 'cloudflare') {
    const { createCloudflarePurge } = await import('@bieberkit/cache/purge-cloudflare');
    const http = createHttpFetch();
    return createCloudflarePurge({
      zone: env.CDN_PURGE_ZONE ?? '',
      token: env.CDN_PURGE_TOKEN ?? '',
      fetch: (to, init) => http.fetch(to, init),
    });
  }
  return noPurge;
}

const input = z.object({ tags: z.array(z.string()) });

export interface SitemapRuntime {
  readonly fragments: readonly Fragment[];
  services(): ServiceRegistry;
}

/** After a publish: the cached fragments first, so that what the CDN asks for next is new, then the CDN. */
export function purgeJob(
  cache: Cache,
  driver: PurgeDriver,
  sitemap?: SitemapRuntime,
): JobDef<{ readonly tags: readonly string[] }> {
  const rebuild = sitemap?.fragments.some((fragment) => fragment.on === 'sitemap') === true ? sitemap : undefined;
  return defineJob({
    name: 'site.purge',
    input,
    async handler({ tags }) {
      await cache.tags(tags).flush();
      if (rebuild !== undefined) {
        if (!tags.includes(SITE_SITEMAP_TAG)) await cache.tags([SITE_SITEMAP_TAG]).flush();
        await warmSitemap(rebuild.fragments, fragmentCacheOf(cache), rebuild.services());
      }
      await driver.purge(rebuild === undefined ? tags : [...new Set([...tags, SITE_SITEMAP_TAG])]);
    },
  });
}
