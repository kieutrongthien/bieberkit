/**
 * cms
 *
 * @file        apps/site/src/routes/robots[.]txt.ts
 * @description Serves the public crawler directives for the current environment.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createFileRoute } from '@tanstack/react-router';
import { robotsTxt } from '@bieberkit/site-kit';
import { publicSiteSettings } from '../api.server.ts';

export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: () => {
        const { origin, indexable } = publicSiteSettings();
        return new Response(robotsTxt({
          production: indexable,
          ...(origin === undefined ? {} : { sitemap: origin + '/sitemap.xml' }),
        }), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
      },
    },
  },
});
