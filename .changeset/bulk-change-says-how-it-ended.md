---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
---

A change of more than 100 rows, which runs in the background, says how it ended (API-14). The list asks for the result of the job, tells how many rows changed and how many did not, with the reasons, and is read again. Before, it said only that the change had started. `@bieberkit/admin-core` exports `readBulkJob`, and each row that failed in `bulkSummary` has its `code`.
