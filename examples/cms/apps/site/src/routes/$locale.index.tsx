/**
 * cms
 *
 * @file        apps/site/src/routes/$locale.index.tsx
 * @description Renders the home page when its locale is supported.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { ArticleSections, loadArticleSections } from '../article-sections.tsx';
import { supportedLocales } from '../locales.ts';
import { loadPage } from '../composition.ts';
import { Page } from '../page.tsx';
import { pageHead } from '../seo.ts';
import { SiteLayout } from '../theme.tsx';

const name = "cms";

export const Route = createFileRoute('/$locale/')({
  staticData: { documentOnly: true },
  beforeLoad: ({ params, location }) => {
    if (!supportedLocales.includes(params.locale)) throw notFound();
    if (!location.pathname.endsWith('/')) {
      throw redirect({ href: '/' + params.locale + '/' + location.searchStr, statusCode: 308 });
    }
  },
  loader: ({ params, context }) => loadPage(params.locale, 'home').then((page) => ({
    page, head: pageHead(context.site, params.locale, '', page?.title ?? name, page),
    sections: loadArticleSections(page, params.locale, 'home'),
  })),
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: Home,
});

function Home() {
  const { locale } = Route.useParams();
  const { page, sections } = Route.useLoaderData();
  return page === undefined ? <SiteLayout title={name} items={[]} locale={locale}><h1>{name}</h1></SiteLayout> : (
    <Page page={page} locale={locale}><ArticleSections locale={locale} sections={sections} /></Page>
  );
}
