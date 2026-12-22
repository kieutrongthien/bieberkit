<!--
  BieberKit

  @file        docs/modules/cms-ux.md
  @description Defines the cohesive CMS authoring and public-site user experience for version 0.7.0.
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

# CMS and public site UX

- Packages: `@bieberkit/admin-antd`, `@bieberkit/plugin-pages`, `@bieberkit/plugin-categories`, `@bieberkit/plugin-tags`, `@bieberkit/plugin-menus`, `@bieberkit/plugin-seo`, `@bieberkit/plugin-redirects`, `@bieberkit/plugin-theme`, `create-bieberkit`
- Release: 0.7.0
- Roadmap: M2.3 Content and public site; the CMS starter pulled forward from M2.5
- Requirements: UI-05, UI-07, UI-11, UI-14, UI-16, UI-17, UI-23, UI-36, UI-39, UI-40, CNT-01 to CNT-04, SITE-11, SITE-13 to SITE-17, SEO-01 to SEO-06
- Status: Design, plan and initial regression tests approved by the maintainer on 2026-12-07; implemented and verified on 2026-12-09, retained on the feature branch for maintainer integration.

## Purpose and direction

Make the features shipped in 0.6.0 usable as one editorial product. Keep the existing identity, Ant Design, theme tokens, plugin ownership and backend security rules. The maintainer selected this direction over replacing the identity on 2026-12-07.

The work covers the publication list and editor, categories, tags, menus, search metadata, redirects, article comments, the CMS public theme, public forms, consent and error pages. Inspect the shared admin frame and base screens for regressions; reuse their established components. Authentication, authorization, tenant isolation, the release pipeline and the public APIs of `defineEntity` and `definePlugin` are outside implementation scope.

## Approaches

1. **Apply the existing UX components and identity throughout (selected).** Reuse `PageHeader`, `DataList`, `FormSection`, `SaveBar`, `EmptyState`, `Refusal`, `StatusBadge` and confirmation. Make focused additions to the editor and public theme. This preserves plugin compatibility and avoids a second design system.
2. Replace the identity and UI system. This adds migration and spec changes while leaving the same task-flow problems to solve. The maintainer chose to keep the identity.
3. Cosmetic CSS changes alone. This cannot prevent lost drafts, repair navigation or give editorial tasks a clear hierarchy, so it does not meet the request.

## Observed implementation gaps

- `PublicationsPage` renders the list and the editor together; selecting another record or loading another locale unmounts the current draft without a guard.
- `DraftForm`, `MenuForm` and `MetadataForm` do not use the existing save bar and route-leave warning. Preview and publish become disabled while dirty without explaining how to continue.
- The publication list does not expose the locale, published state or public address. Its title is picked from the latest translation, independent of the content language.
- `SeoPage` requires a manually entered locale and published slug before anything useful appears.
- CMS tables bypass the shared responsive list. Their empty, error, retry and action feedback differ from the base screens.
- The editor toolbar has no selected formatting state or undo/redo controls. Its editable surface is styled only with an inline border and minimum height. The editor is still editable when the parent disables its Ant Design form.
- Menus show repeated text buttons without a clear item hierarchy. Redirect creation occupies the page above the list, even when the person is only looking for an existing rule.
- The CMS theme styles the content route only. Generated forms and error pages render a bare `main`; consent sits outside the themed surface. Table, gallery and form layouts have no complete small-screen treatment.

### Reproduced baseline (2026-12-07)

A fresh `--template cms` project was generated in `/tmp`, linked to the built workspace, migrated and seeded. The admin and Nitro site ran on localhost; Chromium captured the seeded screens at 1440 and 360 px. The initial temporary probes were session artifacts. The durable reproductions now live in `e2e/cms-*.spec.ts`, with a generated-project fixture in `e2e/serve-cms.mjs` and a separate site that enables local consent probes.

