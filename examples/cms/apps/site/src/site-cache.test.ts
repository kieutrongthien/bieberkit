/**
 * cms
 *
 * @file        apps/site/src/site-cache.test.ts
 * @description Checks that a route advertised as shareable cannot use the visitor session.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { fileURLToPath } from 'node:url';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { bieberkitContent } from 'bieberkit/content-vite';
import { createServer, isRunnableDevEnvironment } from 'vite';
import type { Plugin } from 'vite';
import { describe, expect, it, vi } from 'vitest';
import { pageCacheHeaders } from '@bieberkit/site-kit';
import { defaultLocale } from './locales.ts';
import { readVisitorSessionCookie, withSiteCache } from './site-cache.server.ts';

// Use a request with a session when testing any route that advertises shared caching.
function expectSharedPage(response: Response): void {
  expect(response.headers.get('cache-control') ?? '').toMatch(/^public, s-maxage=\d+/);
  expect(response.headers.has('set-cookie')).toBe(false);
}

const request = () => new Request('https://site.example/en/', {
  headers: { cookie: 'unrelated=1; __Host-bk_session=visitor; preference=2' },
});
const publicPage = (body: string) => new Response(body, {
  headers: pageCacheHeaders({ sessionRead: false, setsCookie: false }),
});

// A blank project has no page endpoint until a module contributes the page fragment.
function fixtureClient(): Plugin {
  const module = '\0site-cache-client';
  return {
    name: 'site-cache-test-client',
    enforce: 'pre',
    resolveId: (source) => source.endsWith('/packages/client/src/index.ts') ? module : undefined,
    load: (id) => id !== module ? undefined : [
      'export class ApiError extends Error { constructor(status) { super(); this.status = status; } }',
      'export function createClient(options) {',
      '  async function get(path) {',
      '    const response = await options.fetch(options.baseUrl + path);',
      '    if (!response.ok) throw new ApiError(response.status);',
      '    return response.json();',
      '  }',
      '  return { getSettingsSitePolicy: () => get("/api/v1/settings/site-policy"),',
      '    getRedirectsLookup: ({ query }) => get("/api/v1/redirects/lookup?" + new URLSearchParams(query)),',
      '    getPagesPreview: ({ query }) => get("/api/v1/pages/preview?" + new URLSearchParams(query)),',
      '    getPagesSectionsBySlug: ({ path, query }) => get("/api/v1/pages/sections/" + path.slug + "?" + new URLSearchParams(query)),',
      '    getSitePagesBySlug: ({ path }) => get("/api/v1/site/pages/" + encodeURIComponent(path.slug)) };',
      '}',
    ].join('\n'),
  };
}

describe('SITE-18 shared site caching', () => {
  it('serves published HTML and head metadata through Start without depending on a visitor cookie', async () => {
    vi.stubEnv('APP_ENV', 'production');
    vi.stubEnv('SITE_URL', 'https://site.example');
    vi.stubEnv('SITE_API_URL', 'https://api.site.example');
    const vite = await createServer({
      root: fileURLToPath(new URL('../', import.meta.url)),
      configFile: false,
      mode: 'test',
      plugins: [fixtureClient(), bieberkitContent(), tanstackStart(), react()],
      optimizeDeps: { noDiscovery: true, include: [] },
      server: { middlewareMode: true, ws: false, watch: null },
    });
    try {
      const ssr = vite.environments.ssr;
      if (!isRunnableDevEnvironment(ssr)) throw new Error('The Vite SSR runner is unavailable.');
      const { default: entry } = await ssr.runner.import<typeof import('./server.ts')>('/src/server.ts');
      let maintenance = false;
      let unavailable = false;
      let redirectsUnavailable = false;
      const related = Promise.withResolvers<void>();
      const comments = Promise.withResolvers<void>();
      vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(input instanceof Request ? input.url : input);
        expect(url.origin).toBe('https://api.site.example');
        expect(new Headers(init?.headers).get('cookie')).toBeNull();
        if (url.pathname === '/api/v1/settings/site-policy') {
          if (unavailable) return Response.json({}, { status: 503 });
          return Response.json({
            data: { maintenance, retryAfter: 60, notFound: {}, serverError: {}, maintenanceMessage: {} },
          });
        }
        if (url.pathname === '/api/v1/redirects/lookup') {
          if (redirectsUnavailable) return Response.json({}, { status: 503 });
          const path = url.searchParams.get('path');
          return Response.json({ data: path?.endsWith('/old') === true ? {
            status: 301, target: '/' + defaultLocale + '/about',
          } : path?.endsWith('/retired') === true ? { status: 410 } : null });
        }
        if (url.pathname === '/api/v1/pages/preview') {
          if (url.searchParams.get('token') !== 'signed-fixture') return Response.json({}, { status: 404 });
          return Response.json({ data: { locale: defaultLocale, title: 'Private preview', document: { version: 1, blocks: [] } } });
        }
        if (url.pathname === '/api/v1/pages/sections/streamed') {
          if (url.searchParams.get('kind') === 'related') {
            await related.promise;
            return Response.json({ data: [{ title: 'Related article from API', path: '/' + defaultLocale + '/about' }] });
          }
          await comments.promise;
          return Response.json({ data: [{ body: 'Comment from API', createdAt: '2026-12-01T00:00:00.000Z' }] });
        }
        const headers = { 'cache-control': 'public, s-maxage=60', 'cache-tag': 'page:about' };
        if (url.pathname === '/api/v1/site/pages/streamed') {
          return Response.json({ data: {
            'pages.content': { title: 'Streamed article', article: true, document: { version: 1, blocks: [] } },
          } }, { headers });
        }
        if (url.pathname === '/api/v1/site/pages/failed') {
          return Response.json({}, { status: 503 });
        }
        if (url.pathname === '/api/v1/site/pages/home' || url.pathname === '/api/v1/site/pages/product') {
          const home = url.pathname.endsWith('/home');
          return Response.json({ data: {
            'pages.content': { title: home ? 'Site home' : 'Ceramic cup', document: { version: 1, blocks: [] } },
            'seo.fields': home ? {} : { type: 'product', structured: { product: { price: '12.50', currency: 'USD' } } },
          } }, { headers });
        }
        expect(url.pathname).toBe('/api/v1/site/pages/about');
        return Response.json({
          data: {
            'pages.content': {
              title: 'Shared page', document: { version: 1, blocks: [] }, excerpt: 'Page summary',
              seo: {
                type: 'article',
                structured: {
                  article: { datePublished: '2026-11-30', author: '</script><script>unsafe()</script>' },
                  organization: { name: 'Public publisher', url: '/about-us' },
                  breadcrumbs: [{ name: 'Home', url: '/' + defaultLocale + '/' }, { name: '', url: 'javascript:unsafe()' }],
                  faq: [{ question: 'When was it published?', answer: 'In November.' }],
                },
              },
            },
            'seo.meta': {
              title: 'Article SEO title', canonical: '/' + defaultLocale + '/article', image: 'javascript:unsafe()', robots: 'noindex',
            },
            'menus.main': [
              { label: 'Menu home', href: '/' + defaultLocale + '/' },
              { label: 'Unsafe menu item', href: '/a/..//other.example' },
            ],
          },
        }, { headers });
      });
      const load = (cookie: string, slug = 'about') => entry.fetch(new Request('https://site.example/' + defaultLocale + '/' + slug, {
        headers: { cookie },
      }));
      const published = await load('__Host-bk_session=visitor');
      expect(published.status).toBe(200);
      expectSharedPage(published);
      expect(published.headers.get('cache-tag')).toBe('page:about,site:policy');
      const html = await published.text();
      expect(html).toContain('Shared page');
      expect(html).toContain('<title>Article SEO title</title>');
      expect(html).toContain('href="https://site.example/' + defaultLocale + '/article"');
      expect(html).toContain('name="robots" content="noindex"');
      expect(html).not.toContain('javascript:unsafe()');
      expect(html).toContain('Menu home');
      expect(html).not.toContain('Unsafe menu item');
      expect(html).not.toContain('</script><script>unsafe()');
      for (const type of ['Article', 'Organization', 'BreadcrumbList', 'FAQPage']) {
        expect(html).toContain('"@type":"' + type + '"');
      }
      expect(html).toContain('"datePublished":"2026-11-30"');

      const home = await load('', '');
      expect(home.status).toBe(200);
      const homeHtml = await home.text();
      expect(homeHtml).toContain('"@type":"WebPage"');
      expect(homeHtml).toContain('"@type":"WebSite"');

      const product = await load('', 'product');
      expect(product.status).toBe(200);
      const productHtml = await product.text();
      expect(productHtml).toContain('"@type":"Product"');
      expect(productHtml).toContain('"offers":{"@type":"Offer","price":"12.50","priceCurrency":"USD"}');

      const preview = await entry.fetch(new Request('https://site.example/preview?token=signed-fixture'));
      expect(preview.status).toBe(200);
      expect(preview.headers.get('cache-control')).toBe('private, no-store');
      expect(preview.headers.get('x-robots-tag')).toBe('noindex, nofollow');
      expect(preview.headers.get('referrer-policy')).toBe('no-referrer');
      expect(await preview.text()).toContain('<h1>Private preview</h1>');
      const invalid = await entry.fetch(new Request('https://site.example/preview?token=invalid'));
      expect(invalid.status).toBe(404);
      expect(invalid.headers.get('cache-control')).toBe('private, no-store');
      await invalid.body?.cancel();

      try {
        const streamed = await load('', 'streamed');
        const reader = streamed.body?.getReader();
        if (reader === undefined) throw new Error('Expected the article stream.');
        const decoder = new TextDecoder();
        let partial = '';
        async function readUntil(text: string): Promise<void> {
          while (!partial.includes(text)) {
            const chunk = await reader?.read();
            if (chunk === undefined || chunk.done) throw new Error('The article stream ended before ' + text);
            partial += decoder.decode(chunk.value, { stream: true });
          }
        }
        await readUntil('Loading comments');
        expect(partial).toContain('Streamed article');
        expect(partial).toContain('Loading related articles');
        expect(partial).not.toContain('Related article from API');
        related.resolve();
        await readUntil('Related article from API');
        expect(partial).not.toContain('Comment from API');
        comments.resolve();
        await readUntil('Comment from API');
        expect(partial).not.toMatch(/<script[^>]+src=/);
        await reader.cancel();
      } finally {
        related.resolve();
        comments.resolve();
      }

      const legacy = await load('', 'old');
      expect(legacy.status).toBe(301);
      expect(legacy.headers.get('location')).toBe('/' + defaultLocale + '/about');
      expect(legacy.headers.get('cache-control')).toBe('private, no-store');
      const retired = await load('', 'retired');
      expect(retired.status).toBe(410);
      expect(retired.headers.get('cache-control')).toBe('private, no-store');
      expect(await retired.text()).toContain('<h1>');
      redirectsUnavailable = true;
      const redirectsFallback = await load('');
      expect(redirectsFallback.status).toBe(200);
      expect(redirectsFallback.headers.get('cache-control')).toBe('private, no-store');
      await redirectsFallback.body?.cancel();
      redirectsUnavailable = false;

      const error = await load('', 'failed');
      expect(error.status).toBe(500);
      expect(error.headers.get('cache-control')).toBe('private, no-store');
      const errorHtml = await error.text();
      expect(errorHtml).toContain('<header');
      expect(errorHtml).toContain('<footer');
      expect(errorHtml).toContain('<h1>Something went wrong</h1>');

      unavailable = true;
      const fallback = await load('__Host-bk_session=another');
      expect(fallback.status).toBe(200);
      expect(fallback.headers.get('cache-control')).toBe('private, no-store');
      await fallback.body?.cancel();

      unavailable = false;
      maintenance = true;
      const paused = await load('');
      expect(paused.status).toBe(503);
      expect(paused.headers.get('retry-after')).toBe('60');
      expect(paused.headers.get('cache-control')).toBe('private, no-store');
      const pausedHtml = await paused.text();
      expect(pausedHtml).toContain('<link rel="stylesheet"');
      expect(pausedHtml).toContain('<footer');
      expect(pausedHtml).not.toContain('<script');
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
      await vite.close();
    }
  }, 20_000);

  it('preserves public cache headers when the response ignores the visitor session', async () => {
    expectSharedPage(await withSiteCache(request(), async () => publicPage('Welcome')));
  });

  it('fails the public-cache assertion if a render reads the session, even for a guest', async () => {
    const guest = new Request('https://site.example/en/', { headers: { cookie: 'unrelated=1' } });
    const cases = [[request(), '__Host-bk_session=visitor'], [guest, undefined]] as const;
    for (const [incoming, session] of cases) {
      const response = await withSiteCache(incoming, async () => {
        expect(readVisitorSessionCookie()).toBe(session);
        return publicPage('Welcome');
      });
      expect(response.headers.get('cache-control')).toBe('private, no-store');
      expect(() => expectSharedPage(response)).toThrow();
    }
  });

  it('preserves outgoing cookies and forces a redirect that sets them to bypass shared caches', async () => {
    const response = await withSiteCache(request(), async () => {
      const response = publicPage('Welcome');
      response.headers.append('set-cookie', 'one=1; Path=/');
      response.headers.append('set-cookie', 'two=2; Path=/');
      response.headers.set('location', '/en/');
      return new Response(null, { status: 303, headers: response.headers });
    });
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/en/');
    expect(response.headers.getSetCookie()).toEqual(['one=1; Path=/', 'two=2; Path=/']);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it('rejects a session read in a deferred section after shared cache headers are sent', async () => {
    const boundary = Promise.withResolvers<void>();
    const response = await withSiteCache(request(), async () => new Response(new ReadableStream({
      start(controller) {
        void boundary.promise.then(() => {
          controller.enqueue(readVisitorSessionCookie());
          controller.close();
        }).catch((error: unknown) => controller.error(error));
      },
    }), { headers: publicPage('').headers }));
    expectSharedPage(response);
    boundary.resolve();
    await expect(response.text()).rejects.toMatchObject({ code: 'SITE_SESSION_BEFORE_HEADERS' });
  });
});
