<!--
  BieberKit

  @file        docs/superpowers/plans/2026-11-30-m23-site-foundation.md
  @description Plans the M2.3 public site scaffold and CLI lifecycle.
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

# Public site foundation implementation plan

- Status: Done on 2026-12-01

> Builders use Superpowers Executing Plans or Subagent-Driven Development and track each task below.

Generate a standalone TanStack Start and Nitro app when a project enables `--site`. Follow [ADR 0049](../../adr/0049-public-site-node-runtime.md), SITE-01, SITE-04 and SITE-09.

## Global constraints

- Keep the current checkout and use pnpm. Apply the project dependency policy without exceptions.
- A generated site starts with a public project heading and a health endpoint. A missing route returns 404.
- The standalone preview and development server have no dependency on CMS fragments. The subsequent content integration owns the typed composition calls, localized routes and block payload.
- The production proxy and site image ship together. Service-token forwarding follows the maintainer workflow for API-12.

## Tasks

- [x] Add scaffold tests in `packages/create/src/create.test.ts` for `--site` and the default project. Verify separate TypeScript configuration, tight dependency scope and the absence of the placeholder note.
- [x] Implement `siteFiles` in `packages/create/src/scaffold/site.ts` and call it from `renderProject`. Pin TanStack Start, Router and Nitro alongside the existing Vite and React versions. Serve the home route with SSR and `/health` with a server route.
- [x] Add tests in `packages/cli/src/runtime.test.ts` and `packages/cli/src/build.test.ts`. Check the default site port and worker shutdown, site typechecking, Vite build location and the build error code.
- [x] Update `devCommand` and `buildCommand` to detect `apps/site/package.json` and run site Vite after client generation.
- [x] Install and build a generated fixture with unchanged supply-chain policy. Start Nitro and verify the raw HTML, HTTP 404 and health. Run `pnpm check`, `pnpm typecheck`, `pnpm lint` and `pnpm test`.

The generated fixture passed a frozen install, Vite build and TypeScript check. The HTTP smoke checks covered SSR HTML, 404, health and shutdown on SIGTERM in production and the API and site lifecycle under `bieberkit dev`. The repository checks passed with 4,659 tests and 415 skipped.

## Production deployment

This slice implements SITE-03 and the image and rollout topology in sections 19.2 and 19.7. It uses the proxy and Compose conventions from ADR 0026 and the Nitro runtime from ADR 0049.

- [x] Write failing scaffold tests for the optional Dockerfile, same-origin proxy routes, site rollout and restricted runtime environment.
- [x] Generate the site Dockerfile and extend Compose and Caddy only for projects with a public site. Pin the runtime base by digest.
- [x] Check the generated Compose model, build and probe the site image, and exercise Caddy's routing when the Docker registry and daemon permit.
- [x] Run the repository checks and record deployment evidence and remaining gates in the roadmap.

## Content-page JavaScript budget

- [x] Assert that generated content routes select document-only rendering, while the generated server keeps Start's normal renderer available to interactive routes.
- [x] Run the standalone Nitro build against a real composition API and verify HTML, stylesheet and structured-data output. Check the stock content pages in Chromium for zero JavaScript downloads and exercise an interactive fixture route on the same server.
- [x] Verify that a slow Suspense section can stream after the initial HTML when a route uses the default Start handler. Record the exact coverage and remaining work in the roadmap.

## Session-dependent responses (SITE-18)

- [x] Test the scaffold's cache protection at the final Start response and test the generated guard against a render that reads the visitor's session and declares shared caching.
- [x] Keep the session-read flag in request scope. Check the finalized response for that flag and for every outgoing cookie. Freeze access before writing shared headers so a deferred component cannot personalize an already-shareable stream.
- [x] Run the generated tests and probe the actual Start server with header-declaring, session-reading, cookie-setting and streaming routes. Run the four repository checks.

## Published sitemaps (SEO-05)

- [x] Test separate per-type listings, worker rebuilding after publish and the generated XML routes.
- [x] Let modules contribute one sitemap fragment per entity type. Expose the available types and each cached listing through the generated client. Rebuild the listings after commit, before CDN invalidation.
- [x] Serve the index and one XML file per type using the configured public origin. Link the index from production robots.txt and verify the generated project against a live API.

## Site service authentication (API-12)

- [x] Cover a valid private peer and token, invalid and missing credentials, public peers, forwarded-IP validation, session permissions, CORS origins, and the generated proxy boundary.
- [x] Resolve the authenticated visitor address before the limiter. Preserve session and authorization checks. Remove site credentials before exposing request headers to application code.
- [x] Forward the validated Caddy visitor address and session from the server-only generated client, with a direct local peer fallback for development. Verify the production proxy and site build and run the four repository checks.

## Public submissions (SITE-15)

- [x] Verify that the generated client, routes, submission service and honeypot are present only when the site is selected.
- [x] Register the contact, newsletter and lead capture forms and store valid submissions. Reuse the resolved visitor IP and the shared rate counters.
- [x] Exercise the generated browser form and the API over loopback. Verify that honeypot submissions leave no row and that the rate limit returns 429. Run the repository checks.

## Optional script consent (SITE-16, PDP-02)

- [x] Test that a visitor starts with denial, can grant each purpose independently, and can withdraw a stored choice.
- [x] Scaffold the privacy plugin and the optional script controls. Keep disabled scripts out of the document and browser requests before consent.
- [x] Probe a generated site with Chromium for independent purpose grants, persistence after reload, withdrawal and the default no-script build.

## Published HTML caching (SITE-12, SITE-18)

- [x] Add a generated SSR test that requests a published route with a visitor cookie and validates its cache headers and purge tags. Add coverage for maintenance, private policy reads and a session-aware render.
- [x] Accept cache metadata from the public composition read and apply it to successful HTML after the response guard. Serve public composition upstream without a visitor session.
- [x] Use `site:policy` for site setting invalidation and document the CDN key and API bypass. Test the outbox and verify the generated SSR test.

## Structured metadata (SEO-01, SEO-04)

- [x] Exercise the SEO fragment through generated SSR and test its structured data with malformed metadata and script text.
- [x] Pass the optional fragment into the generated head. Validate public URLs and feed the supported fields to the existing site-kit helpers.
- [x] Build and typecheck a generated site, then run repository checks and record the evidence.
