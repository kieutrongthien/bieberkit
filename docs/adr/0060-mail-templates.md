<!--
  BieberKit

  @file        docs/adr/0060-mail-templates.md
  @description Decision record: mail templates as React Email components with en, vi and zh, and the dependencies that they add (M-02).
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

# 0060. Mail templates as React Email components

- Status: Accepted
- Date: 2026-12-18
- Deciders: Bieber Kieu
- Requirements: M-02, CNT-05, M-03, P9, PKG-01

## Context

M-02 says that mail templates are React Email components with `vi`, `en` and `zh` variants, and that block content renders into mail through the HTML serializer of `@bieberkit/content` (CNT-05). Today the account mails of `authMessages` (`packages/server/src/auth-mail.ts`) are English plain text. ADR 0018 accepted `nodemailer` only. React Email needs React on the server, which no server package has today (React is in the admin and in `content`, behind a subpath). P9 asks for an ADR line for each new runtime dependency, and PKG-01 keeps a driver library inside `src/adapters/<driver>/` of a contract package. `@bieberkit/mail` is a contract package and may not import `@bieberkit/content` (a product package), so block HTML reaches a template as a string.

## Options

| Option                                  | For                                                                                                                                            | Against                                                                                                                                                                                                                    |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. React Email, as a subpath of `mail`  | Follows M-02 as written. `@react-email/render` makes the HTML and the text part. Authors of templates use React, as in the admin and the site. | Adds React, `react-dom` and `@react-email/render` (which depends on `prettier` and `html-to-text`) to a project that sends templated mail. The layout components are our own, because the React Email ones are deprecated. |
| B. Plain functions that return strings  | No dependency. Smallest.                                                                                                                       | Departs from M-02. Every template writes its own table layout by hand.                                                                                                                                                     |
| C. A template engine (MJML, Handlebars) | Mature, small runtime                                                                                                                          | A second way to draw, not React, not in M-02. One more language to learn (P1).                                                                                                                                             |

## Decision

Option A. `@bieberkit/mail/react-email` is a new subpath, with the libraries only in `src/adapters/react-email/` (PKG-01). It gives `defineMailTemplate({ name, messages, subject, component })` and `createMailTemplates({ templates, fallback, onFallback })`, whose `render(name, props, { locale })` answers `{ subject, html, text, locale }` to put in a `Message`. A locale that a template lacks falls back to `en` and is reported through `onFallback`. Block HTML is a prop (`<BlockHtml html={...} />`), written by the caller with `content.html(...)`, so `mail` imports nothing from `content`. React, `react-dom` and `@react-email/render` are optional peer dependencies of `@bieberkit/mail`: a project that does not use the subpath installs none of them. `@bieberkit/server` carries the account templates, so it depends on them.

The language of a mail is the one that the caller names, and else the default locale of the project. A locale in the profile of a person does not exist today (the user table has none, and the admin keeps the language of a person in the browser), so reading it is a follow-up that changes the authentication tables, which the maintainer designs.

| Package               | Version                     | License | Maintainer | Reason                                               |
| --------------------- | --------------------------- | ------- | ---------- | ---------------------------------------------------- |
| `@react-email/render` | 2.3.2                       | MIT     | Resend     | Renders a component to mail HTML and a text part.    |
| `react`, `react-dom`  | 19.3.1 (as the repo has it) | MIT     | Meta       | What the component runs on, and what `render` needs. |

The layout components of React Email are not used. The packages `@react-email/html`, `body`, `button` and the others are deprecated on npm ("Package no longer supported"), `@react-email/components` is built from them, and the maintained package `react-email` brings the dev server of the tool (socket.io, esbuild, Tailwind, a code highlighter and others) that a mail server does not need. The adapter draws its own few components with `createElement` (`MailLayout`, `MailHeading`, `MailText`, `MailButton`, `BlockHtml`): table layout, inline styles, no more than the mails need. `@react-email/render` is the one piece that is maintained and that mail clients depend on: it renders the HTML and the text part. It depends on `prettier` and `html-to-text`.

## Evidence

Versions and licenses read from the npm registry on 2026-12-18. Unpacked size of what a project that sends templated mail adds on the server (`du --apparent-size`, 2026-12-18): `@react-email/render` 202 KB, `html-to-text` 177 KB, `prettier` 11 MB, `react-dom` 7.7 MB, `react` 175 KB. The subpath itself builds to 9.7 KB (`dist/react-email.js`). The tests are `packages/mail/src/adapters/react-email/template.test.ts` and the M-02 cases of `packages/server/src/auth-mail.test.ts`.

## Consequences

Easier: one way to write a mail, in three languages, tested as a component. Harder: a project that sends templated mail installs React and `prettier` on the server. A template that reads a request, the database or the network is wrong: a template is a pure function of its props (SEC-04 does not change). Ruled out: user-written templates stored in the database.

## Spec changes

- Section 15.4, M-02: add that templates are rendered by `@bieberkit/mail/react-email`, that a missing locale falls back to `en` and is reported, and that block content is given as the HTML of the serializer.

## Follow-ups

- The language of a person (a field in the profile, and the choice on "My account"), which changes the authentication tables.
- Previews of templates in the admin.
