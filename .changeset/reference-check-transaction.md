---
'@bieberkit/data': patch
---

The check of references (DATA-20) reads in the transaction of the write. Inside `runInTransaction` it read on a connection of its own: a write of a relation never ended on SQLite, and on PostgreSQL and MySQL a record that the same transaction had written could not be pointed at. A reference to another tenant is refused as before. Nothing in a project has to change.
