---
'@bieberkit/documents': patch
---

`GET /api/v1/documents/definitions` answers `{ data: [] }` in a project that declares no document, instead of 404, so the form of an entity in the admin has no failed call to read. It is the only document route then.
