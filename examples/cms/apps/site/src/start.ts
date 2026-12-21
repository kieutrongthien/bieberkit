/**
 * cms
 *
 * @file        apps/site/src/start.ts
 * @description Configures the request middleware of the public site.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start';
import { getResponseHeader, setResponseHeader } from '@tanstack/react-start/server';
import { publicSiteSettings, siteServerClient } from './api.server.ts';
import { renderGone, renderMaintenance } from './maintenance.server.tsx';
import { readSiteRedirect, redirectChangesPath } from './redirects.ts';
import { disableSharedPageCaching } from './site-cache.server.ts';
import { loadSitePolicy } from './site-policy.server.ts';

const responsePolicy = createMiddleware().server(async ({ next, request, pathname, handlerType }) => {
  const indexable = publicSiteSettings().indexable;
  try {
    const read = request.method === 'GET' || request.method === 'HEAD';
    const infrastructure = pathname === '/health' || pathname === '/preview' || pathname === '/robots.txt' || pathname === '/sitemap.xml' ||
      pathname.startsWith('/sitemap/') || pathname.startsWith('/api/');
    if (handlerType === 'router' && read && !infrastructure) {
      const [policy, rule] = await Promise.all([
        loadSitePolicy(request, indexable),
        readSiteRedirect(siteServerClient(1500), pathname).catch(() => undefined),
      ]);
      if (policy?.maintenance === true) return renderMaintenance(request, pathname, policy);
      if (rule === undefined) disableSharedPageCaching();
      if (rule?.status === 410) return renderGone(request, pathname);
      if (rule != null && redirectChangesPath(rule.target, request.url)) {
        return new Response(null, {
          status: rule.status,
          headers: { location: rule.target, 'cache-control': 'private, no-store' },
        });
      }
    }
    return await next();
  } finally {
    if (!indexable) {
      const robots = getResponseHeader('x-robots-tag');
      setResponseHeader('x-robots-tag', robots ? 'noindex, ' + robots : 'noindex');
    }
  }
});

const csrf = createCsrfMiddleware({ filter: ({ handlerType }) => handlerType === 'serverFn' });

export const startInstance = createStart(() => ({ requestMiddleware: [responsePolicy, csrf] }));
