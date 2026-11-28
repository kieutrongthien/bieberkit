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
- Status: **Approved by the maintainer on 2026-11-28.** Decision: ADR 0045. The details of the import (slices 4 to 6) and their security tests were shown to the maintainer on 2026-11-29, who answered with the go-ahead to build them.

## Purpose

Rows of any kind of data leave as CSV or XLSX, and come in from one, with the rules of the API. Not in it: scheduled exports, imports from another system by its API, files of more than one sheet, PDF.

## Public API

```ts
interface TransferColumn {
  readonly key: string;                    // stable: the header of a template is its label
  readonly label: Readonly<Record<string, string>>;
  readonly kind: 'text' | 'integer' | 'decimal' | 'boolean' | 'date' | 'dateTime' | 'choice';
  readonly values?: readonly string[];     // of a choice
}

interface TransferDef {
  readonly name: string;                   // '<module>.<what>', such as 'users.people'
  readonly label: Readonly<Record<string, string>>;
  readonly columns: readonly TransferColumn[];   // of an export
  readonly export?: {
    readonly permission: string;
    read(input: { query; ids?; cursor?; limit }, context): Promise<{ rows: Row[]; nextCursor?: string }>;
  };
  readonly import?: {
    readonly permission: string;
    readonly columns: readonly (TransferColumn & { readonly required?: boolean })[];
    readonly key?: string;                 // the column that matches a record (IO-03)
    /** The value of the key of a row as records are compared, so that two rows of one file with the same one are seen. */
    keyOf?(row: Row): string | undefined;
    /** The policies that the caller may import with, none when they may not. Without it, all of them for who holds `permission`. */
    policies?(context): Promise<readonly ('skip' | 'overwrite' | 'fail')[]>;
    /** The columns that the caller may write. Without it, every column. */
    writable?(context): Promise<ReadonlySet<string> | undefined>;
    /** Writes one row inside one transaction, and calls `within` last in it with what was done. */
    write(row: Row, context: ImportContext, within: (em, outcome) => Promise<void>): Promise<'created' | 'updated' | 'skipped'>;
  };
}

defineTransfer(def: TransferDef): TransferDef
// a module: defineModule({ transfers: [...] })
// an entity: defineEntity({ ..., importKey: 'code' })   // one field with `unique`
```

`ImportContext` holds the principal, the tenant, the policy and the services. A row that is skipped needs no transaction and no call of `within`. **The dry run is the write itself:** `within` throws, so the transaction of the row is rolled back with everything that it wrote: the row, its events, its audit entry and the numbers that it took. So the dry run refuses exactly what the run would. In the run, `within` moves the checkpoint of the import, in the same transaction as the row.

An entity writes through `entityWriter(schema, …)` of `@bieberkit/http`: the create and update of its routes as functions of a transaction, with the check of the body that the server makes before a handler runs. A route and an import so refuse the same.

**`importKey`** of `defineEntity` names one field with `.unique()` of the kind `string`, `email` or `int`, that is not encrypted, computed, localized or a sequence; another is `DATA_ENTITY_IMPORT_KEY` at once. Without it an import only creates. A caller who may not both read and write a key that is masked cannot match by it, or they could find its values.

Subpaths: `@bieberkit/transfer` (declarations, CSV, engine, routes, jobs, tables), `@bieberkit/transfer/xlsx` (the adapter; the only place that imports the spreadsheet libraries).

## HTTP

Every route needs a signed-in principal. The permission of the transfer is asked in the handler (`ctx.can`). A transfer is read and changed only by the person and the tenant that made it; for anyone else it does not exist (404).

