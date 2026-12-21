/**
 * cms
 *
 * @file        apps/site/src/api.server.ts
 * @description Uses validated site-only credentials for the generated server-side API client.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { isIP } from 'node:net';
import { BkError, isInternalSiteAddress, loadSiteEnv } from '@bieberkit/core';
import { getRequest, getRequestIP } from '@tanstack/react-start/server';
import { createClient } from '../../../packages/client/src/index.ts';
import { readVisitorSessionCookie } from './site-cache.server.ts';

let settings: ReturnType<typeof loadSiteEnv> | undefined;

function siteSettings(): ReturnType<typeof loadSiteEnv> {
  return settings ??= loadSiteEnv({ envFile: '../../.env' });
}

export function publicSiteSettings() {
  const { SITE_URL, APP_ENV } = siteSettings();
  return { origin: SITE_URL, indexable: APP_ENV === 'production' && SITE_URL !== undefined };
}

function publicRead(path: string, method: string): boolean {
  return method === 'GET' && (
    path === '/api/v1/settings/site-policy' ||
    path === '/api/v1/redirects/lookup' ||
    path === '/api/v1/pages/preview' ||
    /^\/api\/v1\/pages\/sections\/[^/]+$/.test(path) ||
    /^\/api\/v1\/site\/(?:layout|pages\/[^/]+|sitemap(?:\/[^/]+)?)$/.test(path)
  );
}

export function siteServerClient(timeout?: number, onResponse?: (response: Response) => void): ReturnType<typeof createClient> {
  const { SITE_API_URL, SITE_SERVICE_TOKEN } = siteSettings();
  return createClient({
    baseUrl: SITE_API_URL,
    credentials: 'omit',
    fetch: async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : input);
      if (url.origin !== SITE_API_URL) throw new BkError('The site client can only call the configured API.', {
        code: 'SITE_API_ORIGIN',
      });
      const request = getRequest();
      const peer = getRequestIP();
      const supplied = request.headers.get('x-bk-visitor-ip');
      const ip = supplied !== null && isIP(supplied) !== 0 && isInternalSiteAddress(peer) ? supplied : peer;
      const cookie = publicRead(url.pathname, init?.method ?? 'GET') ? undefined : readVisitorSessionCookie();
      const headers = new Headers(init?.headers);
      if (SITE_SERVICE_TOKEN !== undefined && ip !== undefined && isIP(ip) !== 0) {
        headers.set('x-bk-visitor-ip', ip);
        headers.set('x-bk-site-token', SITE_SERVICE_TOKEN);
        if (cookie !== undefined) headers.set('cookie', cookie);
      }
      const response = await fetch(input, {
        ...init, headers, redirect: 'error',
        signal: timeout === undefined ? request.signal : AbortSignal.any([request.signal, AbortSignal.timeout(timeout)]),
      });
      onResponse?.(response);
      return response;
    },
  });
}
