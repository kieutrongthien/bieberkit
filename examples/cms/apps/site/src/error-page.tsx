/**
 * cms
 *
 * @file        apps/site/src/error-page.tsx
 * @description Renders the public site error pages with a link to the locale home.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { useRouterState } from '@tanstack/react-router';
import { localeForPath } from './locales.ts';
import { localizedSiteMessage, publicSitePolicy } from './site-policy.ts';
import { SiteLayout } from './theme.tsx';

const messages = {
  en: { notFound: 'Page not found', failed: 'Something went wrong', home: 'Go to the homepage' },
  vi: { notFound: 'Không tìm thấy trang', failed: 'Đã xảy ra lỗi', home: 'Về trang chủ' },
  zh: { notFound: '找不到页面', failed: '发生错误', home: '返回首页' },
};

function ErrorPage({ kind }: { readonly kind: 'notFound' | 'failed' }) {
  const locale = useRouterState({ select: ({ location }) => localeForPath(location.pathname) });
  const base = locale.split('-')[0]?.toLowerCase();
  const language = base === 'vi' || base === 'zh' ? base : 'en';
  const message = messages[language];
  const policy = publicSitePolicy();
  const overrides = kind === 'notFound' ? policy?.notFound : policy?.serverError;
  const customTitle = localizedSiteMessage(overrides, locale);
  const title = customTitle ?? message[kind];
  return (
    <SiteLayout title={"cms"} items={[]} locale={locale}>
      <title>{title}</title>
      <h1 lang={customTitle === undefined && language !== locale ? language : undefined}>{title}</h1>
      <a className="bk-site-home" href={'/' + locale + '/'} lang={language}>{message.home}</a>
    </SiteLayout>
  );
}

export function MissingPage() {
  return <ErrorPage kind="notFound" />;
}

export function FailedPage() {
  return <ErrorPage kind="failed" />;
}
