---
'@bieberkit/data': minor
'@bieberkit/http': minor
'@bieberkit/admin-core': patch
'@bieberkit/plugin-custom-fields': patch
'@bieberkit/plugin-users': patch
'create-bieberkit': patch
---

A required text refuses a value of white space only (SCH-09). Before, `{"name": "   "}` was stored for `f.string({ min: 1 })`. The routes, the imports and the forms of the admin now answer `required` at the field, also for a field that its `requiredWhen` asks for, a required custom field and the name of a person. Nothing is trimmed, an empty text is still for `min` to judge, and an optional field takes what it took. **A client that sends spaces to pass a required field now gets 400.** Stored rows stay as they are; an update that sends such a value again is refused. The OpenAPI document has a `pattern` for these fields.
