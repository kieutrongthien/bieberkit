/**
 * cms
 *
 * @file        apps/site/src/maintenance.server.tsx
 * @description Renders localized maintenance HTML with the retry delay.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { renderToStaticMarkup } from 'react-dom/server';
import { localeForPath } from './locales.ts';
import { currentSitePolicy } from './site-policy.server.ts';
import { localizedSiteMessage } from './site-policy.ts';
import type { SitePolicy } from './site-policy-client.ts';
import { SiteLayout, siteStyles, themeStyles } from './theme.tsx';

export function renderMaintenance(request: Request, pathname: string, policy: SitePolicy): Response {
  const locale = localeForPath(pathname);
  const language = locale.split('-')[0];
  const fallback = language === 'vi' ? 'Trang đang bảo trì'
    : language === 'zh' ? '站点正在维护' : 'The site is under maintenance';
  const message = localizedSiteMessage(policy.maintenanceMessage, locale) ?? fallback;
  return statusPage(request, locale, message, {
    status: 503,
    headers: { 'retry-after': String(policy.retryAfter) },
  });
}

export function renderGone(request: Request, pathname: string): Response {
  const locale = localeForPath(pathname);
  const language = locale.split('-')[0];
  const message = language === 'vi' ? 'Trang này đã được gỡ bỏ'
    : language === 'zh' ? '此页面已删除' : 'This page has been removed';
  return statusPage(request, locale, message, { status: 410 });
}

export function renderFailedDocument(request: Request, headers: Headers): Response {
  const locale = localeForPath(new URL(request.url).pathname);
  const language = locale.split('-')[0];
  const fallback = language === 'vi' ? 'Đã xảy ra lỗi'
    : language === 'zh' ? '发生错误' : 'Something went wrong';
  const message = localizedSiteMessage(currentSitePolicy()?.serverError, locale) ?? fallback;
  return statusPage(request, locale, message, { status: 500, headers });
}

function statusPage(request: Request, locale: string, message: string, init: ResponseInit): Response {
  const html = renderToStaticMarkup(
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>{message}</title>
        <link rel="stylesheet" href={siteStyles} />
        {themeStyles !== undefined && <link rel="stylesheet" href={themeStyles} />}
      </head>
      <body><SiteLayout title={"cms"} items={[]} locale={locale}><h1>{message}</h1></SiteLayout></body>
    </html>,
  );
  const headers = new Headers(init.headers);
  for (const name of ['content-encoding', 'content-length', 'content-range', 'etag']) {
    headers.delete(name);
  }
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set('cache-control', 'private, no-store');
  return new Response(request.method === 'HEAD' ? null : '<!DOCTYPE html>' + html, {
    ...init,
    headers,
  });
}
