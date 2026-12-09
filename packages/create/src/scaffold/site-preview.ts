/**
 * BieberKit
 *
 * @file        packages/create/src/scaffold/site-preview.ts
 * @description Generates the private preview route for signed draft URLs.
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @copyright   Copyright (c) 2026 Bieber Kieu
 * @license     Apache-2.0
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ProjectFile } from './render.ts';

export function sitePreviewFile(
  file: (path: string, description: string, source: string) => ProjectFile,
  clientModule: string,
  folder: string,
): ProjectFile {
  return file(
    'src/routes/preview.tsx',
    'Renders a private draft after the API validates its preview token.',
    `import { createFileRoute } from '@tanstack/react-router';
import { renderToStaticMarkup } from 'react-dom/server';
import { ApiError } from '../${clientModule}';
import { siteServerClient } from '../api.server.ts';
import type { SitePage } from '../composition.ts';
import { defaultLocale, supportedLocales } from '../locales.ts';
import { Page } from '../page.tsx';
import { SiteLayout, siteStyles, themeStyles } from '../theme.tsx';

const messages = {
  en: { unavailable: 'Preview unavailable', retry: 'Try the preview again' },
  vi: { unavailable: 'Không thể xem bản xem trước', retry: 'Hãy mở lại bản xem trước' },
  zh: { unavailable: '预览不可用', retry: '请重新打开预览' },
};

function previewDocument(request: Request, status: number, locale: string, page?: SitePage): Response {
  const language = locale.split('-')[0]?.toLowerCase();
  const words = messages[language === 'vi' || language === 'zh' ? language : 'en'];
  const title = page?.title ?? (status === 404 ? words.unavailable : words.retry);
  const body = request.method === 'HEAD' ? null : '<!DOCTYPE html>' + renderToStaticMarkup(
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="stylesheet" href={siteStyles} />
        {themeStyles !== undefined && <link rel="stylesheet" href={themeStyles} />}
        <title>{title}</title>
      </head>
      <body>{page === undefined
        ? <SiteLayout title={${JSON.stringify(folder)}} items={[]} locale={locale}><h1>{title}</h1></SiteLayout>
        : <Page page={page} locale={locale} />}</body>
    </html>,
  );
  return new Response(body, { status, headers: {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'private, no-store',
    'x-robots-tag': 'noindex, nofollow',
    'referrer-policy': 'no-referrer',
  } });
}

async function preview({ request }: { readonly request: Request }): Promise<Response> {
  const token = new URL(request.url).searchParams.get('token');
  if (token === null || token.length > 4096) return previewDocument(request, 404, defaultLocale);
  const client = siteServerClient(3000);
  if (!('getPagesPreview' in client) || typeof client.getPagesPreview !== 'function') {
    return previewDocument(request, 404, defaultLocale);
  }
  try {
    const result: unknown = await client.getPagesPreview({ query: { token } });
    const data = typeof result === 'object' && result !== null && 'data' in result ? result.data : undefined;
    if (typeof data !== 'object' || data === null || !('title' in data) || typeof data.title !== 'string' ||
        !('document' in data) || !('locale' in data) || typeof data.locale !== 'string' ||
        !supportedLocales.includes(data.locale)) {
      return previewDocument(request, 404, defaultLocale);
    }
    return previewDocument(request, 200, data.locale, { title: data.title, document: data.document });
  } catch (error) {
    const invalid = error instanceof ApiError && (error.status === 400 || error.status === 404);
    return previewDocument(request, invalid ? 404 : 503, defaultLocale);
  }
}

export const Route = createFileRoute('/preview')({ server: { handlers: { GET: preview, HEAD: preview } } });
`,
  );
}
