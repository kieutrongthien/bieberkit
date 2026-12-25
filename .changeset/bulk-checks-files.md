---
'@bieberkit/http': patch
---

A bulk update that names a file is refused when the file is not there, was not uploaded or is of a type that the field does not take, as an update of one record is (UI-11). The check is made at the request, before any row changes or a job is queued.
