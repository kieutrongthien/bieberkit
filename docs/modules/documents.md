<!--
  BieberKit

  @file        docs/modules/documents.md
  @description Module spec of @bieberkit/documents: printable documents declared by a module, rendered to PDF in the worker as the person who asked, and given back by a signed link (MOD-14, DOC-01 to DOC-08).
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

# Documents

- Package: `@bieberkit/documents`
- Layer: contracts
- Spec sections: 10.5 (MOD-14), 9 IO-05 (the model), Q-09 (the worker pool), ADR 0065
- Status: Built (DOC-01 to DOC-08), ADR 0065 (Proposed). Tests pass on SQLite, PostgreSQL and MySQL; the admin has a Print button and is not tested in a browser.

## Purpose

A module declares a printable document (invoice, purchase order, delivery note): the record it prints, the permission it needs and a React template. A person asks for it from a record; a job renders it to PDF on a Q-09 thread as that person, keeps the file private and gives back a signed link. The package does not design documents, print many records in one file, sign them or write PDF/A.

## Public API

```ts
defineDocument(def: DocumentDef): DocumentDef
interface DocumentDef {
  name: string // '<module>.<what>', such as 'sales.invoice'
  entity: string // the entity it prints, such as 'sales.Invoice'; it needs `api.get`, because the record is read by its get route
  permission: string // what a person needs to print it
  template: URL // a module whose default export is (data, helpers) => ReactElement
  label: Readonly<Record<string, string>> // 'en' is needed
  fonts?: readonly DocumentFont[] // `{ family, src: URL, weight? }`, besides the bundled Noto Sans; Chinese needs one
}
createDocuments(options: DocumentsOptions): Documents // jobs, schedules, subscribe, routes
// ModuleContributions: documents?: readonly DocumentDef[]
```

`@bieberkit/documents/react-pdf`: `createReactPdf({ pool, logger?, fonts?, timeoutMs? })` returns the `DocumentRenderer` that the package takes: `render({ document, template, data, language }): Promise<Uint8Array>`, run in the `WorkerPool` that it is given. It bundles Noto Sans regular and bold under the family `Noto Sans`; a project font is `{ family, src: URL, weight }`. `pruneRenders({ db, storage, now? })` removes what has passed its time. A render that fails throws a `BkError` with `DOCUMENT_RENDER_FAILED` or `DOCUMENT_GLYPH_MISSING`; the detail goes to the logger. `peerDependencies` (optional): `react`, `@react-pdf/renderer`.

## HTTP

