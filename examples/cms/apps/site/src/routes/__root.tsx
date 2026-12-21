/**
 * cms
 *
 * @file        apps/site/src/routes/__root.tsx
 * @description Defines the public document shell and its metadata.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createRootRoute, HeadContent, redirect, Scripts, useRouterState } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { ConsentBanner } from '../consent.tsx';
import { MissingPage } from '../error-page.tsx';
import { localeForPath } from '../locales.ts';
import { consentEnabled } from '../optional-scripts.ts';
import { browserHasSiteRedirect } from '../redirects.ts';
import { publicSite } from '../seo.ts';
import { publicSitePolicy, siteIsUnderMaintenance } from '../site-policy.ts';
import { siteStyles, themeStyles } from '../theme.tsx';

export const Route = createRootRoute({
  beforeLoad: async ({ location, preload }) => {
    if (!preload && (await siteIsUnderMaintenance() || await browserHasSiteRedirect(location.pathname))) {
      throw redirect({ href: location.href, reloadDocument: true });
    }
    return { site: publicSite() };
  },
  head: () => ({
    meta: [{ charSet: 'utf-8' }, { name: 'viewport', content: 'width=device-width, initial-scale=1' }],
    links: [siteStyles, themeStyles].flatMap((href) => href === undefined ? [] : [{ rel: 'stylesheet', href }]),
  }),
  shellComponent: Document,
  notFoundComponent: MissingPage,
});

function Document({ children }: { readonly children: ReactNode }) {
  const site = publicSite();
  const locale = useRouterState({ select: ({ location }) => localeForPath(location.pathname) });
  const documentOnly = useRouterState({ select: ({ matches }) => matches.at(-1)?.staticData.documentOnly === true });
  const policy = publicSitePolicy();
  return (
    <html lang={locale} data-site-origin={site.origin} data-site-indexable={String(site.indexable)} data-site-policy={JSON.stringify(policy)}>
      <head><HeadContent /></head>
      <body>{children}{consentEnabled && <ConsentBanner locale={locale} />}{(consentEnabled || !documentOnly) && <Scripts />}</body>
    </html>
  );
}
