<!--
  BieberKit

  @file        docs/modules/transfer.md
  @description Module spec of import and export: the declaration of a kind of data, the API, the jobs, the files, the checks and the screens (IO-01 to IO-06).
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

# Import and export

- Package: `@bieberkit/transfer`
- Layer: contracts
- Spec sections: IO-01 to IO-04 (and IO-05, IO-06, which this adds), PERF-05, Q-09, Q-10, API-17
- Status: **Approved by the maintainer on 2026-11-28.** Decision: ADR 0045

## Purpose

Rows of any kind of data leave as CSV or XLSX, and come in from one, with the rules of the API. Not in it: scheduled exports, imports from another system by its API, files of more than one sheet, PDF.

## Public API

```ts
interface TransferColumn {
  readonly key: string;                    // stable: the header of a template is its label
  readonly label: Readonly<Record<string, string>>;
  readonly kind: 'text' | 'integer' | 'decimal' | 'boolean' | 'date' | 'dateTime' | 'choice';
  readonly values?: readonly string[];     // of a choice
  readonly requiredOnImport?: boolean;
  readonly readOnly?: boolean;             // exported, never imported
}

interface TransferDef {
  readonly name: string;                   // '<module>.<what>', such as 'users.people'
  readonly label: Readonly<Record<string, string>>;
  readonly columns: readonly TransferColumn[];
  readonly export?: {
    readonly permission: string;
    read(input: { filters; sort?; ids?; cursor? }, context): Promise<{ rows: Row[]; nextCursor?: string }>;
  };
  readonly import?: {
    readonly permission: string;
    readonly key?: string;                 // the column that matches a record (IO-03)
    /** What is wrong with the row, without writing. */
    check(row: Row, context: ImportContext): Promise<Problem[]>;
    /** Writes one row inside its own transaction. */
    write(row: Row, context: ImportContext): Promise<'created' | 'updated' | 'skipped'>;
  };
}

defineTransfer(def: TransferDef): TransferDef
// a module: defineModule({ transfers: [...] })
// an entity: defineEntity({ ..., importKey: 'code' })   // one field with `unique`
```

`ImportContext` holds the principal, the tenant, the policy (`skip`, `overwrite`, `fail`), whether this is the dry run, and the services. For an entity, `check` is the write of the row in a transaction that is rolled back, so the dry run refuses exactly what the run would.

Subpaths: `@bieberkit/transfer` (declarations, CSV, engine, routes, jobs, tables), `@bieberkit/transfer/xlsx` (the adapter; the only place that imports the spreadsheet libraries).

## HTTP

Every route needs a signed-in principal. The permission of the transfer is asked in the handler (`ctx.can`). A transfer is read and changed only by the person and the tenant that made it; for anyone else it does not exist (404).

