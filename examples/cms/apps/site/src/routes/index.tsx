/**
 * cms
 *
 * @file        apps/site/src/routes/index.tsx
 * @description Redirects the site root to the default locale.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createFileRoute, redirect } from '@tanstack/react-router';
import { defaultLocale } from '../locales.ts';

export const Route = createFileRoute('/')({
  beforeLoad: ({ location }) => {
    throw redirect({ href: '/' + defaultLocale + '/' + location.searchStr, statusCode: 308 });
  },
});
