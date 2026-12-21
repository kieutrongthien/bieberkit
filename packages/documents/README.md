<!--
  BieberKit

  @file        packages/documents/README.md
  @description The readme of @bieberkit/documents: how a module declares a printable document and what the renderer needs.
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

# @bieberkit/documents

Printable documents (invoices, purchase orders, delivery notes) are React templates that the worker renders to PDF. The file is made as the person who asked: the permission, the record and the tenant are checked again in the job, and the file is private, shared by a link of five minutes, and removed after a time. Every render is in the audit log, with the document and the record and never the values (MOD-14, ADR 0065, `docs/modules/documents.md`).

A module declares a document and the project wires nothing else:

```ts
import { defineDocument } from '@bieberkit/documents';

const invoice = defineDocument({
  name: 'sales.invoice',
  entity: 'sales.Invoice', // needs `api.get`: the record is read as a person reads it
  permission: 'sales.invoice.print',
  template: new URL('./invoice.template.ts', import.meta.url),
  label: { en: 'Invoice', vi: 'Hóa đơn' },
});

export default defineModule({ name: 'sales', documents: [invoice] });
```

The template is a module whose default export turns the record into an element. A thread of the worker loads it, so it is a `.ts`, `.js` or `.mjs` file: write the element with `createElement`, or build a `.tsx` first.

```ts
import { createElement as h } from 'react';
import { Document, Page, Text } from '@react-pdf/renderer';

export default (data: Record<string, unknown>, { fontFamily }: { fontFamily: string }) =>
  h(Document, null, h(Page, { style: { fontFamily } }, h(Text, null, String(data['number']))));
```

## Renderer

`@bieberkit/documents/react-pdf` renders with `@react-pdf/renderer` on a thread of the worker pool. `react` and `@react-pdf/renderer` are peer dependencies that the application installs; without them the answer is `DOCUMENT_RENDERER_MISSING`. Noto Sans (SIL OFL 1.1) is bundled, so English and Vietnamese print with no setup. Chinese needs a font of the project, given in `defineDocument({ fonts })` or `createReactPdf({ fonts })`. A text that no font covers fails with `DOCUMENT_GLYPH_MISSING` instead of printing empty boxes.

## Ask for a PDF

`POST /api/v1/documents/:name/:id` answers `202` with a render, `GET /api/v1/documents/renders/:id` tells its state and, when it is done, gives the link. `GET /api/v1/documents/definitions` lists the documents that the caller may print. The admin shows a Print button on the screen of a record. A person has at most five renders waiting, and `documents.retention-hours` (`DOCUMENTS_RETENTION_HOURS`, 24 by default) says how long a file is kept.

`@bieberkit/documents/testing` has `pdfText` and `charactersOf`, which read the text of a PDF so that a test can compare it with what a template should print.

Imports point downward only, and `pnpm check:layers` enforces it (PKG-01).
