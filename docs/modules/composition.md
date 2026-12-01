<!--
  BieberKit

  @file        docs/modules/composition.md
  @description Module spec of the site composition endpoints, their fragments, and purging what a publish changed (API-10, COMP-01 to COMP-03, SEO-07).
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# Site composition and purging

- Spec sections: API-09, API-10, COMP-01 to COMP-03, SEO-07
- Status: **Approved on 2026-11-28 by delegation of the maintainer** ("every proposal, decide yourself").

## Approaches

- **A. A module contributes `fragments`, as it contributes routes** (picked). One way to extend (P1), typed through `ModuleContributions`.
- B. A `site` service that a module calls at boot (`site.fragment(name, loader)`). A second way to extend, and fragments would not be known before the services are made.

COMP-01 names `site.fragment`; its meaning is kept by `defineFragment({ name, … })`.

## Fragments

```ts
defineFragment({
  name: 'pages.content', // <module>.<what>, unique
  on: 'page', // 'page' | 'layout'
  primary: true, // a page exists when a primary fragment finds something
  tags: ({ slug }) => [`page:${slug}`],
  load: async ({ slug, locale }, services) => (found ? data : undefined),
  ttlSeconds: 300, // default 300
});
```

A loader gets no principal: a fragment returns public data only (COMP-03), whoever asks.

## Endpoints (`@bieberkit/http`)

| Route                                             | Answers                                                    |
| ------------------------------------------------- | ---------------------------------------------------------- |
| `GET /api/v1/site/pages/:slug?locale=&fragments=` | `{ data: { '<name>': value } }` of the fragments of `page` |
| `GET /api/v1/site/layout?locale=&fragments=`      | the same for `layout`                                      |

- Without `fragments`, every fragment of that kind runs; with it, those named, and an unknown name is `SITE_FRAGMENT_UNKNOWN` (400).
- Fragments run in parallel (COMP-02). Each is kept in the cache under its own tags, for its tenant, locale and slug. A loader that throws fails the request.
- A page whose primary fragments find nothing is `SITE_PAGE_NOT_FOUND` (404), which is not cached.
- Both are public, `s-maxage=60, stale-while-revalidate=300`, with `cache-tag` the union of the tags of what ran (API-09).
- The routes exist only when a module contributes a fragment.
- `bieberkit client:generate` includes `getSitePagesBySlug` and `getSiteLayout` when the project contributes fragments (SITE-02). The generator reads the route definitions without running the fragment loaders.

## Generated public pages

The generated site renders the `pages.content` page fragment. It expects a string `title` and a `document` in the versioned block format. The site uses the shared React renderer to draw the document. The locale home looks up slug `home` and keeps the starter heading when that page is absent. A missing fragment on a locale-prefixed slug route produces HTTP 404. Other API errors reach the route error boundary.

Each render reads the page composition endpoint with its slug and locale. SSR uses the validated HTTP origin in `SITE_API_URL`. Browser navigation uses the same-origin API, proxied by Nitro’s Vite integration in development and by Caddy in production. These reads use the public fragment contract. SSR uses the site-to-API forwarding contract below.

A published `pages.content` fragment may carry `excerpt` and a `paths` object keyed by locale. Each path is the published slug without its locale prefix, or an empty string for a locale home. Omit unpublished translations. The generated site validates those entries against its supported locales and slug rules and uses them for `hreflang` and `x-default`. The current route supplies its canonical path. All URLs use `SITE_URL`. A starter page without published content and a site outside production both render `noindex`.

The page route and composition endpoint accept Unicode letters and numbers in a slug. The site encodes each validated slug segment for canonical and alternate URLs, and composition gives its fragment loaders the decoded slug. Composition hashes non-ASCII slugs for its internal cache keys. A fragment uses an ASCII cache tag such as a stable entity identifier.

The generated site reads the optional `seo.fields` fragment for title, description, canonical URL, image, type and robots. The default metadata uses the visible title, excerpt, localized URL and publication state. Canonical and image values may be HTTP URLs or root-relative paths on the site.

Published pages render Schema.org JSON-LD with the shared helpers. The SEO `type` selects Article or Product, and other content emits WebPage. `structured.article` may include `datePublished`, `dateModified` and `author`. `structured.product` may include `price` and `currency`. A published homepage also emits WebSite. `structured.organization` and `structured.website` can supply `name`, `url` and an organization `logo`. `structured.breadcrumbs` accepts an array of name and URL pairs, and `structured.faq` accepts question and answer pairs. The site validates the fields for each supported helper and serializes them with `jsonLdText()`.

### Shared HTML (SITE-12, SITE-18)

A production HTML response is eligible for shared caching when its published composition response names purge tags and permits shared caching, and the current site policy was read successfully. The HTML reply carries the composition tags and `site:policy`. Changes to the built-in site settings publish a purge through the outbox. A failed policy read may reuse the local snapshot for rendering, with shared caching disabled for that response.

