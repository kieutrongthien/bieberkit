---
'@bieberkit/data': patch
---

SQLite: a foreign key of two columns is read back as one key. In development the server rebuilt every table with such a key (each tenant relation) at each start, outside a transaction; now a schema that has not changed has nothing to update. The first start after this change brings the tables up to date once, and no row is lost.
