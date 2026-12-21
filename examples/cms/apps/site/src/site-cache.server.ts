/**
 * cms
 *
 * @file        apps/site/src/site-cache.server.ts
 * @description Prevents shared caching of site responses that depend on a visitor session.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { AsyncLocalStorage } from 'node:async_hooks';
import { BkError } from '@bieberkit/core';
import { pageCacheHeaders } from '@bieberkit/site-kit';

interface SiteRequest {
  readonly request: Request;
  sessionRead: boolean;
  rejectLateRead: boolean;
  policyIsCurrent: boolean;
  publishedPage?: { readonly cache: string; readonly tags: string };
}

const current = new AsyncLocalStorage<SiteRequest>();

export function confirmSitePolicy(): void {
  const state = current.getStore();
  if (state !== undefined) state.policyIsCurrent = true;
}

export function disableSharedPageCaching(): void {
  const state = current.getStore();
  if (state !== undefined) state.policyIsCurrent = false;
}

export function sharePublishedPage(headers: Headers | undefined): void {
  const state = current.getStore();
  const cache = headers?.get('cache-control');
  const tags = headers?.get('cache-tag')?.split(',').map((tag) => tag.trim()).filter(Boolean) ?? [];
  if (state === undefined || cache == null || !/^public, s-maxage=[1-9]\d*(?:, stale-while-revalidate=\d+)?$/.test(cache) ||
      tags.length === 0 || headers?.has('set-cookie') === true) return;
  state.publishedPage = { cache, tags: [...new Set([...tags, 'site:policy'])].join(',') };
}

/** Use this to forward the session to the API from SSR or a site server handler. */
export function readVisitorSessionCookie(): string | undefined {
  const state = current.getStore();
  if (state === undefined || state.rejectLateRead) {
    throw new BkError('Read the visitor session before the response headers are sent.', {
      code: 'SITE_SESSION_BEFORE_HEADERS',
    });
  }
  state.sessionRead = true;
  return state.request.headers.get('cookie')?.split(';').map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith('__Host-bk_session='));
}

export function withSiteCache(request: Request, render: () => Response | Promise<Response>): Promise<Response> {
  const state: SiteRequest = { request, sessionRead: false, rejectLateRead: false, policyIsCurrent: false };
  return current.run(state, async () => {
    const response = await render();
    const setsCookie = response.headers.has('set-cookie');
    const html = response.headers.get('content-type')?.split(';', 1)[0] === 'text/html';
    if (!state.sessionRead && !setsCookie && (!html || response.headers.has('cache-control'))) {
      state.rejectLateRead = response.headers.get('cache-control') !== 'private, no-store';
      return response;
    }
    const headers = new Headers(response.headers);
    if (state.sessionRead || setsCookie) {
      const policy = pageCacheHeaders({ sessionRead: state.sessionRead, setsCookie });
      for (const [name, value] of Object.entries(policy)) headers.set(name, value);
      headers.delete('cache-tag');
    } else {
      const readable = request.method === 'GET' || request.method === 'HEAD';
      const vary = headers.get('vary')?.toLowerCase().split(',').map((name) => name.trim()) ?? [];
      const page = state.publishedPage;
      if (response.status === 200 && readable && state.policyIsCurrent && page !== undefined &&
          !request.headers.has('authorization') && !vary.some((name) => name === 'cookie' || name === 'authorization' || name === '*')) {
        headers.set('cache-control', page.cache);
        headers.set('cache-tag', page.tags);
      } else {
        headers.set('cache-control', 'private, no-store');
      }
    }
    // A deferred component cannot personalize a stream whose headers allow caching.
    state.rejectLateRead = headers.get('cache-control') !== 'private, no-store';
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  });
}