Configure the CDN to honor origin `Cache-Control` and key eligible HTML by host, path and query. Leave cookies out of the cache key. Bypass `/api`, `/api/*`, the admin paths and requests with `Authorization` at the edge. The generated Caddy proxy also sends `private, no-store` on API responses. Routes with session-dependent output must use `readVisitorSessionCookie()` for guests and signed-in visitors, or set `private, no-store` for every visitor. Preview and maintenance responses are private. The generated site test checks a published route with an incoming cookie through the SSR entry point.

## Site-to-API requests (API-12)

The site sends `X-Bk-Site-Token` and `X-Bk-Visitor-IP` to `SITE_API_URL` from its server-side generated client. It forwards the BieberKit session cookie only to personal API endpoints. The token never enters Vite's client bundle and the client refuses upstream redirects. Public composition, policy and sitemap reads have public response contracts. SSR code that calls a personal API endpoint uses the session-tracking accessor before sending headers.

The API trusts the visitor IP only when the token matches and the TCP peer is on a loopback or private IPv4/IPv6 network. The peer check does not use `TRUST_PROXY`. Indirect browser requests cannot present either internal header: the generated Caddy proxy removes both before routing to the API and overwrites the visitor address before routing to the site. The site validates both its proxy peer and the IP literal before forwarding. The generated web role trusts one Caddy hop for direct browser API requests. A deployment with another public proxy applies the same header policy and sets the appropriate trusted hop count. The API strips the internal headers from what handlers and loggers can read.

Valid site forwarding affects IP-based limits and the Fetch Metadata check. A site-enabled project uses the shared database counters for the coarse limit of 1,200 requests per minute per address. It grants no application permissions and carries no tenant identity. A disallowed Origin is still refused. Requests with missing or invalid forwarding use the normal HTTP pipeline and its existing CSRF checks.

## Published sitemaps (SEO-05)

A module may contribute one sitemap fragment per entity type. It uses `on: 'sitemap'`, the name `<type>.sitemap` and a loader returning at most 50,000 canonical path entries. Each entry has a root-relative `path` and may include an ISO `lastmod` date. The loader gets no slug, locale or principal. It supplies published translations for the current site. A project with no sitemap contributions has no sitemap API routes.

The existing composition cache stores the validated listing per entity type and tenant. `GET /api/v1/site/sitemap` lists the types. `GET /api/v1/site/sitemap/:type` reads one listing, or returns 404 for an unknown type. A cold cache can load a current listing on demand. The publish outbox job invalidates the sitemap cache tag, preloads fresh listings and then purges the CDN. This uses the same worker and cache as the page-fragment purge.

A generated site serves `/sitemap.xml` and `/sitemap/<type>.xml` when indexing is enabled. It reads the sitemap endpoints through the generated client and builds absolute URLs with `SITE_URL`. The XML responses carry the sitemap cache tag, and production robots.txt links to the index.

## Purging

`purgeSite(em, tags)` writes an outbox event with the change that publishes. After commit, a job of the server drops the cached fragments of those tags, then tells the CDN. Nothing is called inside the transaction.

The CDN is a `PurgeDriver { purge(tags) }` of `@bieberkit/cache`, chosen by `CDN_PURGE`:

| `CDN_PURGE`      | Subpath                             | Needs                                     | Does                                                                                    |
| ---------------- | ----------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------- |
| `none` (default) |                                     |                                           | nothing at the CDN                                                                      |
| `webhook`        | `@bieberkit/cache/purge-webhook`    | `CDN_PURGE_URL`, `SITE_REVALIDATE_SECRET` | `POST { tags }`, signed: `x-bk-signature: t=<seconds>,v1=<hex HMAC-SHA256 of "t.body">` |
| `cloudflare`     | `@bieberkit/cache/purge-cloudflare` | `CDN_PURGE_ZONE`, `CDN_PURGE_TOKEN`       | purge by tag, 30 tags a call                                                            |

A failed purge fails the job, which the queue tries again.

## Not in this work

- A tenant of a public call by domain (DATA-19): in a `shared-schema` project the composition endpoints have no tenant yet, so a fragment of a tenant entity is refused there. A `single` project is not affected.
- The `pages`, `menus` and `seo` plugins that give real fragments (M2.5).

## Tests

| What                                                                   | Proof                                               |
| ---------------------------------------------------------------------- | --------------------------------------------------- |
| Which fragments run, tags, headers, 404, 400, the cache and its tenant | `packages/http/src/composition.test.ts`             |
| A purge drops the cache after commit and calls the driver              | `packages/server/src/site.test.ts`                  |
| The two drivers                                                        | `packages/cache/src/adapters/purge-*/index.test.ts` |
