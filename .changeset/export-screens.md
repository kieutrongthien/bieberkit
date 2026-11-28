---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
'@bieberkit/plugin-users': minor
'@bieberkit/transfer': minor
---

The export of the admin is made by the server (IO-01, IO-05, UI-40). **Export** on the people and on every generic list opens a box: the chosen rows or all that match the filters, Excel or CSV. The worker makes the file and the browser saves it; the box says why when there is none, and closing it cancels an export that waits. The file holds every column that the person may read, with headers in the language of the admin, so `POST /api/v1/transfers/exports` takes `language`. The CSV that the browser made from the pages of a list, at most 10,000 rows and with no entry in the audit log, is gone. `@bieberkit/admin-core` adds `askExport`, `readExport`, `cancelExport`, `exportProblem`, `pollDelay` and `MOST_CHOSEN`; a plugin screen shows `<ExportButton definition="…" query={…} chosen={…} />` of `@bieberkit/admin-antd`. The messages `list.export`, `list.exportTruncated` and `list.exportError` are gone.

**A project that exists** needs a running worker for an export, as it does for its other jobs.
