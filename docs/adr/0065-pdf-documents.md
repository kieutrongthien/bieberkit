<!--
  BieberKit

  @file        docs/adr/0065-pdf-documents.md
  @description Decision record: printable documents rendered to PDF in the worker with react-pdf, in the package @bieberkit/documents (MOD-14).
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

# 0065. PDF documents rendered in the worker

- Status: Proposed
- Date: 2026-12-18
- Deciders: Bieber Kieu
- Requirements: MOD-14, Q-09, IO-05, MOD-16, PKG-01, P1, P9

## Context

MOD-14 says that printable documents (invoices, purchase orders, delivery notes) are React templates rendered to PDF in the worker role (Q-09), and that each template declares the entity it prints and the permission needed. Nothing of it exists. Three things make it a design and not a task: a renderer must be chosen (a new runtime dependency, P9), the render must run in a worker thread that has no request, and a PDF holds the data of a record, so who may get it, in which tenant and for how long is a rule of security.

The nearest model is `@bieberkit/transfer` (IO-05): the work is asked in a request, runs in a job as the person who asked with their rights checked again, ends in a private file, and is given back through a signed link of a few minutes.

On 2026-12-18 the maintainer chose `@react-pdf/renderer`, with the Vietnamese and English fonts bundled and Chinese only when the project supplies a font.

## Options

| Option                                 | For                                                                                                           | Against                                                                                                        |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| A. `@react-pdf/renderer` in an adapter | React templates as MOD-14 says; pure JavaScript, about 2 MB; runs in a Q-09 thread; same shape as react-email | Its own layout subset (flexbox, no HTML or CSS); one maintainer; a font must be registered for each script     |
| B. Headless Chromium                   | Full HTML and CSS; any font on the host                                                                       | About 100 MB, a process to supervise, a browser in the supply chain, a sandbox to configure; not a Q-09 thread |
| C. PDFKit                              | Smaller; no React                                                                                             | Drawn by code, not by a template; MOD-14 asks for React templates                                              |
| D. Do nothing                          | No dependency                                                                                                 | MOD-14 stays open and every project writes its own, with the rights checks left out                            |

## Decision

Option A. A new contract package `@bieberkit/documents` holds what does not depend on the renderer: `defineDocument`, the contribution `documents` of a module, the table of renders, the routes, the job and the prune. The renderer is the subpath `@bieberkit/documents/react-pdf` (PKG-01: a driver lives in `src/adapters/<driver>/`), with `react` and `@react-pdf/renderer` as optional peer dependencies, as `@bieberkit/mail/react-email` does.

1. **A template is a file, not a function.** `defineDocument({ name, entity, permission, template: URL })`. The render runs on a Q-09 thread that loads the file; a function cannot cross to it, and the path is never chosen by a caller. The module of the template exports by default `(data, helpers) => ReactElement`. Node strips types but does not transform JSX, so a template is a `.ts` or `.js` module written with `createElement`, or a `.tsx` that the project's build compiled (the adapter picks `.js` when its own URL ends in `.js`, as the XLSX adapter does).
2. **The rules are those of IO-05.** A request names a document and a record; it needs the permission of the template and a right to read the record, in the tenant of the request. The job asks again as the person who asked, with the fields that they may read, so a right taken away while the job waited ends it (`DOCUMENT_FORBIDDEN`). A render is read only by its owner, in that tenant, and for anyone else it does not exist. The link is signed and lives 5 minutes. The PDF is private and is removed with its record after the retention (24 hours, a `global` setting). The audit log names who printed which document of which record, and holds no value.
3. **One route.** `POST /api/v1/documents/:name/:id`, not one route per entity: the list of documents of an entity is `GET /api/v1/documents/definitions`. The path `/api/v1/<entity>/:id/documents/:name` that the roadmap named is dropped (my call: one way to do it, P1, and the transfers have the same shape).
4. **Fonts.** Noto Sans (regular and bold) is bundled in the adapter. It covers Latin and Vietnamese. A project that prints Chinese passes its own font, to `createReactPdf({ fonts })` or in the `fonts` of `defineDocument`; no CJK font is bundled (about 10 MB). A text with a character that no registered font holds ends the render as `DOCUMENT_GLYPH_MISSING` and does not print empty boxes.
5. **The record is read by the get route of its entity.** The job calls the handler of `GET <entity>/:id` as the person who asked, so the masks, the rows and the tenant are those of the API and nothing is written twice; an entity that has no `api.get` cannot have a document (`DOCUMENT_DEF_INVALID`). The admin has a built-in Print button on the form screen, because the slots of the admin are a closed list (UI-35).
6. **Limits.** A render times out after 60 seconds, a person has at most 5 renders that are not done, and a PDF is at most 20 MB. A template that throws ends the render as `failed` with a code, and its stack goes to the log, never to the caller.

