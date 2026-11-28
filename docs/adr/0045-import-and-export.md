<!--
  BieberKit

  @file        docs/adr/0045-import-and-export.md
  @description Decision on how data is imported and exported: one declaration for each kind of data, a transfer package, the spreadsheet libraries and the key that matches a record.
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

# 0045. Import and export

- Status: Accepted
- Date: 2026-11-28
- Deciders: Bieber Kieu
- Requirements: IO-01 to IO-04, PERF-05, Q-09, Q-10, API-13, API-17, AUD-01, SEC-08, PDP-01, UI-40

## Context

No data can be imported, and the only export of the admin is a CSV that the browser makes from the pages of a list: at most 10,000 rows, not in the audit log. The spec asks for CSV and XLSX of every entity (IO-01), imports as jobs with a mapping, a dry run and a file of failed rows (IO-02), matched by a declared natural key (IO-03), with the permissions and field masks of the API, in a thread of the worker (PERF-05, Q-09). Data that is no entity, such as the accounts of `users`, needs the same.

The maintainer chose the whole of the spec on 2026-11-28, and the five points below.

## Options

| Where the engine lives                                                                           | For                                                                                           | Against                                                                 |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| A. A contract package `@bieberkit/transfer`, with one declaration for each kind of data (picked) | One way for entities, base plugins and plugins of a project (P1); the checks are written once | A new package and its tables                                            |
| B. In `@bieberkit/http`, beside the bulk job                                                     | No new package                                                                                | `http` gains tables, storage and file formats                           |
| C. Each plugin writes its own                                                                    | Nothing shared                                                                                | The checks of permissions, tenant and files are written again each time |

| XLSX                                              | For                            | Against                                                                    |
| ------------------------------------------------- | ------------------------------ | -------------------------------------------------------------------------- |
| `read-excel-file` and `write-excel-file` (picked) | MIT, small, released this year | One maintainer. **A license, below**                                       |
| `exceljs`                                         | Widely used                    | Last release 4.4.0, nine dependencies, several old                         |
| `xlsx` (SheetJS)                                  | Widely used                    | The npm package is frozen at 0.18.5 with advisories that have no fix there |
| Our own on `fflate` and `saxen`                   | MIT only, every limit ours     | A parser of files that anyone sends, ours to keep safe                     |

## The license of one dependency

`read-excel-file` uses `unzipper-esm`, which asks for `graceful-fs@^4.2.2`. The latest, 4.2.12, is **BlueOak-1.0.0**; 4.2.11 was ISC. Section 4 of the spec allows MIT, BSD, ISC and Apache 2.0. An override in this repository would not reach a project that installs the package. `write-excel-file` has one dependency, `fflate` (MIT).

|                                                                                                         | What it means                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. `read-excel-file` is an optional peer that the project installs, as `sharp` is (ADR 0043) (proposed) | Inside the rule of the spec as it is. CSV imports work always; XLSX import works when the project has the package, and `create` adds it to a new project. Without it the answer says what to install |
| 2. Allow BlueOak-1.0.0 in the spec                                                                      | A permissive license; XLSX import works everywhere; the list of allowed licenses grows                                                                                                               |
| 3. Our own reader on `fflate` and `saxen`                                                               | No new license; about 250 lines of parser to write, test against files of Excel, LibreOffice and Google Sheets, and keep safe                                                                        |

## Decision

Accepted by the maintainer on 2026-11-28, with option 1 for the license: `read-excel-file` is an optional peer.

1. **A:** `@bieberkit/transfer`, layer contracts. A _transfer_ says for one kind of data its columns, the permission to export and to import, how rows are read, and how one row is checked and written. A module contributes `transfers`. Every entity with `api.list` gets an export and every entity with `api.create` an import without declaring one.
2. **The same path as the API.** The transfer of an entity reads with the list route and writes with the create and update routes, as the bulk job does: the same validation, conditions, row scope, field masks, audit and events.
3. **`importKey`** is a new option of `defineEntity`: the name of one field with `unique`. Without it an import only creates.
4. **Progress** is asked for every few seconds. It streams when realtime is built (RT-01).
5. **Safety:** a dry run comes before a run; the permissions are asked again in the worker as the person who sent it, in their tenant; every export and import is in the audit log; a transfer is only its owner's; files are private and removed after a time; limits of size and rows; XLSX is read in a thread with its own memory, after the size that it unpacks to is checked. An import of people takes no password: each person is invited, and the invitations leave at a set rate.

