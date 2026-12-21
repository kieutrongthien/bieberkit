/**
 * cms
 *
 * @file        apps/site/src/routes/$locale.$slug.tsx
 * @description Renders a localized public content page fetched through composition.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { ArticleSections, loadArticleSections } from '../article-sections.tsx';
import { supportedLocales } from '../locales.ts';
import { loadPage } from '../composition.ts';
import { Page } from '../page.tsx';
import { isSlug, pageHead } from '../seo.ts';

export const Route = createFileRoute('/$locale/$slug')({
  staticData: { documentOnly: true },
  loader: async ({ params, context, location }) => {
    if (!supportedLocales.includes(params.locale) || !isSlug(params.slug)) throw notFound();
    if (params.slug === 'home') throw redirect({ href: '/' + params.locale + '/' + location.searchStr, statusCode: 308 });
    if (location.pathname.endsWith('/')) {
      throw redirect({ href: '/' + params.locale + '/' + encodeURIComponent(params.slug) + location.searchStr, statusCode: 308 });
    }
    const page = await loadPage(params.locale, params.slug);
    if (page === undefined) throw notFound();
    return { page, head: pageHead(context.site, params.locale, params.slug, page.title, page),
      sections: loadArticleSections(page, params.locale, params.slug) };
  },
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: ContentPage,
});

function ContentPage() {
  const { locale } = Route.useParams();
  const { page, sections } = Route.useLoaderData();
  return <Page page={page} locale={locale}><ArticleSections locale={locale} sections={sections} /></Page>;
}