## Evidence

- `@react-pdf/renderer` 4.9.2 (the latest on 2026-12-18) declares `MIT AND OFL-1.1`, with one maintainer on the project (a bus-factor risk, named below); headless Chromium is about 100 MB plus its sandbox.
- The XLSX adapter already runs a task file in the Q-09 pool, with its URL picked by the extension of `import.meta.url` (`packages/transfer/src/adapters/xlsx/index.ts`), and the react-email adapter is the layout to copy (`packages/mail/src/adapters/react-email`).
- Spike of 2026-12-18, outside the repository (Node 24.22, react-pdf 4.9.2, Noto Sans Regular, 629 KB): a page of 50 lines of Vietnamese took 119 to 164 ms and gave a PDF of 7 to 11 KB; the process stood at 145 to 162 MB of resident memory. The text comes back from the PDF: the font is embedded as a subset with a `ToUnicode` map, and a text typed as combining marks (NFD) prints as the same characters as one typed as whole letters. A character that the font lacks does not fail in react-pdf: it prints the empty glyph, so `DOCUMENT_GLYPH_MISSING` needs our own check. A font family that nobody registered does fail (`Font family not registered`). react-pdf draws a line in several runs, so a test compares the characters of a page and not the order of its words.
- The font file comes from the package `@expo-google-fonts/noto-sans` (MIT, wraps the OFL font): a full TTF of each weight, where `@fontsource/noto-sans` splits Latin and Vietnamese in subsets that react-pdf cannot join in one family.

## Consequences

- Easier: a project prints a record with one declaration and one template; the rights, the tenant and the removal of files are not its work.
- Harder: a template is limited to what react-pdf lays out (no HTML, no CSS selectors), and a `.tsx` template needs a build step before it can load in a thread.
- Dependencies (P9): `@react-pdf/renderer` 4.x, reason: React templates to PDF in a Q-09 thread, maintainer: one (the name to be confirmed from the repository before acceptance), license: MIT. Noto Sans, reason: Vietnamese and Latin glyphs, maintainer: Google Fonts and the Noto project, license: SIL OFL 1.1, which allows bundling and needs its notice in `NOTICE`. `react` and `react-dom` are already peer dependencies of mail.
- Ruled out: rendering in the web role, a template given by a caller, and a CJK font in the package.

## Spec changes

- §4.1: add `documents/ @bieberkit/documents` beside `transfer`. §4.3: layer contracts.
- §10.5: MOD-14 points to the requirements. New §15.10 Documents: DOC-01 to DOC-08 (`docs/modules/documents.md`), with the route, the rights asked again, the 5-minute link and the removal after the retention.
- §9: the variable `DOCUMENTS_RETENTION_HOURS`, and the `global` setting `documents.retention-hours` that starts from it.
- Changelog line.

## Follow-ups

- The tests of the slice, shown to the maintainer before the code.
- A browser test of the button in the admin; a native reader of the Vietnamese and Chinese texts.
- A watch on the maintenance of `@react-pdf/renderer`; Option B stays the way out if it stops.
