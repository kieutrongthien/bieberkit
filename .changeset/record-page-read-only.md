---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': patch
---

The page of a record that has no route that changes it, such as a sent notification, was a form to edit it for a person who held the permission: nothing in it could be saved. It now shows the values as text under the name of the record. `viewedOnly` of `@bieberkit/admin-core` is the entity as such a page shows it.
