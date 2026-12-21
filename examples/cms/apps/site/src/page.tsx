/**
 * cms
 *
 * @file        apps/site/src/page.tsx
 * @description Renders a page title and its stored block document.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createContent } from '@bieberkit/content';
import { renderContent } from '@bieberkit/content/react';
import type { ReactNode } from 'react';
import type { SitePage } from './composition.ts';
import { blocks } from 'virtual:bieberkit/content-blocks';
import { SiteLayout, blockComponents } from './theme.tsx';

const content = createContent({ blocks });

export function Page({ page, locale, children }: {
  readonly page: SitePage;
  readonly locale?: string | undefined;
  readonly children?: ReactNode;
}) {
  return <SiteLayout title={"cms"} items={page.menu ?? []} locale={locale}>
    <h1>{page.title}</h1>{renderContent(content, page.document, { components: blockComponents })}{children}
  </SiteLayout>;
}
