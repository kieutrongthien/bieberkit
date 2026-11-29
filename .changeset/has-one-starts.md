---
'@bieberkit/data': patch
---

An application with `f.hasOne()` did not start (`1:1 which is incompatible with its owning side ... m:1`). The `belongsTo` that points back is now compiled as the owning side of the one to one. It must be `.unique()`; without it the start is refused with `DATA_ENTITY_INVALID`, which says so. The tables, keys and indexes are the same with and without the `hasOne`.
