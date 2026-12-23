---
'@bieberkit/data': patch
---

`migrate` answers `DATA_MIGRATION_OBJECT_EXISTS` (409), with a way out, when a table or a column that a migration makes is already in the database, as it is on a database that `bieberkit dev` made. It was an unexpected error with the text of the driver, and nothing was marked as run.
