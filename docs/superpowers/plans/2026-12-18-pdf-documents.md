<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-18-pdf-documents.md
  @description Implementation plan of slice S7 of M2.4: printable documents rendered to PDF in the worker (MOD-14, DOC-01 to DOC-08).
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

# PDF documents implementation plan

- Status: Done on 2026-12-18

> **For agentic workers:** Use `superpowers:executing-plans` inline. All workers share the current checkout; do not make worktrees. Stage files by name. This is a maintainer-designed slice ([D]): stop after the tests of Task 1 and wait.

**Goal:** A module declares a printable document; a person with the permission gets a PDF of a record, rendered on a Q-09 thread as them, private, with a signed link (MOD-14).

**Architecture:** ADR 0065 and `docs/modules/documents.md`. Package `@bieberkit/documents` (contracts layer) with the renderer in the subpath `@bieberkit/documents/react-pdf`. The shape follows `@bieberkit/transfer`: a state row, a job on `reports`, owner-only routes, an hourly prune.

**Tech stack:** MikroORM, Q-09 `WorkerPool`, `@react-pdf/renderer` 4.x and `react` as optional peers, Noto Sans (OFL), Vitest. One new dependency (ADR 0065, P9).

**Spec:** `docs/adr/0065-pdf-documents.md` (Proposed), `docs/modules/documents.md`.

## Global constraints

- Layer contracts: imports point down only; React and react-pdf only in `src/adapters/react-pdf/` (PKG-01).
- Nothing external inside a transaction (MOD-16): the job is queued after the commit through the outbox.
- `process.env` only in `packages/core/src/config/`; throw `BkError` subclasses with a stable code (MOD-17).
- Every file has the header; tests are named `it('DOC-0N ...')` and `it('MOD-14 ...')`.

## Review focus

- A record of another tenant, and one that the caller may not read: 404, never a hint that it exists.
- A permission taken away while the job waits: `DOCUMENT_FORBIDDEN`, no file.
- The event loop stays responsive during a render, and a template error leaks no stack.
- Names with Vietnamese diacritics (NFC and NFD) print as the same text.
- The link of a render given to a caller who no longer reaches the record.

## Tasks

### Task 1: The tests (stop here)

- [x] `packages/documents/src/define.test.ts`: DOC-01 (name, entity, permission, label, template).
- [x] `packages/testing/src/documents.dialects.test.ts` (where the other tests of the app live): DOC-01 boot, DOC-02 to DOC-04, DOC-06 to DOC-08 with `createTestApp` on three dialects, with a recording renderer.
- [x] `packages/documents/src/adapters/react-pdf/render.test.ts`: DOC-05 (worker thread, Vietnamese characters, NFD, missing glyph, project font, template error, timeout); the extractor is `src/testing/pdf-text.ts`.
- [x] Run them: they fail because the package does not exist. Shown to the maintainer.

### Task 2: The package and the adapter

- [x] Package from `bieberkit-new-package` (copy of `packages/transfer`), `PACKAGE_LAYERS`, `README.md` table.
- [x] `defineDocument`, `ModuleContributions.documents`, `bk_document_renders`, `createDocuments`, the job `documents.render`, the prune.
- [x] `src/adapters/react-pdf/` with `createReactPdf`, `render-task.ts` (own tsdown entry), the bundled font and its notice.

### Task 3: Routes and wiring

- [x] The four routes, the setting `documents.retention-hours`, `boot.ts` (`contributed<DocumentDef>(modules, 'documents')`), `packages/testing/src/app.ts`.

### Task 4: Admin

- [x] A built-in Print button on the form screen (the slots are a closed list, UI-35) and the helpers in `admin-core`, messages en/vi/zh.

### Task 5: Close

- [x] Spec §4.1, §9, §10.5, §15.10 and the changelog; ROADMAP item ticked with evidence; changeset; `pnpm gate`; `pnpm check:api`.
