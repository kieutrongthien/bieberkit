/**
 * cms
 *
 * @file        apps/site/src/site-policy.server.ts
 * @description Reads and snapshots the published site settings for a request.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { getRequest } from '@tanstack/react-start/server';
import { siteServerClient } from './api.server.ts';
import { confirmSitePolicy } from './site-cache.server.ts';
import { fetchSitePolicy } from './site-policy-client.ts';
import type { SitePolicy } from './site-policy-client.ts';

const requestPolicy = new WeakMap<Request, SitePolicy>();
let snapshot: SitePolicy | undefined;
let nextRefresh = 0;
let pending: Promise<SitePolicy | undefined> | undefined;

export async function loadSitePolicy(request: Request, fresh: boolean): Promise<SitePolicy | undefined> {
  if (fresh || Date.now() >= nextRefresh) {
    pending ??= fetchSitePolicy(siteServerClient(1500))
      .then((policy) => {
        if (policy !== undefined) snapshot = policy;
        return policy;
      }, () => undefined)
      .finally(() => {
        nextRefresh = Date.now() + 1000;
        pending = undefined;
      });
    const policy = await pending;
    if (fresh && policy?.maintenance === false) confirmSitePolicy();
  }
  if (snapshot !== undefined) requestPolicy.set(request, snapshot);
  return snapshot;
}

export function currentSitePolicy(): SitePolicy | undefined {
  return requestPolicy.get(getRequest());
}
