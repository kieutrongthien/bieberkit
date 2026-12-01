/**
 * BieberKit
 *
 * @file        packages/create/src/scaffold/site-redirects.ts
 * @description Generates the redirect lookup used by public site routes.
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

import type { ProjectFile } from './render.ts';

export function siteRedirectsFile(
  file: (path: string, description: string, source: string) => ProjectFile,
  clientModule: string,
): ProjectFile {
  return file(
    'src/redirects.ts',
    'Reads exact-path redirect rules from the generated public API client.',
    `import { createIsomorphicFn } from '@tanstack/react-start';
import { createClient } from '${clientModule}';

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
  if (value.startsWith('//') || /[\\\\\\p{Cc}]/u.test(value)) return undefined;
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
`,
  );
}