| Finding                              | Reproduction                                                                                            | Observed result                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Lost draft                           | Open the sample article, change Title to `Unsaved audit title`, then press Edit on the home publication | No dialog; Title becomes `Welcome to your CMS`                          |
| Read-only editor still accepts edits | In a browser probe, remove `pages.manage` from the metadata response, open the article                  | Title is disabled, but the Content textbox has `contenteditable="true"` |
| Redirect page overflow               | Open `/admin/site-redirects` at a 360 px viewport                                                       | Document width 369 px; table exceeds the viewport                       |
| Redirect empty-state contrast        | Run axe with WCAG 2/2.1/2.2 AA tags on that screen                                                      | Serious `color-contrast` violation in the empty table cell              |
| Unthemed contact                     | Open `/en/forms/contact`                                                                                | No `.bk-theme`; browser-default headings, inputs and submit button      |
| Unthemed 404                         | Open `/en/missing`                                                                                      | No `.bk-theme`; bare error heading and link                             |

The seeded publication/category/tag/menu/SEO screens had no axe violations in this initial light/360 px scan. This does not cover their editing, dark, translated or failure states. No page errors occurred in the first navigation scan. Base admin screens were inspected as the existing visual reference, not claimed as exhaustively verified.

## Public API and compatibility

Preserve existing component props, routes and content storage. Add optional `disabled?: boolean` and `onValidityChange?: (valid: boolean) => void` to `ContentEditorProps` only where the integration tests demonstrate their need. `disabled` makes both the editor surface and its modifying controls read-only. Existing consumers retain their behavior when omitted.

Keep `SiteLayoutProps` compatible. Optional localized chrome values may be added to support a skip link, a locale home link and footer copy; the generated page, form and error renderers pass their locale explicitly. Public pages keep one `main` landmark and one `h1`.

The shared save bar adds optional `disabled`, `saveLabel` and `shortcut` props while preserving its defaults. A public-post form gives its action an explicit name and opts out of the document save shortcut. The additive `useContentBlocks(): readonly BlockDef[]` hook exposes the project's configured portable definitions so draft recovery validates the same blocks as the editor.

Additive publication-list fields and query parameters are permitted to present real localized state and to search the entire result set. Specify their response schema and parser together, with API tests. Do not claim a state from local guesses or filter only the currently loaded page. No new runtime dependency is needed. Published behavior changes receive changesets; stored data requires no migration.

## Behavior

### CMS-UX-01: A consistent page

Every CMS screen uses the shared page header with one heading, a short task-oriented description and its primary action. Content uses shared sheets and sections. Loading, empty, error with retry, and forbidden states are explicit. Every mutation reports success or a useful error. Long names and addresses wrap inside the screen. All text and accessible control names are written in en, vi and zh.

### CMS-UX-02: Find and open content

The publication list supports server-side text search, kind and content-language filters with a clear action. Rows show the translated title, page/article kind, actual publication state and updated time when the API supplies it. Opening a row shows an editor with a back action, rather than placing another full screen under the list. The record and locale are in the admin URL so refresh and browser Back retain context. On a phone the shared list uses cards.

List state is preserved when returning from an editor. List requests and summaries use the selected content language, independently of the admin interface language. Empty translations are described as missing translations, not as an empty published document. A new record is created by an explicit named form; dismissing an unopened creation form creates no orphan record.

Unicode substring search uses the existing `fold('ci')` rules consistently across drivers. To preserve this behavior without changing stored data, the server scans projected titles and slugs in bounded cursor batches and retains only the requested result page. Counting an entire matching set remains linear in the filtered catalogue size; a large catalogue needs an indexed search implementation. Content bodies are not loaded for the scan, and no full list is sent to the browser.

### CMS-UX-03: Edit, save, preview and publish safely

The title, address and excerpt have clear labels and help; content occupies the main writing surface. Translation controls describe content language and offer only the languages that the site serves, which are `locales.supported` of `bieberkit.config.ts` and reach the plugin through the framework service `locales` (`GET /api/v1/pages/locales`). The editor opens in the language of the address, then the language of the admin, then the default of the site, each only when the site serves it. The API refuses to save, preview or publish any other language with `PUBLICATION_LOCALE_UNSUPPORTED`, because the site answers such an address with "not found" and its preview with "unavailable"; reading what is already stored stays open. Saving and discarding use the shared sticky save bar. Both route navigation and changes of selected record/locale warn before discarding dirty content. Cancelling preserves all fields and editor content. Reload has the browser unsaved-changes warning, and long drafts can be restored using the existing local-draft mechanism, scoped by person, record and content locale.