| Route                                                      | Does                                                                                                                                                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/transfers/definitions`                        | What the caller may export or import, with the columns that they may read or write                                                                                                                |
| `GET /api/v1/transfers/definitions/:name/template?format=` | An empty file with the headers                                                                                                                                                                    |
| `POST /api/v1/transfers/exports`                           | `{ definition, format, query?, ids?, language? }` → 202 `{ data: { id } }`. `query` is the query of the list (its filters, search and sort); one that the list refuses the caller is refused here |
| `POST /api/v1/transfers/imports`                           | `{ definition, filename, size }` → 201 `{ id, upload }`, a signed upload (S-01)                                                                                                                   |
| `POST /api/v1/transfers/imports/:id/uploaded`              | Checks the file and answers its headers, 20 sample rows and a suggested mapping                                                                                                                   |
| `POST /api/v1/transfers/imports/:id/check`                 | `{ mapping, policy }` → 202; the dry run of every row                                                                                                                                             |
| `POST /api/v1/transfers/imports/:id/run`                   | → 202; only after a dry run of the same file, mapping and policy, with at least one row that passed                                                                                               |
| `GET /api/v1/transfers/:id`                                | State, counts, the first 50 problems, signed links to the result or the file of failed rows                                                                                                       |
| `GET /api/v1/transfers`                                    | The transfers of the caller, newest first, paged                                                                                                                                                  |
| `DELETE /api/v1/transfers/:id`                             | Cancels one that waits or runs, and removes its files                                                                                                                                             |

States: `uploading`, `uploaded`, `checking`, `checked`, `running`, `exporting`, `done`, `failed`, `cancelled`.

## Behavior

1. **IO-01** An export writes every row that the filters match, or the `ids`, with the columns that the caller may read. A masked field is not a column. Above `TRANSFER_MAX_ROWS` it fails and says to narrow the filters.
2. **IO-04** A text cell that starts with `=`, `+`, `-`, `@`, a tab or a carriage return starts with `'`, in CSV and XLSX. A value with the shape of money is escaped too, unless its amount is a number. CSV is UTF-8 with a byte order mark. XLSX has one sheet and no formula; a number, a switch and a date are cells of their kind where the spreadsheet keeps them whole (15 digits, from 1900-03-01), and text where it does not. Times are in UTC. A value longer than 32,767 characters ends an XLSX export with `TRANSFER_CELL_TOO_LONG`: it is never cut.
3. A CSV that comes in is UTF-8, with or without the mark, divided by commas or semicolons (read from the header). Another encoding is refused with how to save the file.
4. **IO-02** A run works on the rows that passed. Each row has its own transaction, which also keeps how far the import came, so a job that is delivered again continues and creates nothing twice (Q-01).
5. The failed rows come back as a file of the format that was sent: the cells as they were, plus a column of why.
6. **IO-03, API-17** With a key, a row whose key exists is skipped, overwritten or failed, as chosen. Two rows of one file with the same key fail the second. Overwrite changes only the mapped columns, with the version of the record as it is read (API-13).
7. **IO-05** Both jobs run on the queue `reports` as the principal that asked, in their tenant (Q-10); the permission, the rows and the fields are asked again, so a right that was taken away while the job waited is honored. One right that is missing ends the transfer. So does an account that was disabled or deleted, whose roles stay.
8. **IO-05** The audit log gets `transfer.export` (kind, format, the names of the filters and never their values, rows) when the file is made and again when a link to it is given, and `transfer.import` at the end of a run (kind, policy, created, updated, skipped, failed). Each row that is written also leaves the audit of its write path. No audit entry holds the values of rows.
9. **IO-05** Files are private, under the tenant, with a random name. A job `transfer.prune` removes files and rows older than `TRANSFER_RETENTION_HOURS`. A link to a file lives 5 minutes. It is given only while the caller may still export the kind of data, read every column of the file, and reach every row or the same rows as when it was made. A caller with a key gets only a file that a key with no more permissions made.
10. **Safety** Size at most `TRANSFER_MAX_FILE_MB`, rows at most `TRANSFER_MAX_ROWS`, 200 columns, a cell at most 32,767 characters. An XLSX is a zip of at most 1,000 parts that unpack to at most 10 times the limit of the file, counted from its directory first; a part that is not as long as the directory says, or whose checksum is wrong, refuses the file. What was checked is packed again, and only that is parsed. Writing and reading run on a thread of the pool with its own memory of 512 MB (Q-09); a file that asks for more ends the thread and is refused. A switch of a file of LibreOffice is the number 1 or 0, so an import takes both.
11. A column of an import that is not mapped is not written. A header that maps to no column is listed and ignored.
12. **IO-06** `users.people` imports name, email, roles and groups. It has no column of a password. A new person is made without one and invited. Roles follow the rule of the role screens: nobody gives more than they have. Invitations of an import leave at `USERS_IMPORT_INVITES_PER_MINUTE`; the limit for one address of AUTH-06 stays.

## Tables

`bk_transfers` (id, tenant, user, kind, definition, format, state, files, mapping, policy, filters, counts, checkpoint, expiry) and `bk_transfer_problems` (transfer, row, column, code, message). Steps of the package, phase `expand`, on SQLite, PostgreSQL and MySQL.

## Errors

