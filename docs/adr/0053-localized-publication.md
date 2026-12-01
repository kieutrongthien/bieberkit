<!--
  BieberKit

  @file        docs/adr/0053-localized-publication.md
  @description Decides how to publish localized pages and preserve their former paths.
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

# 0053. Localized publication and persistent slugs

- Status: Proposed
- Date: 2026-12-01
- Deciders: Bieber Kieu
- Requirements: API-10, CNT-01, SEO-02 to SEO-07, SITE-05, SITE-11, SEO-09

## Context

Public composition needs actual pages, homepage and article records. Editors can change each language independently. A new draft must preserve the previous publication until it is published. Slugs are unique within a locale, and a moved publication keeps its old address through a 301.

## Options

| Option                                                                      | Benefit                                                                          | Cost                                                                                |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A. A publication with one row per locale and an explicit published snapshot | The uniqueness rules, sitemap and draft boundary live in portable database rows. | Publication needs a service transaction and a separate admin action.                |
| B. Edit public content in place and keep a separate URL history             | The content editor needs one record and no publishing operation.                 | The public can see draft edits. A second writer has to keep URL history consistent. |

## Decision

A pages plugin owns publication identities and localized drafts with optional published snapshots. The published snapshot contains the title, excerpt, document and slug for exactly one locale. The default slug comes from the title through `slugify()`. Assign distinct slugs with the locale uniqueness constraint and reserve paths held by the redirects plugin.

A service transaction updates the published snapshot, writes a 301 rule for any former path through the redirects service, and queues the existing tag purge. Shared pages and sitemaps read only published snapshots. The draft preview flow uses the existing signed subject token and the private cache policy.

Pages and articles use the same publication lifecycle and differ in their public metadata and sitemap type. A CMS template can add taxonomy, menus and further editorial plugins around that lifecycle.

## Evidence

The SQLite tests verify Vietnamese transliteration, unique locale slugs, private drafts, alternates and a 301 recorded in the same transaction. Chromium edited and published a real article from the generated admin. Nitro returned a private signed preview before publication, rendered the published article with Article JSON-LD, served a 301 after the slug changed and exposed the newly published translation in the article sitemap after the worker rebuilt it.

## Consequences

Unpublished locale rows stay absent from public composition, alternate links and XML. The redirects plugin exposes an operation that joins a publication transaction, so a failed write cannot publish only the redirect or only the content.

## Spec changes

SEO-02, SEO-03, SEO-05, SEO-06 and SITE-05 already give the behavior. The existing packages supply the implementation primitives.

## Follow-ups

Use these published pages in the CMS streaming and Lighthouse checks. Administrator previews and slow section rendering use dedicated tests.
