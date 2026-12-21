/**
 * cms
 *
 * @file        apps/site/src/site-policy.ts
 * @description Share the public site policy between the server and browser.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createIsomorphicFn } from '@tanstack/react-start';
import { createClient } from '../../../packages/client/src/index.ts';
import { currentSitePolicy } from './site-policy.server.ts';
import { fetchSitePolicy } from './site-policy-client.ts';
import type { SitePolicy } from './site-policy-client.ts';

let browserPolicy: SitePolicy | undefined;
export function localizedSiteMessage(messages: object | undefined, locale: string): string | undefined {
  if (messages === undefined) return;
  const exact: unknown = Reflect.get(messages, locale);
  if (typeof exact === 'string') return exact;
  const language = locale.split('-')[0];
  const general: unknown = language === undefined ? undefined : Reflect.get(messages, language);
  return typeof general === 'string' ? general : undefined;
}

export const publicSitePolicy = createIsomorphicFn().server(currentSitePolicy).client(() => {
  if (browserPolicy !== undefined) return browserPolicy;
  const source = document.documentElement.dataset.sitePolicy;
  return source === undefined ? undefined : JSON.parse(source) as SitePolicy;
});

export const siteIsUnderMaintenance = createIsomorphicFn().server(() => false).client(async () => {
  const client = createClient({
    baseUrl: '',
    credentials: 'omit',
    fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(1500) }),
  });
  const policy = await fetchSitePolicy(client).catch(() => undefined);
  browserPolicy = policy ?? browserPolicy;
  return (browserPolicy ?? publicSitePolicy())?.maintenance === true;
});
