---
'@bieberkit/http': minor
---

`entityWriter(schema, { db, schemas })` gives the create and update of an entity's routes as steps of a transaction of the caller, with the checks that the server makes before a handler runs, for what writes records without a request, such as an import (IO-01). A route and the writer refuse the same. `describeError` is exported: the problem that a client gets of any thrown value. Nothing in a project has to change.
