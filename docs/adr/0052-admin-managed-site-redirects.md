<!--
  BieberKit

  @file        docs/adr/0052-admin-managed-site-redirects.md
  @description Decides how to manage public site redirects and gone responses.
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

# 0052. Admin-managed site redirects

- Status: Proposed
- Date: 2026-12-01
- Deciders: Bieber Kieu
- Requirements: SEO-03, SEO-06, SEO-07, SITE-03, SITE-18, UI-34

## Context

Administrators need to retire pages and redirect old public paths. Rules must apply before rendering, including when a published page was cached before a rule was saved. Localized slug changes need the same record format.

## Options

| Option                                                                    | Benefit                                                                                                                            | Cost                                                                                        |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| A. A redirects plugin with an exact-path lookup through the generated API | The same rule works in the generated site and other headless sites. Rules can be saved with the same transaction as a slug change. | The first render makes a lookup for the current path.                                       |
| B. Generate and deploy proxy rules                                        | The proxy can redirect before it reaches the app.                                                                                  | Editing requires a deployment and projects must reproduce the configuration on their proxy. |

## Decision

Keep the rules in `@bieberkit/plugin-redirects`. A rule matches a normalized public pathname, including its locale. The plugin validates the destination and supports 301, 302, 307, 308 and 410. Its admin page can list, save and remove rules, and the public lookup answers only for the requested pathname. Route management uses the existing plugin permissions and generic admin shell.

The generated site consults the lookup before rendering. It skips API and operational endpoints. A removal returns HTTP 410. The rule and the `site:policy` purge event commit together so a change removes cached HTML that would bypass the lookup. Redirect and gone responses are private, so updates take effect on the next origin request.

## Evidence

The SQLite API tests cover permissions, Unicode lookup, loop prevention and transactional purge events. Chromium exercised creation, editing and deletion in the generated admin. The generated API client and Nitro served a 301, a localized 410 on GET and HEAD, and a 404 after the rule was removed. The generated SSR test exercises the fallback when the lookup fails.

## Consequences

A headless site can use the same lookup and preserve its own route handling when there is no rule. The site server sends service credentials and the verified visitor address on the public lookup. The lookup does not use a visitor session.

## Spec changes

SEO-03, SEO-06 and SEO-07 describe the behavior and need no changes.

## Follow-ups

Use the rules service when a published localized slug changes. Wire the plugin into the CMS template and verify its rules through a generated project.