| Route                                                                | Does                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/transfers/definitions`                                  | What the caller may export or import: `{ name, label, export, columns, import? }`. `import` is `{ key?, policies, columns: [{ key, label, kind, values?, required }] }`, with the columns that the caller may write                                                                                                                         |
| `GET /api/v1/transfers/definitions/:name/template?format=&language=` | An empty file with the headers of the columns of the import                                                                                                                                                                                                                                                                                 |
| `POST /api/v1/transfers/exports`                                     | `{ definition, format, query?, ids?, language? }` → 202 `{ data: { id } }`. `query` is the query of the list (its filters, search and sort); one that the list refuses the caller is refused here                                                                                                                                           |
| `POST /api/v1/transfers/imports`                                     | `{ definition, filename, size, language? }` → 201 `{ data: { id, upload: { url, method, headers, expiresAt } } }`, a signed upload (S-01). The format is that of the ending of the name, `.csv` or `.xlsx`                                                                                                                                  |
| `POST /api/v1/transfers/imports/:id/uploaded`                        | → 202. The file is confirmed and moved to a new name, and its SHA-256 is kept; a job reads its headers and first rows                                                                                                                                                                                                                       |
| `POST /api/v1/transfers/imports/:id/check`                           | `{ mapping: { <column>: <number of the header, from 0> }, policy, language? }` → 202; the dry run of every row. `language` is that of the admin now, in which what is wrong is said, also by the run                                                                                                                                        |
| `POST /api/v1/transfers/imports/:id/run`                             | → 202; only from `checked`, with at least one row that passed                                                                                                                                                                                                                                                                               |
| `GET /api/v1/transfers/:id`                                          | The state. Of an import: `filename`, `headers`, `sample` (20 rows), `mapping` (suggested, then chosen), `policy`, `counts`, `processed`, the first 50 `problems` `{ row, column?, code, message }` (`row` is the line that a spreadsheet shows: the header is 1) and `failedFile`. Of an export: `file`. Of a transfer that failed: `error` |
| `GET /api/v1/transfers?kind=&definition=`                            | The transfers of the caller, newest first, paged                                                                                                                                                                                                                                                                                            |
| `DELETE /api/v1/transfers/:id`                                       | Cancels one that waits or runs, and removes its files. An import that was writing its rows stays, as `cancelled`, with its counts, so that the person knows what is there; another transfer is removed, and so is a cancelled one that is deleted again                                                                                     |

States of an import: `uploading`, `inspecting`, `uploaded`, `checking`, `checked`, `running`, `done`, `failed`, `cancelled`; of an export: `exporting`, `done`, `failed`. No file of an import is read in a web request (PERF-05): `uploaded`, `check` and `run` each queue a job through the outbox, by the events `transfer.import.inspect.requested`, `transfer.import.check.requested` and `transfer.import.run.requested`, with `{ id }`. `counts` are `{ rows, passed, failed }` after the dry run and `{ rows, created, updated, skipped, failed }` after the run.

## Behavior

1. **IO-01** An export writes every row that the filters match, or the `ids`, with the columns that the caller may read. A masked field is not a column. Above `TRANSFER_MAX_ROWS` it fails and says to narrow the filters.
2. **IO-04** A text cell that starts with `=`, `+`, `-`, `@`, a tab or a carriage return starts with `'`, in CSV and XLSX. A value with the shape of money is escaped too, unless its amount is a number. CSV is UTF-8 with a byte order mark. XLSX has one sheet and no formula; a number, a switch and a date are cells of their kind where the spreadsheet keeps them whole (15 digits, from 1900-03-01), and text where it does not. Times are in UTC. A value longer than 32,767 characters ends an XLSX export with `TRANSFER_CELL_TOO_LONG`: it is never cut.
3. A CSV that comes in is UTF-8, with or without the mark, divided by commas or semicolons (read from the header). Another encoding is refused with how to save the file. A cell of a text column loses the `'` that an export puts before a formula. A date is `YYYY-MM-DD`, and a date with a time is ISO 8601 with its offset; a decimal has a point; a switch is `true`, `false`, `1`, `0`, `yes` or `no`; money is `12.50 EUR`; a record of JSON is its JSON. A value that could be read two ways, such as `03/04/2026`, fails its row and says how to write it. An empty cell is no value: a new record takes its default, and an overwrite keeps what is there.
4. **IO-02** A run works on the rows that passed. Each row has one transaction, which also moves the checkpoint of the import, only from the row before and only while the import runs. So a job that is delivered again, two workers at once and a cancel create nothing twice (Q-01). A job works for about 60 seconds and then queues the rest.
5. The failed rows come back as a file of the format that was sent: the cells as they were, plus a column of why.
   What is wrong with a row is said by the server, in the language of the import (`en`, `vi`, `zh`; the list and the file are the same words), with the name of the column in that language in the file. The `column` of a problem stays the key. A sentence is found by the rule of the schema (`rule.*`, with its values), the kind of a cell (`cell.*`) or the code of the error. A transfer says its own refusals with `import.messages`, as the people of `users` do. A refusal that has no sentence keeps its own words. Two tests guard this: one fails the schema of every kind of field, one reads the code that writes a row and fails for a code with no sentence and no reason why a row never meets it. The answers of the API in every other place stay in English.
