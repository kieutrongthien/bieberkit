<!--
  BieberKit

  @file        docs/adr/0049-public-site-node-runtime.md
  @description Proposes Nitro as the Node.js runtime for the generated public site.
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

# 0049. Node.js runtime for the public site

- Status: Proposed
- Date: 2026-11-30
- Deciders: Bieber Kieu
- Requirements: SITE-01 to SITE-04, SITE-06, SITE-09, FE-01, P8, P9, SEC-01, SEC-11, section 19.7

## Context

The specification selects TanStack Start for public SSR. The scaffolder already accepts `--site` and writes the four site environment keys. It still needs to generate an app, start it in development and build it for a separate Node.js deployment. The generated client can describe composition routes from project fragments.

## Options

| Option                                                       | For                                                                                                                   | Against                                                                                                          |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| A. TanStack Start with Vite and the Nitro Node preset        | Uses the documented integration for SSR, production assets and the Node server. Shares Vite with the admin toolchain. | Adds Nitro to projects with a site and ties deployment to a compatible Start and Nitro pair.                     |
| B. TanStack Start with Vite and a project-owned Node adapter | Owns the HTTP boundary and adds no hosting integration package.                                                       | The framework would own the HTTP-to-Fetch bridge, asset serving, streaming, connection draining and their tests. |

## Decision

The maintainer selected A. The generated `apps/site` uses the Vite build and Nitro Node preset. Run the built site with `node .output/server/index.mjs`. Keep prerendering disabled. Routes that need client-side React use the default Start streaming handler. Routes that mark themselves `staticData: { documentOnly: true }` render the loaded Start router through the React HTML stream without Start's hydration payload, client entry or JavaScript preloads. The request-local manifest keeps the styles and other route metadata. The scaffold opts the localized home and content routes into document-only rendering. A project that adds client-side React to either route removes its flag.

The generated site serves `/robots.txt` from a server route using the same validated environment and public origin as page metadata. When indexing is disabled, request middleware adds a global `noindex` directive to `X-Robots-Tag` after downstream handlers run, including on redirects and missing pages. The Start configuration explicitly registers the framework's server-function CSRF middleware alongside the crawler policy. Production with a configured origin permits crawling. The production sitemap directive points to the generated XML index. The publish job rebuilds the listings of registered sitemap fragments.

| Package                 | Reason                                                                               | Maintainer                               | License |
| ----------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------- | ------- |
| `@tanstack/react-start` | File routing and React SSR, as specified in SITE-01                                  | Tanner Linsley and TanStack contributors | MIT     |
| `nitro`                 | Vite integration and deployable Node server with asset serving and graceful shutdown | Pooya Parsa and Nitro contributors       | MIT     |

The implementation pins a compatible set of Start, Router, Vite and Nitro versions after a frozen install and build of a generated project under SEC-11. Only a project with a site declares the new dependencies.

The generated site depends on `@bieberkit/site-kit` for canonical metadata and language alternates. BieberKit maintains the package under Apache-2.0.

## App and request flow