Save validates before sending. While a save is pending the entire editor is read-only and duplicate save/publish requests are prevented. A failed save preserves input. Publish and preview explain that unsaved changes must first be saved; publishing confirms the title and content language because it changes the public site. Successful publication reports the public address from the server. Read-only access never presents controls that appear to accept edits.

A change is saved on its own about two and a half seconds after the last key, when the document is valid, the title is not empty and no call is running; a person can switch this off, and the choice is kept in the browser. A failed automatic save shows its error and is not tried again until the person changes something. The editor says whether the work is saved, is being saved, or waits to be saved.

Opening a cached editor waits for a successful fresh read before initializing its fields. Later refreshes preserve a mounted form and its unsent comment. Local recovery accepts the configured plugin blocks and keeps the same person, record and locale boundaries.

### CMS-UX-04: A usable block editor

Group text formatting, lists, insertions and history controls. Show current formatting with pressed states and synchronize the paragraph/heading selection with the cursor. Offer Undo and Redo with labels and disabled states. Use a focusable writing surface with comfortable line length, useful minimum height, clear keyboard focus and consistent document typography. Toolbar controls wrap or scroll within their own region at 360 px.

An image or a gallery can be chosen from the media library: the dialog lists the public pictures that are ready, with a search and thumbnails, and puts the address of the one chosen in the block, with its alt text. A person who may not read the library, or a project without the media plugin, sees only the fields for an address.

Preview and editing share content styles: responsive images, galleries, embeds, quotes, tables and calls to action. Wide tables scroll within the document. Opening a link or block dialog preserves the insertion position; cancel restores focus. Dialogs label fields, validate safe values and explain how to correct them. Invalid content cannot be silently saved as the last valid document. Disabled mode forbids toolbar, keyboard and atom edits.

### CMS-UX-05: Organize content

Categories and tags use the shared list, clear empty states, readable row actions and an accessible add/edit form. Name, slug and publication assignments form separate sections with help. Assigned publications show names. Cancel and close warn about dirty input; pending submissions cannot be dismissed as if they had failed. Delete confirmation names the term; errors have retry. Preserve the existing optimistic version check and show a conflict with a reload action that does not silently overwrite input.

### CMS-UX-06: Edit menus and search metadata

The menu editor shows numbered link rows with label, destination, accessible reorder controls and removal by name. Add, move and remove remain usable with a keyboard and on phones. Locale changes guard unsaved work. A shared save bar provides save/discard and route-leave protection.

SEO starts from a searchable selection of a published page or article and content language, rather than asking the person to memorize a slug. Keep a manual path entry for a reader who may read SEO but not publications. Distinguish missing publication from loading failure. Group search title/description, social image and advanced canonical/indexing controls. Show a textual search-result preview with safe text, clear fallback values and help. Existing API validation remains authoritative.

### CMS-UX-07: Redirects and article comments

Redirects open on the shared list; Add/Edit opens a focused form. Explain source, destination and the permanent/temporary/removed choice. A removed page needs no destination. Confirm delete by source. Guard changed form values on close, report successful save/remove and keep long URLs within mobile cards.

Article comments sit in their own section, with loading/error/empty states and readable text. A remove action names the comment. The interface states that comments are public. Guard an unsent comment when moving away. Posting requires an explicit, named public action; saving the private article by keyboard must never submit an unfinished comment.

### CMS-UX-08: A coherent public site

The theme remains the current green/cream editorial identity. Use consistent header, home navigation, readable content width, spacing, hierarchy and a footer. Add a keyboard skip link, visible focus, appropriate touch targets and responsive tables, galleries, embeds and content images. Preserve semantic rendering and plugin block overrides.

Forms, 404, 500 and maintenance use the same public visual language as content. Forms show labels, required indicators, useful pending/success/error feedback and a route back to the locale home. Never clear a failed submission. Consent is styled as a distinct responsive panel with equally reachable accept/reject and independent purpose choices; persisted choices and script gating remain unchanged.

