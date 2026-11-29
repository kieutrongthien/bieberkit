---
'@bieberkit/http': minor
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': patch
---

Security: a relation shows and changes no more than a direct call does (ADR 0047). Before this release `?include=` answered any related record, whatever the caller was allowed to read, inline lines were answered without their permissions, and a masked field of a line could be written by anyone who could save the record.

For a project that exists, **check your roles**:

- A role that uses `?include=<relation>` needs the read permission of the target entity. Without it the request is now 403 `AUTHZ_DENIED`. A row outside its scoped permission is `null`, and masked fields are left out.
- A role that reads or edits inline lines needs the read permission of the line entity. Without it an answer has no key for the collection, and a write can only add lines.
- A write of a masked line field without its `update` permission is 403 `AUTHZ_FIELD_FORBIDDEN`. A client that sends back a whole line it has read must leave such a field out. `linesBody` of `@bieberkit/admin-core` does.
- `_meta` marks a relation that the caller may not read with `target.readable: false`. The admin does not ask to include it, and shows a dash.

The `admin` role has every permission and sees no change. A route of your own that answers a related entity must check the same things itself.
