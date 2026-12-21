/**
 * cms
 *
 * @file        apps/site/src/router.tsx
 * @description Creates the router for each render of the public site.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createRouter } from '@tanstack/react-router';
import { FailedPage } from './error-page.tsx';
import { routeTree } from './routeTree.gen.ts';

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    documentOnly?: boolean;
  }
}

export function getRouter() {
  return createRouter({ routeTree, trailingSlash: 'preserve', defaultErrorComponent: FailedPage });
}
