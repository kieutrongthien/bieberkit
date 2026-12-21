/**
 * cms
 *
 * @file        apps/site/src/routes/sitemap[.]xml.ts
 * @description Serves the index of public entity-type sitemaps.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createFileRoute } from '@tanstack/react-router';
import { sitemapIndexResponse } from '../sitemap.server.ts';

export const Route = createFileRoute('/sitemap.xml')({
  server: { handlers: { GET: () => sitemapIndexResponse() } },
});
