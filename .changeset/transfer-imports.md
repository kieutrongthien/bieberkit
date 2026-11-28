---
'@bieberkit/transfer': minor
'@bieberkit/server': minor
'@bieberkit/testing': minor
'@bieberkit/core': minor
---

Imports of CSV and XLSX with the rules of the API (IO-02, IO-03, IO-05). Every entity with `api.create` can be imported: a signed upload, a suggested mapping, a dry run of every row that leaves nothing behind, then the run of the rows that passed, with a file of the failed ones. With `importKey` a record that exists is skipped, overwritten or refused. The jobs run as the person who asked and ask their rights again as they go; a transfer is its owner's alone. `TRANSFER_MAX_FILE_MB` (10) limits a file. A module declares the import of another kind of data with `defineTransfer({ ..., import })`. `createTestApp` takes `transfers` for the limits of a test.

**A project that exists** gets the tables `bk_transfer_imports` and `bk_transfer_problems` from the migrate role at its next deploy, and adds `read-excel-file` to `apps/server` to import XLSX.
