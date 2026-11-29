---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
'@bieberkit/http': minor
'@bieberkit/auth': minor
'@bieberkit/plugin-users': minor
'@bieberkit/plugin-notifications': patch
---

Lists and the page of a record say who a person is, and not their id.

- A contribution of the `fields` slot of an admin part may give `names`, a `NameResolver` that is asked once for the values of a page. It may give names with no control. One with neither stops the build (`field-without-use`). Code of your own that reads `load` of a field contribution must allow for it to be missing.
- The `users` plugin names the widget `person`: write `.admin({ widget: 'person' })` on a field that holds the id of a user. `GET /api/v1/users/users` takes `ids`, at most 100, within what the caller may see (`users.read`, the tenant and the groups of a manager).
- `_meta` keeps the widget that an entity declares as `declaredWidget`, also for a person who may only read the field.
- "Sent notifications" shows the name of the recipient.

For a project that exists: run `bieberkit generate`, as the API has a new parameter.
