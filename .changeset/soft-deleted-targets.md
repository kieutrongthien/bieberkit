---
'@bieberkit/data': patch
---

A record that points at a soft-deleted one stays usable. With a required relation it was gone from lists, and reading, changing or deleting it answered 404. With an optional relation its id read `null`, although the database kept it. It is now listed, read, changed and deleted, with the id that it holds. The deleted record itself stays hidden, `include` answers `null` for it, and no write may newly point at it. The tenant filter is not changed.

For a project that exists: no schema change. Records that were hidden show again. Code that relied on that, or on a `null` id, must now ask whether the target is there. With `em.find` and `populate` of your own, a relation to a soft-deleted record is loaded, with its `deletedAt` set.