| Code                                                 | Status                                      | Fix                                                                                        |
| ---------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `TRANSFER_UNKNOWN`                                   | 404                                         | Ask `/transfers/definitions` for what you may use                                          |
| `TRANSFER_FORBIDDEN`                                 | the state of a transfer that failed         | A right that the transfer needs was taken away while it waited; ask again once you hold it |
| `TRANSFER_NOT_FOUND`                                 | 404                                         | Check the id; a transfer is only its owner's                                               |
| `TRANSFER_STATE`                                     | 409                                         | Wait for the step before, or start again                                                   |
| `TRANSFER_FILE_TOO_LARGE` / `TRANSFER_TOO_MANY_ROWS` | 413                                         | Split the file, or narrow the filters                                                      |
| `TRANSFER_FILE_UNREADABLE`                           | 422                                         | Save as CSV UTF-8 or XLSX                                                                  |
| `TRANSFER_CELL_TOO_LONG`                             | 422, or the state of a transfer that failed | Export as CSV, which keeps the whole value                                                 |
| `TRANSFER_MAPPING_INVALID`                           | 422                                         | Map every column that is required, each once                                               |
| `TRANSFER_XLSX_UNAVAILABLE`                          | 501                                         | Install the XLSX reader that the message names, or send CSV                                |
| `DATA_ENTITY_IMPORT_KEY`                             | at boot                                     | `importKey` names one field with `unique`                                                  |

## Configuration

| Variable                          | Default |
| --------------------------------- | ------- |
| `TRANSFER_MAX_FILE_MB`            | 10      |
| `TRANSFER_MAX_ROWS`               | 50000   |
| `TRANSFER_RETENTION_HOURS`        | 24      |
| `USERS_IMPORT_INVITES_PER_MINUTE` | 30      |

## Screens (`@bieberkit/admin-antd`)

- `ExportButton` opens a box: the rows (the chosen ones when there are some, at most 1,000, or all that match the filters) and the format (Excel, which is chosen at first, or CSV). It sends the language of the admin, which the headers and the name of the sheet follow, in English where the data has no word. It asks for the state after 0.7 s and then less often, at most every 5 s, saves the file as soon as it is there, and offers it again by a new link. After 30 s it says that this takes longer than usual. A failure shows what the person can do, by its code, with a way back. Closing the box while it waits cancels the transfer. The CSV of the browser is gone.
- `ImportWizard` in a drawer: 1 file (drop zone, template), 2 columns (suggested mapping, what to do with a record that exists), 3 result of the dry run (how many pass and fail, the first problems, the file of failed rows), 4 the run with its progress and the answer. A person may close it and open it again: the state is the server's.
- The generic list and `users` get both buttons; the import button shows only to who may import.

## Tests

| What                                                                                                                                                                                                                                                                                                                                                                                                                                                | Proof                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| CSV read and write, formulas, encodings, semicolons                                                                                                                                                                                                                                                                                                                                                                                                 | unit tests of the codec                            |
| XLSX read and write, files of Excel and LibreOffice, a zip that unpacks too large                                                                                                                                                                                                                                                                                                                                                                   | tests of the adapter with fixture files            |
| Each state and error; a job delivered twice creates nothing twice                                                                                                                                                                                                                                                                                                                                                                                   | engine tests on SQLite, PostgreSQL and MySQL       |
| **Security** (written first): another person and another tenant get 404 on every route and see no file; a permission that is taken away while a job waits stops it; a masked field is in no export and writable by no import; a row outside the row scope is neither exported nor overwritten; an import cannot give a role above the caller; a column of a password is not accepted; links expire; no value of a row is in a log or an audit entry | `transfer` and `users` tests on the three dialects |
| The routes of the plugins stay in the tenant guard                                                                                                                                                                                                                                                                                                                                                                                                  | `tools/tenant-isolation.test.ts`                   |
| The wizard and the export, axe in light, dark and 360 px                                                                                                                                                                                                                                                                                                                                                                                            | e2e                                                |

## Slices

1. The package: CSV, declarations, tables, export job, routes, audit, entities and `users.people` export; the job of a bulk call wired into the server.
2. XLSX: write; read with its limits, measured.
3. Export in the admin, on Users and the generic list. **Review.**
4. Import engine: `importKey`, dry run, run, failed rows.
5. The import wizard, on the generic list. **Review.**
6. Import of people, with the invitations at their rate.

## Open questions

None. The XLSX reader is an optional peer of the project (ADR 0045).
