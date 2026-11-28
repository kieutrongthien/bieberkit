---
'@bieberkit/data': minor
---

`defineEntity` takes `importKey`: the name of one field with `.unique()` of the kind `string`, `email` or `int`, by which an import matches a row with a record (IO-03). Another field is refused with `DATA_ENTITY_IMPORT_KEY`. Nothing in a project has to change.
