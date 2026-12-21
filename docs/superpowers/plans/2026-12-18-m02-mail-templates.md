<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-18-m02-mail-templates.md
  @description Implementation plan of slice S2 of M2.4: mail templates as React Email components in en, vi and zh, and the account mails that use them (M-02).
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

# Mail templates implementation plan

- Status: Done on 2026-12-18

> **For agentic workers:** Use `superpowers:executing-plans` inline. All workers share the current checkout; do not make worktrees. Stage files by name.

**Goal:** A mail is a React Email component with `en`, `vi` and `zh` texts, rendered to a subject, HTML and a text part; the five account mails use templates (M-02).

**Architecture:** `@bieberkit/mail/react-email` (the libraries stay in `src/adapters/react-email/`, PKG-01) gives `defineMailTemplate`, `createMailTemplates` and the layout components. Block HTML arrives as a prop from the serializer of `@bieberkit/content`. `@bieberkit/server` holds the account templates and `authMessages` renders them in the default locale of the project.

**Tech stack:** React 19.3.1, `@react-email/render` 2.3.2 and the `@react-email/*` components, Vitest. Elements are made with `createElement`, as `@bieberkit/content` does, so no JSX build step is added.

**Spec:** `docs/adr/0060-mail-templates.md` (Proposed). Requirement text: `pnpm spec M-02`.

## Global constraints

- Mail never reads a request, the database or the network while it renders: a template is a pure function of its props.
- The subject has no line break after rendering (M-03); `mail.prepare` still refuses one.
- A locale that a template lacks falls back to `en` and is reported; a template without `en` is refused when it is defined.
- A new file has the header of spec section 23. Erasable TypeScript only, `.ts` import extensions.

## Tasks

### Task 1: Dependencies

- [ ] `@bieberkit/mail`: optional peers and dev dependencies `react`, `react-dom`, `@react-email/render`, and the component packages named in the ADR; `@bieberkit/server`: the same as dependencies. `pnpm install` only; never lower `minimumReleaseAge`.
- [ ] Commit `chore(mail): add React Email for templates (ADR 0060)`.

### Task 2: The template registry

**Files:** `packages/mail/src/adapters/react-email/{index,template,layout}.ts`, `template.test.ts`; `packages/mail/package.json` (the subpath), `packages/mail/tsdown.config.ts`.

- [ ] Tests first: `M-02 a template renders in en, vi and zh with the subject and the text part of each`; `M-02 a locale that a template lacks falls back to en and is reported once`; `M-02 a template without en is refused when it is defined`; `M-02 a locale such as vi-VN uses vi`; `M-02 the subject has no line break even when a prop has one`; `M-02 the html holds the props escaped, and block html only through BlockHtml`; `M-03 mail.prepare still refuses a subject with a line break`.
- [ ] Implement, run `pnpm test packages/mail`, build, `pnpm api:update`, changeset, commit `feat(mail): mail templates as React Email components`.

### Task 3: The account mails

**Files:** `packages/server/src/mail-templates/*.ts`, `packages/server/src/auth-mail.ts`, `auth-mail.test.ts`, `packages/server/src/services.ts`.

- [ ] Tests first: each of the five mails renders in en, vi and zh and names its link; `authMessages` uses the default locale of the project; a block document goes through `content.html` and a `<script>` block is refused; the mails still leave through the outbox inside a transaction.
- [ ] Implement, run `pnpm test packages/server`, changeset, commit `feat(server): send the account mails from templates`.

### Task 4: Docs, spec, roadmap and the gate

- [ ] `docs/spec/SPEC.md` M-02, `docs/modules/mail.md` (Templates), `docs/modules/admin-account.md` (remove "stay in English"), `docs/ROADMAP.md` line 422 with Evidence, this plan to `Done`.
- [ ] `pnpm gate`, `pnpm check:api`; commit `docs(roadmap): tick mail templates and record their evidence`.
