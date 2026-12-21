/**
 * cms
 *
 * @file        apps/site/src/redirects.ts
 * @description Reads exact-path redirect rules from the generated public API client.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createIsomorphicFn } from '@tanstack/react-start';
import { createClient } from '../../../packages/client/src/index.ts';

type Rule = { readonly status: 410 } |
  { readonly status: 301 | 302 | 307 | 308; readonly target: string };

/** null is a successful miss, undefined is an answer that cannot establish the current state. */
export async function readSiteRedirect(client: ReturnType<typeof createClient>, path: string): Promise<Rule | null | undefined> {
  if (!('getRedirectsLookup' in client) || typeof client.getRedirectsLookup !== 'function') return null;
  const response: unknown = await client.getRedirectsLookup({ query: { path } });
  if (typeof response !== 'object' || response === null || !('data' in response)) return undefined;
  const data = response.data;
  if (data === null) return null;
  if (typeof data !== 'object' || !('status' in data)) return undefined;
  const { status } = data;
  if (status === 410) return { status };
  if (status !== 301 && status !== 302 && status !== 307 && status !== 308) return undefined;
  if (!('target' in data) || typeof data.target !== 'string') return undefined;
  const value = data.target;
  if (value.startsWith('//') || /[\\\p{Cc}]/u.test(value)) return undefined;
  const relative = value.startsWith('/');
  const base = 'https://redirects.invalid';
  const url = relative ? URL.parse(value, base) : URL.parse(value);
  if (url === null || (url.protocol !== 'http:' && url.protocol !== 'https:') ||
      url.username !== '' || url.password !== '' || (relative && url.origin !== base)) return undefined;
  return { status, target: relative ? url.pathname + url.search + url.hash : url.href };
}

export function redirectChangesPath(target: string, incoming: string): boolean {
  const from = new URL(incoming);
  const to = new URL(target, incoming);
  if (to.origin !== from.origin) return true;
  try {
    return decodeURI(to.pathname) !== decodeURI(from.pathname);
  } catch {
    return false;
  }
}

export const browserHasSiteRedirect = createIsomorphicFn().server((_pathname: string) => false).client(async (pathname) => {
  const client = createClient({
    baseUrl: '', credentials: 'omit',
    fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(1500) }),
  });
  const rule = await readSiteRedirect(client, pathname).catch(() => null);
  return rule?.status === 410 || (rule != null && redirectChangesPath(rule.target, location.origin + pathname));
});
