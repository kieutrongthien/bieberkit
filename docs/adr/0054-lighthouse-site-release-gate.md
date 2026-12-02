<!--
  BieberKit

  @file        docs/adr/0054-lighthouse-site-release-gate.md
  @description Proposes a reproducible Lighthouse release gate for real published content.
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

# 0054. Lighthouse checks for the CMS reference site

- Status: Accepted
- Date: 2026-12-01
- Deciders: Bieber Kieu
- Requirements: SEO-09, SITE-13, §18.1, §21

## Context

Release candidates need repeatable checks on a published homepage and article. Cover the server render, public API, slug and cache behavior that a generated project uses. A release candidate cannot depend on an external fixture service or a deployment.

## Options

| Option                                                      | Benefit                                                                                               | Cost                                                                             |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| A. Build and publish a small CMS reference site on loopback | The check exercises the repository's packages, generated site and real published content on each run. | The job needs Chromium and starts two processes.                                 |
| B. Audit a remote CMS installation                          | The pages represent a deployed environment.                                                           | A failed or stale external deployment can give results about a different commit. |

## Decision

`pnpm test:seo` creates a project with `--template cms`, migrates SQLite and runs the starter seed for the home page, article and main menu. It builds the generated TanStack Start application and serves it through Nitro. Lighthouse CI performs three navigation runs per route. Its worst result is the nearest-rank 75th percentile with three samples. The checks use the 2.5 s LCP, 0.1 CLS and 100 KB client JavaScript budgets. Chromium also follows the seeded menu, checks the theme stylesheet and verifies the article's canonical URL and JSON-LD.

The runner also measures three real browser link clicks per route with Chrome Event Timing and checks their lab 75th percentile against the 200 ms INP budget. Production field percentiles still come from real visits.

Lighthouse CI 0.15.1 is a development dependency from the Google Chrome team, licensed Apache-2.0. The 0.16.1 dependency graph failed pnpm's trust policy for a transitive Chromium package. The site test dependencies use the versions pinned by the generated app under ADR 0049.

## Evidence

The shipped CMS starter passed under Node.js 26.14.0 with `CI=true` and `GITHUB_ACTIONS=true`. LCP p75 was 914 ms on `/en/` and 908 ms on `/en/sample-post`. Both routes recorded CLS 0, zero transferred JavaScript and lab interaction p75 at or below 16 ms. Chromium followed the menu with JavaScript disabled and confirmed the theme and article metadata.

The workflow steps passed the repository's permission checker. Preflight copies received an actionlint and offline zizmor audit. Hosted GitHub execution awaits a matching PR or release candidate.

- [Lighthouse CI configuration](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md)
- [Chrome interaction timing](https://developer.chrome.com/docs/modern-web-guidance/guides/performance/interaction-paint-timing)

## Consequences

The local command and release job can run the same check without publishing results to an external service. Both use the fixture package pins and the already built workspace packages.

## Spec changes

SEO-09 and section 21 already describe the gate.

## Workflow placement

Section 16.3 requires the check on release candidates. Section 21 also runs it on pull requests into `main`. Both workflows use the seeded `cms` starter. The maintainer approved the two jobs under Workflow 6.

The release `build` job runs these steps after `pnpm test` and before packing.

```yaml
- run: pnpm exec playwright install --with-deps chromium
- run: pnpm test:seo
```

The pull request `acceptance` job installs Chromium before this step.

```yaml
- if: github.event_name == 'pull_request' && github.base_ref == 'main'
  run: pnpm test:seo
```
