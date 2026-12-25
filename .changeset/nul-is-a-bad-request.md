---
'@bieberkit/http': patch
---

A NUL character in the query, the parameters or the body of a request is a 400 `HTTP_VALIDATION_FAILED` that names the value (SEC-04). Before, it reached the database, and PostgreSQL made a 500 of it.