Error and maintenance status codes, `Retry-After`, cache headers, canonical/hreflang/JSON-LD, preview privacy and same-origin API rules remain covered by integration tests. Content routes keep their zero-client-JavaScript baseline; visual chrome must not introduce hydration.

## Configuration and errors

Reuse validated project locales and theme configuration. No additional environment variables. Keep server `BkError` codes and permission checks. Screens translate their own explanatory text and show safe API errors with the recovery action. Do not add another error or toast system.

## Acceptance

- Browser tests use a seeded CMS project with the real built admin and API, then cover edits and publication end to end.
- Regression cases reproduce loss on record/locale changes, disabled editor edits, incomplete editor focus/format state, and unthemed form/error routes before fixes.
- Each CMS screen is checked in light/dark at 1440 and 360 px, with en/vi/zh text, no page-wide horizontal overflow and axe WCAG 2.2 AA checks. Include filled data, empty results, permission refusal, API failure and long text.
- Public home, article, contact/newsletter/lead, error and consent states are checked at both widths. Test no-JavaScript content routes, keyboard navigation and slow streamed sections.
- API tests cover locale-aware list/search and publication state, including multiple pages of results and untranslated records. Security semantics and stored documents remain compatible.
- Run `pnpm check`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, relevant Playwright suites, `pnpm check:admin-size` and the CMS Lighthouse check. Read every result; no production-ready claim with missing evidence.
- Add upgrade instructions: rebuild the admin for existing projects; scaffold-owned public app files must be ported explicitly, because updating package versions does not rewrite them.

## Delivery

Implement in reviewable slices: publication workflow and editor; taxonomy/menu/SEO/redirects/comments; public theme/forms/consent/errors; cross-screen verification and upgrade notes. Work on the current branch. Do not push, merge, release or modify protected repository instructions/workflows.

### Verification record (2026-12-08 to 2026-12-09)

| Check                                            | Result                                                                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `pnpm check`, `pnpm typecheck`, `pnpm lint`      | Passed; 35 packages typechecked, no lint warnings                                                                        |
| `pnpm test`                                      | 374 files and 4,774 tests passed; one file and 419 tests skipped                                                         |
| `pnpm build`                                     | 35 packages built                                                                                                        |
| `pnpm exec playwright test -c e2e/cms.config.ts` | 40 cases passed on the final implementation                                                                              |
| Existing admin Playwright suite                  | 107 distinct cases verified: 77 passed in the full run, followed by 2/2 audit and 29/29 generic-screen rechecks          |
| API reports and formatting                       | 73 API reports match; all changed files formatted                                                                        |
| CMS admin initial JavaScript                     | 322.6 kB compressed, within 400 kB                                                                                       |
| `pnpm test:seo`                                  | Three home and three article runs passed; no script transfer, CLS 0, LCP below 911 ms, lab interaction p75 at most 16 ms |

The full admin run exposed two stale test assumptions: a virtualized dropdown was expected to mount every option, and an empty list was expected to render a table. Both tests were corrected and their complete files or affected audit group rerun. The audit hold case overlaps the 77 initially passing cases; the combined coverage represents 107 distinct admin cases.

The browser checks cover Chromium, both admin palettes, 360/1440 px and en/vi/zh. Desktop/mobile screenshots were also inspected for the publication editor, lists, menu, SEO and public forms. The generated SSR tests cover slow article sections, cache behavior, themed 500 responses and maintenance 503 responses. Independent reviews covered the implementation and the corrected draft, editor, consent, SEO and selected-navigation findings.

Skipped tests require optional external services; their driver behavior is not certified by this run. Operating-system IME input was not manually exercised. Unicode search preserves exact totals through a bounded projection scan, with the catalogue-size limit described in CMS-UX-02.

Existing projects rebuild their admin and regenerate their client. Updating packages does not rewrite scaffold-owned public files; port those changes using the [0.6.1 upgrade steps](../releases/0.6.1-beta.md#upgrade). No content or consent data migration is required.

## Open questions

None. The maintainer approved the design, implementation plan, parallel execution and the initial failing regression tests before product implementation.
