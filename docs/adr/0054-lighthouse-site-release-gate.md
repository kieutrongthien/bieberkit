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

- Status: Proposed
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

Provide `pnpm test:seo` for a fresh generated site with a published homepage and article in SQLite. The fixture builds the generated TanStack Start application with the repository's pinned dependencies and serves it through Nitro. Lighthouse CI performs three navigation runs per route. Its worst result is the nearest-rank 75th percentile with three samples. The checks use the 2.5 s LCP, 0.1 CLS and 100 KB client JavaScript budgets.

The runner also measures three real browser link clicks per route with Chrome Event Timing and checks their lab 75th percentile against the 200 ms INP budget. Production field percentiles still come from real visits.

Lighthouse CI 0.15.1 is a development dependency from the Google Chrome team, licensed Apache-2.0. The 0.16.1 dependency graph failed pnpm's trust policy for a transitive Chromium package. The site test dependencies use the versions pinned by the generated app under ADR 0049.

## Evidence

The local run measured LCP p75 of 770 ms on the homepage and 765 ms on the article. Both recorded CLS of 0 and zero transferred JavaScript. The p75 of the three real link-click samples per route was at or below Chromium's 16 ms reporting threshold. The fixture is generated with `--site` and uses the pages plugin for its published records. The full `cms` template is tracked in M2.5.

The same fixture passed on Node.js 26.13.1 with `CI=true` and `GITHUB_ACTIONS=true`. The homepage and article recorded LCP p75 of 764 ms and 765 ms, respectively. Both recorded CLS of 0, zero transferred JavaScript and lab interaction p75 at or below 16 ms. An attempt to generate the real starter with `--template cms` returned `BK_CREATE_TEMPLATE_UNKNOWN`.

A separate generated project installed the release tarballs unpacked as local workspace packages with the generated supply-chain checks enabled. The packaged CLI completed `bieberkit build`, including the generated site's type check. After publishing the two records, LCP p75 was 765 ms on the homepage and 768 ms on the article. Both recorded CLS of 0, zero transferred JavaScript and lab interaction p75 at or below 16 ms.

Copies of the proposed release and pull request workflows passed `tools/check-workflows.ts`, actionlint and the offline zizmor audit. The proposed jobs have `contents: read`. GitHub execution is pending.

- [Lighthouse CI configuration](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md)
- [Chrome interaction timing](https://developer.chrome.com/docs/modern-web-guidance/guides/performance/interaction-paint-timing)

## Consequences

The local command and release job can run the same check without publishing results to an external service. Both use the fixture package pins and the already built workspace packages.

## Spec changes

SEO-09 and section 21 already describe the gate.

## Follow-ups

Section 16.3 requires the check on release candidates. Section 21 also runs it on pull requests into `main`. Enable both workflows with the seeded `cms` starter as the measurement target. The maintainer owns the workflow decisions under Workflow 6.

The proposed release `build` job adds these steps after `pnpm test` and before packing.

```yaml
- run: pnpm exec playwright install --with-deps chromium
- run: pnpm test:seo
```

The pull request `acceptance` job already installs Chromium. Add this step after `pnpm test:acceptance`.

```yaml
- if: github.event_name == 'pull_request' && github.base_ref == 'main'
  run: pnpm test:seo
```
