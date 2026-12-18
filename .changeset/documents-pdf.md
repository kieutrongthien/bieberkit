---
'@bieberkit/documents': minor
'@bieberkit/core': minor
'@bieberkit/server': minor
'@bieberkit/testing': minor
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
---

<!--
  BieberKit

  @file        .changeset/documents-pdf.md
  @description Records the new documents package, its wiring in the server and the admin, and the variable DOCUMENTS_RETENTION_HOURS.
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

`@bieberkit/documents` renders printable documents to PDF in the worker as the person who asked (MOD-14, DOC-01 to DOC-08, ADR 0065): `defineDocument` with the entity, the permission and a template file; `POST /api/v1/documents/:name/:id` makes a render, a job on the queue `reports` asks the permission and the record again, and the PDF is private, given by a link of 5 minutes and removed after `documents.retention-hours`. `@bieberkit/documents/react-pdf` renders with `@react-pdf/renderer` on a thread of the worker pool and bundles Noto Sans for English and Vietnamese; Chinese needs a font of the project. A module contributes `documents`; the server registers the jobs `documents.render` and `documents.prune` and a migration makes the table `bk_document_renders`. A project that declares no document registers no job. Core reads `DOCUMENTS_RETENTION_HOURS` (1 to 168, 24 by default). The admin has a Print button on the form screen of an entity with a document, and `@bieberkit/testing` takes `documents: { renderer }` in `createTestApp`.
