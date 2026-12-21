/**
 * cms
 *
 * @file        apps/site/src/optional-scripts.ts
 * @description Names the optional scripts that load after the visitor consents.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

type Purpose = 'analytics' | 'marketing';

// Use HTTPS sources or URLs on this site. The source also needs to be allowed by the site's Content Security Policy.
export const optionalScripts: Readonly<Record<Purpose, readonly string[]>> = { analytics: [], marketing: [] };
export const consentEnabled = optionalScripts.analytics.length > 0 || optionalScripts.marketing.length > 0;
