/**
 * cms
 *
 * @file        apps/site/src/theme.tsx
 * @description Selects the public site layout, stylesheet and block renderers.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

/// <reference types="vite/client" />

export { SiteLayout, blockComponents } from '@bieberkit/plugin-theme/site';
export { default as themeStyles } from '@bieberkit/plugin-theme/site.css?url';
export { default as siteStyles } from './site.css?url';
