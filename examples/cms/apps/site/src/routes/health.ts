/**
 * cms
 *
 * @file        apps/site/src/routes/health.ts
 * @description Answers the health probe of the public site.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/health')({
  server: {
    handlers: {
      GET: () => Response.json({ status: 'ok' }, { headers: { 'cache-control': 'no-store' } }),
    },
  },
});
