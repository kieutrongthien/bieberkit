/**
 * cms
 *
 * @file        apps/site/src/routes/sitemap.$file.ts
 * @description Serves the published URLs for one entity type.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createFileRoute } from '@tanstack/react-router';
import { sitemapFileResponse } from '../sitemap.server.ts';

export const Route = createFileRoute('/sitemap/$file')({
  server: { handlers: { GET: ({ params }) => sitemapFileResponse(params.file) } },
});
