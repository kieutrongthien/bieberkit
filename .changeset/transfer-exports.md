---
'@bieberkit/transfer': minor
'@bieberkit/server': minor
'@bieberkit/testing': minor
'@bieberkit/core': minor
'@bieberkit/http': minor
'@bieberkit/plugin-users': minor
---

Exports of data with the rules of the API (IO-01, IO-04, IO-05, ADR 0045). Every entity with `api.list`, and the people of the `users` plugin, can be exported to CSV or XLSX: `POST /api/v1/transfers/exports` takes the query of a list, a job of the worker makes the file as the person who asked, with the rights that they have then, and the state and a signed link of 5 minutes are read at `/api/v1/transfers/:id`. A transfer is its owner's alone, the audit log records it without any value, and the file is removed after `TRANSFER_RETENTION_HOURS` (24). `TRANSFER_MAX_ROWS` (50,000) limits one export. A module declares another kind of data with `defineTransfer` and `transfers`. XLSX is written and read by `createXlsx` of `@bieberkit/transfer/xlsx`, on a thread with its own memory; reading needs the package `read-excel-file`, an optional peer. `@bieberkit/http` exports `permissionOf`.

**A project that exists** gets the table `bk_transfers` from the migrate role at its next deploy.