## Dependencies (P9)

| Package                                            | Why                                          | Maintainer     | License                                                                                                                  |
| -------------------------------------------------- | -------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `write-excel-file` 4.1.1                           | Write XLSX                                   | catamphetamine | MIT                                                                                                                      |
| `fflate` (of both)                                 | Zip, also for the check of the unpacked size | 101arrowz      | MIT                                                                                                                      |
| `read-excel-file` 9.3.20 (optional peer, option 1) | Read XLSX                                    | catamphetamine | MIT, with `saxen`, `worker-f` (MIT), `unzipper-esm` (MIT), `graceful-fs` (BlueOak-1.0.0 from 4.2.12), `node-int64` (MIT) |

CSV is read and written by our own code: the format is small and the escaping of formulas is ours already (IO-04).

## Evidence

Versions, licenses, dependencies and release dates read from the npm registry on 2026-11-28. Every version that is named is older than the `minimumReleaseAge` of 7 days. Measured with the XLSX adapter on 2026-11-28 (Node.js 26, 50,000 rows, texts with diacritics, numbers and dates; the memory is the growth of the resident size of the process):

| Columns | Write        | Read         | File, unpacked | Memory: write, read          |
| ------- | ------------ | ------------ | -------------- | ---------------------------- |
| 10      | 5.6 to 7.9 s | 1.8 to 3.4 s | 2.5 MB, 25 MB  | about 390 MB, 73 to 157 MB   |
| 20      | 8.6 to 14 s  | 3.2 to 3.3 s | 4.3 MB, 43 MB  | 500 to 610 MB, 170 to 240 MB |

All of these ran with a heap of 256 MB for the thread, which gets 512 MB. The limits stay as proposed: 10 MB a file, unpacked at most 10 times that, 50,000 rows. An XLSX of that many rows holds a worker for some seconds and some hundred MB, on one thread for each process.

An import of 50,000 rows of three columns, measured on 2026-11-29 on a server with a web and a worker process, SQLite and Node.js 26: reading the file 1 s, the dry run 64 to 73 s, the run 65 to 68 s; the resident size of the worker went from about 240 MB to a peak of 453 MB in the dry run and 686 MB in the run. Before the job let the event loop run between rows, the peak was 2.1 GB and nothing else of the process ran for a whole turn of 60 s: SQLite answers at once, so a loop of rows gave no timer, request or finalizer a turn. PostgreSQL and MySQL were not measured with 50,000 rows; with 10,000 in a test app PostgreSQL took 24 s and 17 s and grew by about 40 MB.

The size is not only read from the directory of the zip: `fflate` makes a part exactly as long as the directory says and cuts the rest without an error. The adapter inflates each part with `node:zlib` up to that length, compares the length and the checksum, and gives the reader a zip that it packs again from what it checked. The reader is the `universal` build of `read-excel-file`, which parses in one thread, so that the memory of the thread holds for all of it.

## Consequences

- A plugin of a project gets import and export by declaring a transfer.
- The CSV of the browser (`useExport`, not released yet) is replaced.
- Invitations of an import need a limit of their own beside the one of AUTH-06 for mails of an administrator. This is a change of authentication.
- A new package, four tables and three jobs to keep.

## Spec changes

IO-01 to IO-03 (the transfer, `importKey`, the policies), new IO-05 (ownership, limits, retention, audit) and IO-06 (people are invited, no password), IO-02 (progress is asked for until RT-01), section 4 (the package; the license option that is chosen), section 22 (`importKey`).

## Follow-ups

- `docs/modules/transfer.md` and its plan.
- Wire the job of a bulk call above 100 rows into the server: `boot.ts` registers the entity routes with no queue, so such a call answers `HTTP_BULK_TOO_LARGE` and `/api/v1/_jobs` is not served (API-14).