6. **IO-03, API-17** With a key, a row whose key exists is skipped, overwritten or failed, as chosen. Two rows of one file with the same key fail the second. Overwrite changes only the mapped columns, with the version of the record as it is read (API-13).
7. **IO-05** Every job runs on the queue `reports` as the principal that asked, in their tenant (Q-10); the permission, the rows and the fields are asked again, so a right that was taken away while the job waited is honored. One right that is missing ends the transfer. So does an account that was disabled or deleted, whose roles stay. An import asks again at the start of each turn and after every 100 rows, so a right that is taken away while it runs ends it too; the rows that were written before stay.
8. **IO-05** The audit log gets `transfer.export` (kind, format, the names of the filters and never their values, rows) when the file is made and again when a link to it is given, and `transfer.import` at the end of a run (kind, policy, created, updated, skipped, failed). Each row that is written also leaves the audit of its write path. No audit entry holds the values of rows.
9. **IO-05** Files are private, under the tenant, with a random name. A job `transfer.prune` removes files and rows older than `TRANSFER_RETENTION_HOURS`. A link to a file lives 5 minutes. It is given only while the caller may still export the kind of data, read every column of the file, and reach every row or the same rows as when it was made. A caller with a key gets only a file that a key with no more permissions made.
10. **Safety** Size at most `TRANSFER_MAX_FILE_MB`, rows at most `TRANSFER_MAX_ROWS`, 200 columns, a cell at most 32,767 characters. An XLSX is a zip of at most 1,000 parts that unpack to at most 10 times the limit of the file, counted from its directory first; a part that is not as long as the directory says, or whose checksum is wrong, refuses the file. What was checked is packed again, and only that is parsed. Writing and reading run on a thread of the pool with its own memory of 512 MB (Q-09); a file that asks for more ends the thread and is refused. A switch of a file of LibreOffice is the number 1 or 0, so an import takes both.
11. A column of an import that is not mapped is not written. A header that maps to no column is listed and ignored. A column that is read only or that the caller may not write cannot be mapped, and neither can `id`, a tenant or a version (`TRANSFER_MAPPING_INVALID`). A column that a new record needs must be mapped; with a key, `skip` and `overwrite` need the column of the key. `overwrite` needs the right to change records, and changes only rows in the scope of that right, with the version that was just read (API-13). A person has at most 5 imports that are not done (`TRANSFER_TOO_MANY_OPEN`). The file that was checked is the file that runs: it is moved away from the name that the upload link writes to, and its SHA-256 is compared before each job reads it (`TRANSFER_FILE_CHANGED`).
12. **IO-06** `users.people` imports name, email (the key), roles by their names and groups, both lists divided by commas. It has no column of a password. A new person is made without one and invited. Roles follow the rule of the role screens: nobody gives more than they have. An overwrite changes the name and adds roles and groups; it takes none away. An email that belongs to a person outside the tenant or the groups of the caller fails its row, whatever the policy.
13. **IO-06, invitations** A person that an import makes waits in `bk_auth_pending_invitations`, written in the transaction of the person. The job `users.send-invitations` runs every minute and sends at most `USERS_IMPORT_INVITES_PER_MINUTE` of them, the oldest first, for the whole deployment. Before each it asks that the person still waits for an invitation, and that the account of who imported them is open and holds `users.manage` in that tenant; otherwise the invitation is dropped, with the audit `users.user.invite-dropped`. These do not count in the limit of 20 invitations in 15 minutes of the screen that adds one person (OPS-02), which stays as it is, as does the limit for one address of AUTH-06.

## Tables

`bk_transfers` (id, tenant, user, kind, definition, format, state, file, query, expiry), `bk_transfer_imports` (transfer, file name, upload path, SHA-256, headers, sample, mapping, policy, checkpoint, counts) and `bk_transfer_problems` (transfer, row, column, code, message), of the package; `bk_auth_pending_invitations` (id, user, tenant, who invited, when), of `@bieberkit/auth`. Their steps are of phase `expand`, on SQLite, PostgreSQL and MySQL.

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
| `TRANSFER_TOO_MANY_OPEN`                             | 409                                         | Finish or cancel one of your imports                                                       |
| `TRANSFER_FILE_CHANGED`                              | the state of a transfer that failed         | Send the file again                                                                        |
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
- `ImportButton` shows only to who may import, and opens `ImportWizard` in a drawer, whose code is read when it is first opened. 1 **File:** a drop area that is also a choice of a file by keyboard, and an empty file with the headers in the language of the admin. A file of another kind is refused before it is sent. 2 **Columns:** the first rows, the suggested mapping, and for a caller who may match by the key what to do with a record that exists (leaving it as it is is chosen at first); the columns that are missing are named and the check waits for them. 3 **Check:** how many rows pass and fail, the first 10 problems with their row and column, and the file of the failed rows; back to the columns, or run. 4 **Import:** the progress, a cancel that asks first and says that rows stay, and the counts. A window that is closed goes on with the newest import of that data that is not done: the state is the server's. When a run wrote rows, the list behind is read again.
- The generic list shows the import to who may create, and the Users screen to who has `users.manage`, with the word that new people are invited over the next minutes.
- The messages of a refused row are those of the server, in the language that the admin had at the last check (see the checks above). The wizard sends that language with each check.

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