| Route                                  | Who                                  | Answer                                                                                                                          |
| -------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/documents/definitions`    | signed in                            | the documents the caller holds the permission of, by entity; `[]` when the project declares none, and then it is the only route |
| `POST /api/v1/documents/:name/:id`     | the permission of the document       | 202 `{ data: { id } }`; 404 for a record that the caller does not reach                                                         |
| `GET /api/v1/documents/renders/:id`    | the owner of the render, same tenant | `{ state, file?: { url, name } }`; 404 for anyone else                                                                          |
| `DELETE /api/v1/documents/renders/:id` | the owner                            | removes the record and its file                                                                                                 |

## Behavior

- **DOC-01** A document is declared with `defineDocument` and contributed as `documents` by a module. A name is `<module>.<what>`, a label has at least English, and a template is a `file:` URL of a `.ts`, `.js` or `.mjs` module (a `.tsx` is refused: a thread cannot load it). A name declared twice or an entity that no module declares stops the boot with `DOCUMENT_DEF_INVALID`. The permission of a document is added to the permissions of the app, so that the roles can hold it.
- **DOC-02** A request needs the permission of the document and a right to read the record, in the tenant of the request. A record that the caller does not reach does not exist for them (404, as in an entity route). A caller without the permission gets 403.
- **DOC-03** A render is a row of `bk_document_renders` (owner, tenant, document, record id, language, state, error code, file, expiry). It is made in the transaction of the request, and the job is queued after the commit through the outbox (MOD-16, never inside it).
- **DOC-04** The job runs on the queue `reports` as the person who asked: their account must still be open, and the permission, the record and the fields are asked again, so a right taken away while it waited ends it as `DOCUMENT_FORBIDDEN` (IO-05). The record is read with only the fields that they may read.
- **DOC-05** The PDF is rendered on a Q-09 thread, never on the event loop of the web or the worker role. It times out after 60 seconds; a template that throws, or a text with a character that no registered font holds, ends the render as `failed` with a stable code (`DOCUMENT_RENDER_FAILED`, `DOCUMENT_GLYPH_MISSING`). The stack goes to the log and never to the caller.
- **DOC-06** The file is `documents/<id>.pdf`, private, in the folder of the tenant. A render is read only by its owner in that tenant. The link is signed, lives 5 minutes, and is given only while the owner still holds the permission and reaches the record. A person has at most 5 renders that are not done; a PDF is at most 20 MB.
- **DOC-07** A render and its file are removed after `documents.retention-hours` (default 24, a `global` setting of the group `documents`, SET-05), by an hourly job. The file is removed first.
- **DOC-08** The audit log says who printed which document of which record, in which tenant, and holds no value of the record.

## Tables

`bkDocumentRender` (`bk_document_renders`, an `EntitySchema` that the plugin migration of `@bieberkit/documents` makes, tenant, no soft delete): `id`, `tenant`, `userId`, `principal` (as `transfers` keeps it), `document`, `recordId`, `language`, `state` (`rendering`, `done`, `failed`), `errorCode`, `filePath`, `createdAt`, `finishedAt`, `expiresAt`.

## Errors

| Code                        | Status | Fix                                                                                      |
| --------------------------- | ------ | ---------------------------------------------------------------------------------------- |
| `DOCUMENT_DEF_INVALID`      | 500    | Name it like sales.invoice, with an entity that has `api.get`, and give an English label |
| `DOCUMENT_NOT_FOUND`        | 404    | Check the id of the render; or the record is gone or out of reach                        |
| `DOCUMENT_RENDERER_MISSING` | 500    | Install `@react-pdf/renderer` and `react` and give `createReactPdf` to the server        |
| `DOCUMENT_UNKNOWN`          | 404    | Ask for a document that `GET /api/v1/documents/definitions` lists                        |
| `DOCUMENT_FORBIDDEN`        | 403    | The caller needs the permission of the document                                          |
| `DOCUMENT_TOO_MANY`         | 429    | Wait for a render to end or cancel one                                                   |
| `DOCUMENT_RENDER_FAILED`    | 500    | Read the log of the job for the template error                                           |
| `DOCUMENT_GLYPH_MISSING`    | 422    | Register a font that holds the characters, `createReactPdf({ fonts })`                   |
| `DOCUMENT_FILE_TOO_LARGE`   | 422    | Print less on one document                                                               |

## Configuration

`documents.retention-hours` (a `global` setting; default 24, from `DOCUMENTS_RETENTION_HOURS` read in `packages/core/src/config/`, bounds 1 to 168). Nothing else is read from the environment.

## Screens (`@bieberkit/admin-antd`)

The form screen of an entity has a Print button (`PrintButton`) in its header: one button for a single document, a menu for several, none when the caller may print nothing. It asks for the render, waits for its state (`usePrintRun`) and opens the file. The slots of the admin are a closed list (UI-35), so this is built in and not a new slot. Messages in en, vi and zh (`document.*`).

## Tests

By requirement ID, in `packages/documents/src/**/*.test.ts`, the table on the three dialects (`describeDialects`, `createTestApp`): DOC-01 definitions refused; DOC-02 403 and 404, another tenant; DOC-03 the row and the event after the commit; DOC-04 a permission taken away while queued; DOC-05 the thread is not the main one, the loop answers during a render, the Vietnamese golden text, the missing glyph; DOC-06 private file, signed link of 5 minutes, another user gets 404, the limit of 5; DOC-07 the prune; DOC-08 the audit row with no value.

## Slices

1. This spec, ADR 0065. 2. The tests (the maintainer reads them). 3. The package, the adapter and the job. 4. The routes and the boot wiring. 5. The Print button. 6. The spec, the roadmap and the changeset.

## Open questions

- Whether the check of a missing glyph is worth its cost (it reads the cmap of each font), or the limit is only documented.
- A document of many records (one PDF of a list) is out of this slice.
