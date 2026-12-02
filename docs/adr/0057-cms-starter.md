<!--
  BieberKit

  @file        docs/adr/0057-cms-starter.md
  @description Defines the CMS starter and its seeded Lighthouse targets.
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

# 0057. Compose a CMS starter from editorial plugins

- Status: Accepted
- Date: 2026-12-01
- Deciders: Bieber Kieu
- Requirements: §12, §21, SEO-01, SEO-09, SITE-10, SITE-14

## Decision

The maintainer brought the CMS starter into the M2.3 delivery. The template installs the base plugins, editorial publications, categories, tags, menus, SEO, the default CMS theme and redirects. Pages and posts use separate publication kinds and share the existing locale, draft and publish lifecycle from ADR 0053.

A template owns the default admin menu and any project files it adds. CMS adds a seed that publishes one home page and one article and creates the English main menu. Seeds use the owning services and retain existing editorial records on rerun. The site is enabled by default and may be omitted with the existing flag.

Menus and SEO contribute public fields to the page composition already used for SSR. The new CMS theme is a project dependency with a portable site export. It owns presentation, including the menu and optional block renderers. The stored publication schema stays independent of presentation.

Categories and tags associate with publication identities, across their locales. SEO metadata is localized. Public metadata and menu destinations are validated at the API and again where the site consumes them.

## Verification

Create the starter with `--template cms`, migrate and seed twice, and verify the live menu, homepage, article, structured metadata, sitemap and admin. Run Lighthouse against the seeded routes. The two GitHub workflows in ADR 0054 run the same local command.

A generated SQLite project built from the packed packages retained two publications after the second seed. Chromium opened the Categories, Tags, Main menu and Search metadata screens, then edited the article's search title and saw the new title in the public SSR response. The CMS Lighthouse run followed the seeded menu and checked the theme and JSON-LD with JavaScript disabled.

## Dependencies

The starter uses first-party BieberKit plugins under Apache-2.0. The CMS theme consumes the site's pinned React version as its peer. It adds no third-party runtime library.