- Keep `--site` optional. The scaffold has a public home page with the project name, a real 404 and `/health`. The site generates its locale list from the template in `apps/site/src/locales.ts`. The root redirects to the default locale, and each supported home page renders its own HTML language. `bieberkit dev` starts Vite after regenerating the project client and terminates it on shutdown. `bieberkit build` builds the site when present.
- Site server code reads validated site configuration through core's configuration layer. The site process receives the site settings it uses. Its client bundle and serialized SSR data contain only public values.
- The content route renders the `pages.content` fragment defined in the composition module spec. Its isomorphic loader uses the generated client. The server branch reads the validated `SITE_API_URL` origin, and the browser branch reads the same-origin API through Nitro’s development proxy and Caddy in production. Server functions are reserved for form submissions under SITE-04.
- Production routing ships with the site image. The proxy routes `/api/*` to web and `/admin/*` to the admin, then routes public pages and their assets to site. Docker startup follows the migrate, web and worker, site order in section 19.7.
- The site server forwards the service token, visitor IP and session under the API-12 contract in the composition module. Caddy clears the forwarding headers on public API traffic. Cacheable and personal responses follow SITE-18 and the CSP rules in SEC-01.
- The site server wraps the complete Start request and checks its final response. Server-side code reads the incoming session cookie through `readVisitorSessionCookie()`, which marks the request as session-dependent even when there is no cookie. A session read or outgoing `Set-Cookie` overrides any cache directives with `private, no-store`. After the headers of a shareable stream are decided, the accessor rejects a session read so a Suspense section cannot add personalized content to the stream.
- A project opts routes into shared caching through its response headers. The generated cache test checks the policy used by SSR and includes the assertion for public routes: their response must still advertise shared caching when requested with a visitor session. Interactive, personalized parts of public routes use the same-origin API on the client.
- The root route provides localized fallback pages for missing content and failed renders. The HTML document stays in the root shell, and TanStack Start supplies the 404 or 500 status. The fallbacks can render even when the composition API is unavailable.
- The settings plugin publishes the installation-wide site policy through a private, uncached API response. Site replicas coalesce refreshes and keep the last policy in memory for one second so the normal render still uses one composition call. Each document uses one policy snapshot. The request middleware serves a localized 503 document with `Retry-After` during maintenance. Health, robots, and the same-origin API remain reachable. The localized 404 and 500 pages use the same policy and fall back to scaffold text.
- Client navigation refreshes the public policy and requests a fresh document when maintenance is enabled. The site returns a standalone localized 500 document if React cannot produce the shell. Document-only routes wait for React boundaries to complete so their content does not need browser recovery scripts. Routes with deferred sections use the default streaming handler.
- The first smoke test checks HTML before hydration, 404 and health on the built app. The release test checks secrets are absent from client assets, and checks proxy routing and SIGTERM draining with the image.

## Evidence

TanStack documents the Vite and Nitro configuration for a Node deployment. Nitro documents the standalone output and graceful shutdown. [TanStack Start hosting guide](https://tanstack.com/start/latest/docs/framework/react/guide/hosting) · [Nitro Node runtime](https://nitro.build/deploy/runtimes/node)

The first generated site fixture installed under SEC-11 with Start 1.169.7, Router 1.170.46, Vite 8.3.8 and Nitro 3.0.261103-rc. It built, passed its TypeScript check, returned SSR HTML, 404 and health over HTTP, and exited with code 0 on SIGTERM. Running `bieberkit dev` brought up both the API and site, and SIGTERM closed both. The client entry was 110.20 kB gzip in the starter build, so the content-page budget remains open.

The package repositories publish MIT licenses. [TanStack Router and Start license](https://github.com/TanStack/router/blob/main/LICENSE) · [Nitro license](https://github.com/nitrojs/nitro/blob/main/LICENSE)

The generated Dockerfile takes the pnpm binary from the digest-pinned pnpm image maintained by the pnpm project (MIT). The build stage uses the existing digest-pinned Node Slim image. The runtime uses the digest-pinned Docker Hardened Node 26 image specified in section 19.2. [pnpm source](https://github.com/pnpm/pnpm) · [Docker Hardened Node migration guide](https://docs.docker.com/dhi/migration/examples/node/)

## Consequences

The site can deploy as its own Node process and image. Upgrades verify both the Vite plugin chain and the built Node server. The CLI retains responsibility for launching development processes, and Nitro owns asset serving and draining in production.

## Spec changes

Section 19.2 already names Nitro as the Node server. SITE-01 to SITE-04 and SITE-09 define the site behavior.

## Follow-ups

Land the scaffold and CLI integration first. Build on that app for locale routes, SITE-18 cache enforcement and its generated test, the site image, and the remaining SEO and content flows in M2.3. Use the CMS and privacy plugin dependencies named by the spec for redirects, consent and release budgets.
